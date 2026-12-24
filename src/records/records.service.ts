import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { createRecordDto, updateRecordDto } from './dto/records.dto';
import { recordsDto } from 'src/swagger-dto/records.dto';
import { getRecordsIncludes } from './utils';
import { Prisma } from '@prisma/client';
import { RecordFiltersDto } from './dto/record-filters.dto';

@Injectable()
export class RecordsService {
  constructor(private readonly prisma: PrismaService) {}

  async getAllRecordsService(
    userId: number,
    filters: RecordFiltersDto = {},
  ): Promise<recordsDto[]> {
    const where: Prisma.recordsWhereInput = {
      ownerId: userId,
      clientId: filters.clientId,
      serviceId: filters.serviceId,
      status: filters.status,
      isPaid: filters.isPaid,
      startsAt: filters.to ? { lte: filters.to } : undefined,
      endsAt: filters.from ? { gte: filters.from } : undefined,
    };

    return this.prisma.records.findMany({
      where,
      include: getRecordsIncludes(),
      orderBy: { startsAt: 'asc' },
    });
  }

  async searchRecordsService(
    ownerId: number,
    startsAt: Date,
    endsAt: Date,
  ): Promise<recordsDto | null> {
    if (!(endsAt > startsAt)) {
      throw new BadRequestException('Некорректный интервал поиска');
    }

    return this.findOverlappingRecord(ownerId, startsAt, endsAt);
  }

  private async findOverlappingRecord(
    ownerId: number,
    startsAt: Date,
    endsAt: Date,
    excludeId?: number,
  ): Promise<recordsDto | null> {
    return this.prisma.records.findFirst({
      where: {
        ownerId,
        id: excludeId === undefined ? undefined : { not: excludeId },
        status: { not: 'canceled' },
        startsAt: { lt: endsAt },
        endsAt: { gt: startsAt },
      },
      include: getRecordsIncludes(),
    });
  }

  async getRecordByIdService(
    id: number,
    userId: number,
  ): Promise<recordsDto | null> {
    return this.prisma.records.findFirst({
      where: {
        id,
        ownerId: userId,
      },
      include: getRecordsIncludes(),
    });
  }

  private async assertRelationsBelongToUser(
    clientId: number,
    serviceId: number,
    userId: number,
  ): Promise<void> {
    const [client, service] = await Promise.all([
      this.prisma.clients.findFirst({ where: { id: clientId, userId } }),
      this.prisma.services.findFirst({ where: { id: serviceId, userId } }),
    ]);

    if (!client || !service) {
      // 404 intentionally avoids disclosing whether another tenant owns the id.
      throw new NotFoundException('Клиент или услуга не найдены');
    }
  }

  async createRecordService(
    data: createRecordDto,
    userId: number,
  ): Promise<recordsDto> {
    if (data.endsAt <= data.startsAt) {
      throw new BadRequestException('Время окончания должно быть позже начала');
    }
    if ((data.seriesId == null) !== (data.recurrenceOriginalStart == null)) {
      throw new BadRequestException(
        'seriesId и recurrenceOriginalStart должны передаваться вместе',
      );
    }

    await this.assertRelationsBelongToUser(
      data.clientId,
      data.serviceId,
      userId,
    );

    if (data.seriesId != null) {
      const series = await this.prisma.record_series.findFirst({
        where: {
          id: data.seriesId,
          ownerId: userId,
          clientId: data.clientId,
          serviceId: data.serviceId,
        },
      });
      if (!series) throw new NotFoundException('Серия записей не найдена');
    }

    if (
      data.status !== 'canceled' &&
      (await this.searchRecordsService(userId, data.startsAt, data.endsAt))
    ) {
      throw new ConflictException('На выбранную дату и время уже есть запись');
    }

    return this.prisma.records.create({
      data: { ...data, ownerId: userId },
      include: getRecordsIncludes(),
    });
  }

  async updateRecordService(
    id: number,
    data: updateRecordDto,
    userId: number,
  ): Promise<recordsDto | null> {
    const existingRecord = await this.prisma.records.findFirst({
      where: {
        id,
        ownerId: userId,
      },
    });

    if (!existingRecord) {
      return null;
    }

    const clientId = data.clientId ?? existingRecord.clientId;
    const serviceId = data.serviceId ?? existingRecord.serviceId;
    const startsAt = data.startsAt ?? existingRecord.startsAt;
    const endsAt = data.endsAt ?? existingRecord.endsAt;
    const seriesId =
      data.seriesId !== undefined ? data.seriesId : existingRecord.seriesId;
    const recurrenceOriginalStart =
      data.recurrenceOriginalStart !== undefined
        ? data.recurrenceOriginalStart
        : existingRecord.recurrenceOriginalStart;
    const status = data.status ?? existingRecord.status;

    if (endsAt <= startsAt) {
      throw new BadRequestException('Время окончания должно быть позже начала');
    }
    if ((seriesId == null) !== (recurrenceOriginalStart == null)) {
      throw new BadRequestException(
        'seriesId и recurrenceOriginalStart должны передаваться вместе',
      );
    }

    await this.assertRelationsBelongToUser(clientId, serviceId, userId);

    if (seriesId != null) {
      const series = await this.prisma.record_series.findFirst({
        where: {
          id: seriesId,
          ownerId: userId,
          clientId,
          serviceId,
        },
      });
      if (!series) throw new NotFoundException('Серия записей не найдена');
    }

    if (
      status !== 'canceled' &&
      (await this.findOverlappingRecord(
        userId,
        startsAt,
        endsAt,
        existingRecord.id,
      ))
    ) {
      throw new ConflictException('На выбранную дату и время уже есть запись');
    }

    return await this.prisma.records.update({
      where: { id },
      data,
      include: getRecordsIncludes(),
    });
  }
  async deleteRecordService(
    id: number,
    userId: number,
  ): Promise<recordsDto | null> {
    const existingRecord = await this.prisma.records.findFirst({
      where: {
        id,
        ownerId: userId,
      },
    });

    if (!existingRecord) {
      return null;
    }

    return this.prisma.records.delete({
      where: { id },
      include: getRecordsIncludes(),
    });
  }

  // async deleteManyRecordServiceЬ(ids: number[]): Promise<number> {
  //   const result = await this.prisma.records.deleteMany({
  //     where: {
  //       id: {
  //         in: ids,
  //       },
  //     },
  //   });

  //   return result.count;
  // }
}
