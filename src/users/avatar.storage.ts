import { BadRequestException } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { mkdirSync } from 'fs';
import { open } from 'fs/promises';
import { resolve } from 'path';
import { diskStorage } from 'multer';

export const AVATAR_MAX_SIZE = 5 * 1024 * 1024;
export const AVATAR_DIRECTORY = resolve(process.cwd(), 'uploads', 'avatars');

const allowedTypes = new Map([
  ['image/jpeg', 'jpg'],
  ['image/png', 'png'],
]);

export const avatarStorage = diskStorage({
  destination: (_request, _file, callback) => {
    mkdirSync(AVATAR_DIRECTORY, { recursive: true });
    callback(null, AVATAR_DIRECTORY);
  },
  filename: (_request, file, callback) => {
    const extension = allowedTypes.get(file.mimetype);
    if (!extension) {
      callback(new BadRequestException('Допустимы только JPG и PNG'), '');
      return;
    }
    callback(null, `${randomUUID()}.${extension}`);
  },
});

export const avatarFileFilter = (
  _request: Express.Request,
  file: Express.Multer.File,
  callback: (error: Error | null, acceptFile: boolean) => void,
) => {
  if (!allowedTypes.has(file.mimetype)) {
    callback(new BadRequestException('Допустимы только JPG и PNG'), false);
    return;
  }
  callback(null, true);
};

export const isValidAvatarFileName = (fileName: string) =>
  /^[0-9a-f-]+\.(?:jpg|png)$/.test(fileName);

export const isValidAvatarContents = async (
  filePath: string,
  mimeType: string,
): Promise<boolean> => {
  const file = await open(filePath, 'r');
  try {
    const signature = Buffer.alloc(8);
    const { bytesRead } = await file.read(signature, 0, signature.length, 0);
    if (mimeType === 'image/jpeg') {
      return (
        bytesRead >= 3 &&
        signature[0] === 0xff &&
        signature[1] === 0xd8 &&
        signature[2] === 0xff
      );
    }
    if (mimeType === 'image/png') {
      return (
        bytesRead === 8 &&
        signature.equals(
          Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
        )
      );
    }
    return false;
  } finally {
    await file.close();
  }
};
