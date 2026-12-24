import { randomUUID } from 'crypto';
import { unlink, writeFile } from 'fs/promises';
import { tmpdir } from 'os';
import { resolve } from 'path';
import {
  isValidAvatarContents,
  isValidAvatarFileName,
} from './avatar.storage';

describe('avatar storage validation', () => {
  const files: string[] = [];

  afterEach(async () => {
    await Promise.all(files.splice(0).map((file) => unlink(file).catch(() => undefined)));
  });

  const createFile = async (contents: Buffer) => {
    const file = resolve(tmpdir(), `avatar-test-${randomUUID()}`);
    files.push(file);
    await writeFile(file, contents);
    return file;
  };

  it('accepts a PNG signature', async () => {
    const file = await createFile(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    );

    await expect(isValidAvatarContents(file, 'image/png')).resolves.toBe(true);
  });

  it('rejects spoofed image contents', async () => {
    const file = await createFile(Buffer.from('not-an-image'));

    await expect(isValidAvatarContents(file, 'image/jpeg')).resolves.toBe(false);
  });

  it('only accepts generated avatar file names', () => {
    expect(isValidAvatarFileName(`${randomUUID()}.jpg`)).toBe(true);
    expect(isValidAvatarFileName('../avatar.jpg')).toBe(false);
    expect(isValidAvatarFileName('avatar.svg')).toBe(false);
  });
});
