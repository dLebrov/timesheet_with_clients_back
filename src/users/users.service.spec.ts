import { UnauthorizedException } from '@nestjs/common';
import * as argon2 from 'argon2';
import type { AuthService } from 'src/auth/auth.service';
import type { PrismaService } from 'src/prisma/prisma.service';
import { UsersService } from './users.service';

jest.mock('argon2', () => ({
  verify: jest.fn(),
  hash: jest.fn(),
}));

describe('UsersService current profile', () => {
  const prisma = {
    users: {
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  };
  const auth = {} as AuthService;
  const service = new UsersService(prisma as unknown as PrismaService, auth);

  beforeEach(() => jest.clearAllMocks());

  it('updates only the user selected by JWT id', async () => {
    prisma.users.findUnique.mockResolvedValue({ id: 12 });
    prisma.users.update.mockResolvedValue({
      id: 12,
      name: 'Новое имя',
    });

    await service.updateProfile(12, { name: 'Новое имя' });

    expect(prisma.users.update).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 12 },
        data: { name: 'Новое имя' },
      }),
    );
  });

  it('rejects an invalid current password', async () => {
    prisma.users.findUnique.mockResolvedValue({ password: 'stored-hash' });
    (argon2.verify as jest.Mock).mockResolvedValue(false);

    await expect(
      service.updatePassword(12, {
        currentPassword: 'wrong-password',
        newPassword: 'new-password',
      }),
    ).rejects.toBeInstanceOf(UnauthorizedException);
    expect(prisma.users.update).not.toHaveBeenCalled();
  });

  it('hashes the new password after verifying the current one', async () => {
    prisma.users.findUnique.mockResolvedValue({ password: 'stored-hash' });
    (argon2.verify as jest.Mock).mockResolvedValue(true);
    (argon2.hash as jest.Mock).mockResolvedValue('new-hash');

    await service.updatePassword(12, {
      currentPassword: 'current-password',
      newPassword: 'new-password',
    });

    expect(argon2.verify).toHaveBeenCalledWith(
      'stored-hash',
      'current-password',
    );
    expect(prisma.users.update).toHaveBeenCalledWith({
      where: { id: 12 },
      data: { password: 'new-hash' },
    });
  });
});
