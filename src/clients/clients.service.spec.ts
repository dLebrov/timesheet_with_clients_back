import { PrismaService } from 'src/prisma/prisma.service';
import { ClientsService } from './clients.service';
import { BadRequestException } from '@nestjs/common';

describe('ClientsService tenant isolation', () => {
  const prisma = {
    $transaction: jest.fn(),
    users: { findUnique: jest.fn() },
    subjects: { count: jest.fn() },
    client_subjects: {
      createMany: jest.fn(),
      deleteMany: jest.fn(),
    },
    clients: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      findUniqueOrThrow: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
  };
  const service = new ClientsService(prisma as unknown as PrismaService);

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.$transaction.mockImplementation((callback) => callback(prisma));
  });

  it('scopes client list by JWT user id', async () => {
    prisma.clients.findMany.mockResolvedValue([]);

    await service.getAllClientsService(9);

    expect(prisma.clients.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { userId: 9 } }),
    );
  });

  it('does not update a client outside the tenant', async () => {
    prisma.clients.findFirst.mockResolvedValue(null);

    const result = await service.updateClientService(
      100,
      { name: 'Hidden' } as never,
      9,
    );

    expect(result).toBeNull();
    expect(prisma.clients.findFirst).toHaveBeenCalledWith({
      where: { id: 100, userId: 9 },
    });
    expect(prisma.clients.update).not.toHaveBeenCalled();
  });

  it('creates client and subject links in one transaction', async () => {
    prisma.users.findUnique.mockResolvedValue({ id: 9, role: 'teacher' });
    prisma.subjects.count.mockResolvedValue(2);
    prisma.clients.create.mockResolvedValue({ id: 100 });
    prisma.clients.findUniqueOrThrow.mockResolvedValue({ id: 100 });

    await service.createClientService(
      { name: 'Ученик', subjectIds: [3, 4] } as never,
      9,
    );

    expect(prisma.client_subjects.createMany).toHaveBeenCalledWith({
      data: [
        { clientId: 100, subjectId: 3 },
        { clientId: 100, subjectId: 4 },
      ],
    });
  });

  it('rejects teacher-only fields for a doctor', async () => {
    prisma.users.findUnique.mockResolvedValue({ id: 9, role: 'doctor' });

    await expect(
      service.createClientService({ name: 'Пациент', group: 'A' } as never, 9),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(prisma.clients.create).not.toHaveBeenCalled();
  });

  it('passes explicit nulls through to Prisma so optional fields are cleared', async () => {
    prisma.clients.findFirst.mockResolvedValue({
      id: 100,
      userId: 9,
      grade: '10 класс',
      group: 'ЕГЭ',
    });
    prisma.users.findUnique.mockResolvedValue({ id: 9, role: 'teacher' });
    prisma.clients.update.mockResolvedValue({ id: 100 });
    prisma.clients.findUniqueOrThrow.mockResolvedValue({ id: 100 });

    await service.updateClientService(
      100,
      {
        surname: null,
        birthDate: null,
        grade: null,
        group: null,
        description: null,
      } as never,
      9,
    );

    expect(prisma.clients.update).toHaveBeenCalledWith({
      where: { id: 100 },
      data: {
        surname: null,
        birthDate: null,
        grade: null,
        group: null,
        description: null,
      },
    });
  });

  it('deletes only an owned client and relies on declared database cascades', async () => {
    prisma.clients.findFirst.mockResolvedValueOnce(null);
    await expect(service.deleteClientService(100, 9)).resolves.toBeNull();
    expect(prisma.clients.delete).not.toHaveBeenCalled();

    prisma.clients.findFirst.mockResolvedValueOnce({ id: 100, userId: 9 });
    prisma.clients.delete.mockResolvedValue({ id: 100 });
    await service.deleteClientService(100, 9);

    expect(prisma.clients.delete).toHaveBeenCalledWith(
      expect.objectContaining({ where: { id: 100 } }),
    );
  });
});
