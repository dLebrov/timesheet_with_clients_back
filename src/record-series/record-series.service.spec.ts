import type { PrismaService } from 'src/prisma/prisma.service';
import { RecordSeriesService } from './record-series.service';

describe('RecordSeriesService', () => {
  const prisma = {
    $transaction: jest.fn(),
    clients: { findFirst: jest.fn() },
    services: { findFirst: jest.fn() },
    record_series: {
      create: jest.fn(),
      findFirst: jest.fn(),
      findUniqueOrThrow: jest.fn(),
      update: jest.fn(),
    },
    records: {
      count: jest.fn(),
      createMany: jest.fn(),
      findMany: jest.fn(),
      updateMany: jest.fn(),
    },
  };
  const service = new RecordSeriesService(prisma as unknown as PrismaService);

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.$transaction.mockImplementation((callback) => callback(prisma));
  });

  it('materializes occurrences atomically with the series', async () => {
    prisma.clients.findFirst.mockResolvedValue({ id: 1, userId: 7 });
    prisma.services.findFirst.mockResolvedValue({
      id: 2,
      userId: 7,
      duration: 45,
      defaultPrice: 1500,
    });
    prisma.record_series.create.mockResolvedValue({
      id: 10,
      price: 1500,
      description: null,
    });
    prisma.record_series.findUniqueOrThrow.mockResolvedValue({ id: 10 });

    await service.create(
      {
        clientId: 1,
        serviceId: 2,
        startDate: new Date('2026-01-05'),
        until: new Date('2026-01-05'),
        slots: [{ weekday: 1, time: '10:00' }],
        status: 'processed',
        isPaid: true,
      },
      7,
    );

    expect(prisma.$transaction).toHaveBeenCalledTimes(1);
    expect(prisma.records.createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({
          ownerId: 7,
          seriesId: 10,
          startsAt: new Date('2026-01-05T07:00:00.000Z'),
          endsAt: new Date('2026-01-05T07:45:00.000Z'),
          status: 'processed',
          isPaid: true,
        }),
      ],
    });
  });

  it('keeps legacy pending and unpaid defaults', async () => {
    prisma.clients.findFirst.mockResolvedValue({ id: 1, userId: 7 });
    prisma.services.findFirst.mockResolvedValue({
      id: 2,
      userId: 7,
      duration: 45,
      defaultPrice: 1500,
    });
    prisma.record_series.create.mockResolvedValue({
      id: 11,
      price: 1500,
      description: null,
    });
    prisma.record_series.findUniqueOrThrow.mockResolvedValue({ id: 11 });

    await service.create(
      {
        clientId: 1,
        serviceId: 2,
        startDate: new Date('2026-01-05'),
        until: new Date('2026-01-05'),
        slots: [{ weekday: 1, time: '10:00' }],
      },
      7,
    );

    expect(prisma.records.createMany).toHaveBeenCalledWith({
      data: [expect.objectContaining({ status: 'pending', isPaid: false })],
    });
  });

  it('does not recreate future paid or completed occurrences during a bulk update', async () => {
    prisma.record_series.findFirst.mockResolvedValue({
      id: 10,
      ownerId: 7,
      clientId: 1,
      serviceId: 2,
      startDate: new Date('2026-01-05'),
      until: new Date('2026-01-12'),
      slots: [{ weekday: 1, time: '10:00' }],
      duration: 45,
      price: 1500,
      description: null,
    });
    prisma.clients.findFirst.mockResolvedValue({ id: 1, userId: 7 });
    prisma.services.findFirst.mockResolvedValue({
      id: 2,
      userId: 7,
      duration: 45,
      defaultPrice: 1500,
    });
    prisma.records.findMany.mockResolvedValue([
      { startsAt: new Date('2026-01-05T07:00:00.000Z') },
    ]);
    prisma.records.updateMany.mockResolvedValue({ count: 1 });
    prisma.record_series.update.mockResolvedValue({ id: 10 });
    prisma.record_series.create.mockResolvedValue({
      id: 11,
      price: 1500,
      description: null,
    });
    prisma.record_series.findUniqueOrThrow.mockResolvedValue({ id: 11 });

    const result = await service.update(
      10,
      { startDate: new Date('2026-01-05') },
      { scope: 'following', effectiveFrom: new Date('2026-01-05') },
      7,
    );

    expect(prisma.records.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({ seriesId: 10, ownerId: 7 }),
      }),
    );
    expect(prisma.records.createMany).toHaveBeenCalledWith({
      data: [
        expect.objectContaining({
          startsAt: new Date('2026-01-12T07:00:00.000Z'),
        }),
      ],
    });
    expect(result).toEqual(
      expect.objectContaining({ affectedCount: 1, skippedCount: 1 }),
    );
  });

  it('cancels only future pending unpaid records when deactivating a series', async () => {
    prisma.record_series.findFirst.mockResolvedValue({ id: 10, ownerId: 7 });
    prisma.records.count.mockResolvedValue(2);
    prisma.records.updateMany.mockResolvedValue({ count: 3 });
    prisma.record_series.update.mockResolvedValue({ id: 10, isActive: false });

    const result = await service.deactivate(10, 7, { scope: 'all' });

    expect(prisma.records.updateMany).toHaveBeenCalledWith({
      where: expect.objectContaining({
        seriesId: 10,
        ownerId: 7,
        status: 'pending',
        isPaid: false,
      }),
      data: { status: 'canceled' },
    });
    expect(result).toEqual(
      expect.objectContaining({ affectedCount: 3, skippedCount: 2 }),
    );
  });
});
