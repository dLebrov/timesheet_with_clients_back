import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { Prisma, Status } from '@prisma/client';
import { PrismaService } from 'src/prisma/prisma.service';
import {
  CreateRecordSeriesDto,
  SeriesSlotDto,
  SeriesUpdateScopeDto,
  UpdateRecordSeriesDto,
} from './dto/record-series.dto';
import { buildOccurrences, MOSCOW_TIMEZONE, moscowToday } from './recurrence';

const seriesInclude = { client: true, service: true } as const;

@Injectable()
export class RecordSeriesService {
  constructor(private readonly prisma: PrismaService) {}

  private async assertOwnedRelations(
    clientId: number,
    serviceId: number,
    ownerId: number,
    tx: Prisma.TransactionClient | PrismaService = this.prisma,
  ) {
    const [client, service] = await Promise.all([
      tx.clients.findFirst({ where: { id: clientId, userId: ownerId } }),
      tx.services.findFirst({
        where: { id: serviceId, userId: ownerId, isActive: true },
      }),
    ]);
    if (!client || !service) {
      throw new NotFoundException('Клиент или активная услуга не найдены');
    }
    return { client, service };
  }

  private recordRows(
    ownerId: number,
    seriesId: number,
    clientId: number,
    serviceId: number,
    price: number | null,
    description: string | null,
    status: Status,
    isPaid: boolean,
    occurrences: ReturnType<typeof buildOccurrences>,
  ): Prisma.recordsCreateManyInput[] {
    return occurrences.map(({ startsAt, endsAt }) => ({
      ownerId,
      seriesId,
      clientId,
      serviceId,
      recurrenceOriginalStart: startsAt,
      startsAt,
      endsAt,
      status,
      isPaid,
      price,
      description,
    }));
  }

  async getAll(ownerId: number) {
    return this.prisma.record_series.findMany({
      where: { ownerId },
      include: seriesInclude,
      orderBy: { createdAt: 'desc' },
    });
  }

  async getById(id: number, ownerId: number) {
    return this.prisma.record_series.findFirst({
      where: { id, ownerId },
      include: seriesInclude,
    });
  }

  async preview(data: CreateRecordSeriesDto, ownerId: number) {
    const { service } = await this.assertOwnedRelations(
      data.clientId,
      data.serviceId,
      ownerId,
    );
    return buildOccurrences(
      data.startDate,
      data.until,
      data.slots,
      data.duration ?? service.duration,
    );
  }

  private async createInTransaction(
    tx: Prisma.TransactionClient,
    data: CreateRecordSeriesDto,
    ownerId: number,
    excludedStartsAt: ReadonlySet<number> = new Set(),
  ) {
    const { service } = await this.assertOwnedRelations(
      data.clientId,
      data.serviceId,
      ownerId,
      tx,
    );
    const duration = data.duration ?? service.duration;
    const generatedOccurrences = buildOccurrences(
      data.startDate,
      data.until,
      data.slots,
      duration,
    );
    if (generatedOccurrences.length === 0) {
      throw new BadRequestException('В выбранном диапазоне нет дат серии');
    }
    const occurrences = generatedOccurrences.filter(
      ({ startsAt }) => !excludedStartsAt.has(startsAt.getTime()),
    );
    const series = await tx.record_series.create({
      data: {
        ownerId,
        clientId: data.clientId,
        serviceId: data.serviceId,
        startDate: data.startDate,
        until: data.until,
        slots: data.slots as unknown as Prisma.InputJsonValue,
        duration,
        timezone: MOSCOW_TIMEZONE,
        price: data.price ?? service.defaultPrice,
        description: data.description,
      },
    });
    await tx.records.createMany({
      data: this.recordRows(
        ownerId,
        series.id,
        data.clientId,
        data.serviceId,
        series.price,
        series.description,
        data.status ?? Status.pending,
        data.isPaid ?? false,
        occurrences,
      ),
    });
    return tx.record_series.findUniqueOrThrow({
      where: { id: series.id },
      include: seriesInclude,
    });
  }

