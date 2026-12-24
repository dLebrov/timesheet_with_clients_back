import { BadRequestException, NotFoundException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { existsSync } from 'fs';
import { unlink, writeFile } from 'fs/promises';
import { tmpdir } from 'os';
import { resolve } from 'path';
import { UsersController } from './users.controller';
import type { UsersService } from './users.service';

describe('UsersController avatar', () => {
  const usersService = { updateProfile: jest.fn() };
  const controller = new UsersController(
    usersService as unknown as UsersService,
  );
  const files: string[] = [];

  afterEach(async () => {
    jest.clearAllMocks();
    await Promise.all(
      files.splice(0).map((file) => unlink(file).catch(() => undefined)),
    );
  });

  const createPng = async () => {
    const path = resolve(tmpdir(), `avatar-controller-${randomUUID()}.png`);
    files.push(path);
    await writeFile(
      path,
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    );
    return path;
  };

  it('removes the uploaded file when the database update fails', async () => {
    const path = await createPng();
    usersService.updateProfile.mockRejectedValue(new Error('database error'));

    await expect(
      controller.uploadAvatar(
        { id: 1 },
        {
          path,
          filename: `${randomUUID()}.png`,
          mimetype: 'image/png',
        } as Express.Multer.File,
      ),
    ).rejects.toThrow('database error');

    expect(existsSync(path)).toBe(false);
  });

  it('rejects path traversal before serving a file', () => {
    expect(() =>
      controller.getAvatar('../secret.png', {} as never),
    ).toThrow(NotFoundException);
  });

  it('rejects a spoofed image and removes it', async () => {
    const path = resolve(tmpdir(), `avatar-controller-${randomUUID()}.jpg`);
    files.push(path);
    await writeFile(path, Buffer.from('not-an-image'));

    await expect(
      controller.uploadAvatar(
        { id: 1 },
        {
          path,
          filename: `${randomUUID()}.jpg`,
          mimetype: 'image/jpeg',
        } as Express.Multer.File,
      ),
    ).rejects.toBeInstanceOf(BadRequestException);

    expect(existsSync(path)).toBe(false);
    expect(usersService.updateProfile).not.toHaveBeenCalled();
  });
});
