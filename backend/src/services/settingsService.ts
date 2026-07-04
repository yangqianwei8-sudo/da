import {
  ensureDefaultSettings,
  findAllSettings,
  getSettingValue,
  SETTING_DEFINITIONS,
  updateSettings,
} from '../repositories/settingsRepository.js';
import type { UpdateSettingsInput } from '../schemas/settingsSchema.js';

const uploadMaxSizeMb = Number(process.env.FILE_UPLOAD_MAX_SIZE_MB ?? '50');

export const getSystemSettings = async () => {
  await ensureDefaultSettings();
  const items = await findAllSettings();

  const grouped = {
    basic: items.filter((item) => item.group === 'basic'),
    archive: items.filter((item) => item.group === 'archive'),
    storage: items.filter((item) => item.group === 'storage'),
  };

  return {
    grouped,
    runtime: {
      uploadMaxSizeMb,
      fileStorageDriver: process.env.FILE_STORAGE_DRIVER ?? 'local',
      apiVersion: process.env.npm_package_version ?? '0.0.0',
    },
  };
};

export const saveSystemSettings = async (payload: UpdateSettingsInput, actorId?: string) => {
  const normalized = Object.fromEntries(
    Object.entries(payload.settings).map(([key, value]) => [key, value.trim()]),
  );

  for (const definition of SETTING_DEFINITIONS) {
    const value = normalized[definition.key];
    if (value === undefined) {
      continue;
    }
    if (definition.key === 'archive.defaultPageCount') {
      const pageCount = Number(value);
      if (!Number.isInteger(pageCount) || pageCount < 1) {
        throw new Error('默认页数必须是大于 0 的整数');
      }
    }
    if (definition.key.endsWith('Code') && value.length === 0) {
      throw new Error(`${definition.label}不能为空`);
    }
    if (definition.group === 'storage' && definition.key.includes('default')) {
      const dimension = Number(value);
      if (!Number.isFinite(dimension) || dimension <= 0) {
        throw new Error(`${definition.label}必须是大于 0 的数字`);
      }
    }
  }

  const items = await updateSettings(normalized, actorId);
  return {
    grouped: {
      basic: items.filter((item) => item.group === 'basic'),
      archive: items.filter((item) => item.group === 'archive'),
      storage: items.filter((item) => item.group === 'storage'),
    },
    runtime: {
      uploadMaxSizeMb,
      fileStorageDriver: process.env.FILE_STORAGE_DRIVER ?? 'local',
      apiVersion: process.env.npm_package_version ?? '0.0.0',
    },
  };
};

export { getSettingValue };
