import { createHash, randomUUID } from 'crypto';
import fs from 'fs/promises';
import path from 'path';
import type { Readable } from 'stream';
import { storageConfig } from '../config/storage.js';
import { logger } from '../utils/logger.js';

export type StoredFile = {
  fileKey: string;
  fileName: string;
  fileSize: number;
  mimeType?: string;
  checksum: string;
  storageProvider: string;
  storagePath: string;
};

type SaveFileParams = {
  buffer: Buffer;
  originalName: string;
  mimeType?: string;
};

const buildFileKey = (originalName: string) => {
  const ext = path.extname(originalName);
  const baseKey = randomUUID().replace(/-/g, '');
  return ext ? `${baseKey}${ext.toLowerCase()}` : baseKey;
};

const getAbsolutePath = (fileKey: string) => path.join(storageConfig.root, fileKey);

export const saveFile = async ({ buffer, originalName, mimeType }: SaveFileParams): Promise<StoredFile> => {
  const fileKey = buildFileKey(originalName);
  const absolutePath = getAbsolutePath(fileKey);

  await fs.mkdir(path.dirname(absolutePath), { recursive: true });
  await fs.writeFile(absolutePath, buffer);

  const checksum = createHash('sha256').update(buffer).digest('hex');

  return {
    fileKey,
    fileName: originalName,
    fileSize: buffer.length,
    mimeType,
    checksum,
    storageProvider: storageConfig.driver,
    storagePath: fileKey,
  };
};

export const getFileStream = async (fileKey: string): Promise<Readable> => {
  const absolutePath = getAbsolutePath(fileKey);
  const stats = await fs.stat(absolutePath);
  if (!stats.isFile()) {
    throw new Error('File not found');
  }
  return fs.open(absolutePath, 'r').then((handle) => {
    const stream = handle.createReadStream();
    stream.on('close', () => handle.close().catch((error) => logger.error({ error }, 'Failed to close file handle')));
    return stream;
  });
};

export const deleteFile = async (fileKey: string) => {
  const absolutePath = getAbsolutePath(fileKey);
  try {
    await fs.unlink(absolutePath);
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== 'ENOENT') {
      logger.error({ error, fileKey }, 'Failed to delete stored file');
      throw error;
    }
  }
};

export const getFileMetadata = async (fileKey: string) => {
  const absolutePath = getAbsolutePath(fileKey);
  const stats = await fs.stat(absolutePath);
  return {
    fileKey,
    fileSize: stats.size,
    updatedAt: stats.mtime,
  };
};

