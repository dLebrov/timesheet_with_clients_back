import { BadRequestException, NotFoundException } from '@nestjs/common';
import type { PrismaService } from 'src/prisma/prisma.service';
import { ServicesService } from './services.service';

describe('ServicesService role fields', () => {
  const prisma = {
    $transaction: jest.fn(),
    users: { findUnique: jest.fn() },
    subjects: { findFirst: jest.fn() },
    record_series: { updateMany: jest.fn() },
    services: {
      create: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
      update: jest.fn(),
    },
  };
  const service = new ServicesService(prisma as unknown as PrismaService);

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.$transaction.mockImplementation((callback) => callback(prisma));
  });

  it('connects a teacher service only to an owned subject', async () => {
    prisma.users.findUnique.mockResolvedValue({ role: 'teacher' });
    prisma.subjects.findFirst.mockResolvedValue({ id: 4 });
    prisma.services.create.mockResolvedValue({ id: 10 });

    await service.createServiceService({
      name: 'Подготовка',
      subjectId: 4,
      userId: 7,
    });

    expect(prisma.subjects.findFirst).toHaveBeenCalledWith({
      where: { id: 4, userId: 7 },
      select: { id: true },
    });
  });

  it('does not expose a foreign subject', async () => {
    prisma.users.findUnique.mockResolvedValue({ role: 'teacher' });
    prisma.subjects.findFirst.mockResolvedValue(null);

    await expect(
      service.createServiceService({
        name: 'Подготовка',
        subjectId: 99,
        userId: 7,
      }),
    ).rejects.toBeInstanceOf(NotFoundException);
  });

  it('rejects subjectId for a doctor and category for a teacher', async () => {
    prisma.users.findUnique.mockResolvedValueOnce({ role: 'doctor' });
    await expect(
      service.createServiceService({ name: 'Приём', subjectId: 4, userId: 7 }),
    ).rejects.toBeInstanceOf(BadRequestException);

    prisma.users.findUnique.mockResolvedValueOnce({ role: 'teacher' });
    await expect(
      service.createServiceService({
        name: 'Занятие',
        category: 'Консультация',
        userId: 7,
      }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('returns inactive services so they can be reactivated', async () => {
    prisma.services.findMany.mockResolvedValue([
      { id: 1, isActive: true },
      { id: 2, isActive: false },
    ]);

    const result = await service.getAllServicesService(7);

    expect(prisma.services.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: 7 } }),
    );
    expect(result).toHaveLength(2);
  });

  it('soft-deletes an owned service and deactivates its series', async () => {
    prisma.services.findFirst.mockResolvedValue({ id: 2, userId: 7 });
    prisma.record_series.updateMany.mockResolvedValue({ count: 1 });
    prisma.services.update.mockResolvedValue({ id: 2, isActive: false });

    const result = await service.deleteServiceService(2, 7);

    expect(prisma.record_series.updateMany).toHaveBeenCalledWith({
      where: { serviceId: 2, ownerId: 7 },
      data: { isActive: false },
    });
    expect(prisma.services.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 2 },
        data: { isActive: false },
      }),
    );
    expect(result).toEqual({ id: 2, isActive: false });
  });
});
