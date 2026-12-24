import { ConflictException, NotFoundException } from '@nestjs/common';
import { PrismaService } from 'src/prisma/prisma.service';
import { RecordsService } from './records.service';

describe('RecordsService tenant isolation', () => {
  const prisma = {
    clients: { findFirst: jest.fn() },
    services: { findFirst: jest.fn() },
    record_series: { findFirst: jest.fn() },
    records: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };
  const service = new RecordsService(prisma as unknown as PrismaService);

  beforeEach(() => jest.clearAllMocks());

  it('always scopes the record list by JWT user id', async () => {
    prisma.records.findMany.mockResolvedValue([]);

    await service.getAllRecordsService(42);

    expect(prisma.records.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { ownerId: 42 } }),
    );
  });

  it('rejects overlapping active records only for the current owner', async () => {
    const startsAt = new Date('2026-01-01T10:00:00Z');
    const endsAt = new Date('2026-01-01T11:00:00Z');
    prisma.clients.findFirst.mockResolvedValue({ id: 5, userId: 42 });
    prisma.services.findFirst.mockResolvedValue({ id: 7, userId: 42 });
    prisma.records.findFirst.mockResolvedValueOnce({ id: 3 });

    await expect(
      service.createRecordService(
        {
          clientId: 5,
          serviceId: 7,
          status: 'pending',
          isPaid: false,
          startsAt,
          endsAt,
        } as never,
        42,
      ),
    ).rejects.toBeInstanceOf(ConflictException);
    expect(prisma.records.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          ownerId: 42,
          id: undefined,
          status: { not: 'canceled' },
          startsAt: { lt: endsAt },
          endsAt: { gt: startsAt },
        },
      }),
    );
    expect(prisma.records.create).not.toHaveBeenCalled();
  });

  it('does not create a record when a relation belongs to another tenant', async () => {
    prisma.clients.findFirst.mockResolvedValue(null);
    prisma.services.findFirst.mockResolvedValue({ id: 7, userId: 42 });

    await expect(
      service.createRecordService(
        {
          clientId: 5,
          serviceId: 7,
          status: 'pending',
          isPaid: false,
          startsAt: new Date('2026-01-01T10:00:00Z'),
          endsAt: new Date('2026-01-01T11:00:00Z'),
        } as never,
        42,
      ),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.records.create).not.toHaveBeenCalled();
  });

  it('derives ownerId from JWT and never trusts request data', async () => {
    prisma.clients.findFirst.mockResolvedValue({ id: 5, userId: 42 });
    prisma.services.findFirst.mockResolvedValue({ id: 7, userId: 42 });
    prisma.records.create.mockResolvedValue({ id: 1 });

    await service.createRecordService(
      {
        clientId: 5,
        serviceId: 7,
        status: 'pending',
        isPaid: false,
        startsAt: new Date('2026-01-01T10:00:00Z'),
        endsAt: new Date('2026-01-01T11:00:00Z'),
      } as never,
      42,
    );

    expect(prisma.records.create).toHaveBeenCalledWith(
      expect.objectContaining({
        data: expect.objectContaining({ ownerId: 42 }),
      }),
    );
  });

  it('validates partial updates against the resulting record values', async () => {
    prisma.records.findFirst.mockResolvedValueOnce({
      id: 1,
      ownerId: 42,
      clientId: 5,
      serviceId: 7,
      seriesId: null,
      recurrenceOriginalStart: null,
      startsAt: new Date('2026-01-01T10:00:00Z'),
      endsAt: new Date('2026-01-01T11:00:00Z'),
      status: 'pending',
    });
    prisma.records.findFirst.mockResolvedValueOnce(null);
    prisma.clients.findFirst.mockResolvedValue({ id: 5, userId: 42 });
    prisma.services.findFirst.mockResolvedValue({ id: 7, userId: 42 });
    prisma.records.update.mockResolvedValue({ id: 1, status: 'processed' });

    await service.updateRecordService(1, { status: 'processed' } as never, 42);

    expect(prisma.records.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 1 },
        data: { status: 'processed' },
      }),
    );
  });

  it('rejects moving a record onto another active record', async () => {
    prisma.records.findFirst.mockResolvedValueOnce({
      id: 1,
      ownerId: 42,
      clientId: 5,
      serviceId: 7,
      seriesId: null,
      recurrenceOriginalStart: null,
      startsAt: new Date('2026-01-01T10:00:00Z'),
      endsAt: new Date('2026-01-01T11:00:00Z'),
      status: 'pending',
    });
    prisma.clients.findFirst.mockResolvedValue({ id: 5, userId: 42 });
    prisma.services.findFirst.mockResolvedValue({ id: 7, userId: 42 });
    prisma.records.findFirst.mockResolvedValueOnce({ id: 2 });

    await expect(
      service.updateRecordService(
        1,
        {
          startsAt: new Date('2026-01-01T12:00:00Z'),
          endsAt: new Date('2026-01-01T13:00:00Z'),
        } as never,
        42,
      ),
    ).rejects.toBeInstanceOf(ConflictException);

    expect(prisma.records.findFirst).toHaveBeenLastCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          ownerId: 42,
          id: { not: 1 },
        }),
      }),
    );
    expect(prisma.records.update).not.toHaveBeenCalled();
  });

  it('deletes only an occurrence owned by the JWT tenant', async () => {
    prisma.records.findFirst.mockResolvedValueOnce(null);
    await expect(service.deleteRecordService(12, 42)).resolves.toBeNull();
    expect(prisma.records.delete).not.toHaveBeenCalled();

    prisma.records.findFirst.mockResolvedValueOnce({ id: 12, ownerId: 42 });
    prisma.records.delete.mockResolvedValue({ id: 12 });
    await service.deleteRecordService(12, 42);

    expect(prisma.records.delete).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 12 } }),
    );
  });
});
