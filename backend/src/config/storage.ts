import fs from 'fs';
import path from 'path';
import { logger } from '../utils/logger.js';

const defaultRoot = path.resolve(process.cwd(), 'storage', 'uploads');
const driver = process.env.FILE_STORAGE_DRIVER ?? 'local';
const root = process.env.FILE_STORAGE_ROOT
  ? path.resolve(process.cwd(), process.env.FILE_STORAGE_ROOT)
  : defaultRoot;

try {
  fs.mkdirSync(root, { recursive: true });
} catch (error) {
  logger.error({ error, root }, 'Failed to initialize storage root directory');
  throw error;
}

export const storageConfig = {
  driver,
  root,
  tmpDir: path.resolve(process.cwd(), 'storage', 'tmp'),
};

try {
  fs.mkdirSync(storageConfig.tmpDir, { recursive: true });
} catch (error) {
  logger.error({ error }, 'Failed to initialize temporary storage directory');
  throw error;
}