  async create(data: CreateRecordSeriesDto, ownerId: number) {
    return this.prisma.$transaction((tx) =>
      this.createInTransaction(tx, data, ownerId),
    );
  }

  async update(
    id: number,
    data: UpdateRecordSeriesDto,
    scope: SeriesUpdateScopeDto,
    ownerId: number,
  ) {
    return this.prisma.$transaction(async (tx) => {
      const existing = await tx.record_series.findFirst({
        where: { id, ownerId },
      });
      if (!existing) return null;

      const clientId = data.clientId ?? existing.clientId;
      const serviceId = data.serviceId ?? existing.serviceId;
      const startDate = data.startDate ?? existing.startDate;
      const until = data.until ?? existing.until;
      const slots = (data.slots ??
        (existing.slots as unknown as SeriesSlotDto[])) as SeriesSlotDto[];
      const duration = data.duration ?? existing.duration;
      const price = data.price !== undefined ? data.price : existing.price;
      const description =
        data.description !== undefined
          ? data.description
          : existing.description;
      const updateScope = scope.scope ?? 'all';
      if (updateScope === 'following' && !scope.effectiveFrom) {
        throw new BadRequestException(
          'effectiveFrom обязателен для scope=following',
        );
      }
      const today = moscowToday();
      const effectiveFrom =
        updateScope === 'following'
          ? scope.effectiveFrom!
          : startDate > today
            ? startDate
            : today;

      await this.assertOwnedRelations(clientId, serviceId, ownerId, tx);
      const protectedRecords = await tx.records.findMany({
        where: {
          seriesId: id,
          ownerId,
          startsAt: { gte: effectiveFrom },
          OR: [{ status: { not: Status.pending } }, { isPaid: true }],
        },
        select: { startsAt: true },
      });
      await tx.record_series.update({
        where: { id },
        data: { isActive: false },
      });
      const canceled = await tx.records.updateMany({
        where: {
          seriesId: id,
          ownerId,
          startsAt: { gte: effectiveFrom },
          status: Status.pending,
          isPaid: false,
        },
        data: { status: Status.canceled },
      });

      const replacement = await this.createInTransaction(
        tx,
        {
          clientId,
          serviceId,
          startDate: effectiveFrom,
          until,
          slots,
          duration,
          price,
          description,
          status: data.status,
          isPaid: data.isPaid,
        },
        ownerId,
        new Set(protectedRecords.map(({ startsAt }) => startsAt.getTime())),
      );
      return {
        ...replacement,
        affectedCount: canceled.count,
        skippedCount: protectedRecords.length,
      };
    });
  }

  async deactivate(
    id: number,
    ownerId: number,
    scope: SeriesUpdateScopeDto = {},
  ) {
    return this.prisma.$transaction(async (tx) => {
      const series = await tx.record_series.findFirst({
        where: { id, ownerId },
      });
      if (!series) return null;

      const updateScope = scope.scope ?? 'all';
      if (updateScope === 'following' && !scope.effectiveFrom) {
        throw new BadRequestException(
          'effectiveFrom обязателен для scope=following',
        );
      }
      const today = moscowToday();
      const effectiveFrom =
        updateScope === 'following' ? scope.effectiveFrom! : today;
      const protectedCount = await tx.records.count({
        where: {
          seriesId: id,
          ownerId,
          startsAt: { gte: effectiveFrom },
          OR: [{ status: { not: Status.pending } }, { isPaid: true }],
        },
      });
      const canceled = await tx.records.updateMany({
        where: {
          seriesId: id,
          ownerId,
          startsAt: { gte: effectiveFrom },
          status: Status.pending,
          isPaid: false,
        },
        data: { status: Status.canceled },
      });
      const updatedSeries = await tx.record_series.update({
        where: { id },
        data:
          updateScope === 'all'
            ? { isActive: false }
            : { until: new Date(effectiveFrom.getTime() - 86_400_000) },
        include: seriesInclude,
      });
      return {
        ...updatedSeries,
        affectedCount: canceled.count,
        skippedCount: protectedCount,
      };
    });
  }
}
