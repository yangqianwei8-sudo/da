import type { Request, Response } from 'express';
import { updateSettingsSchema } from '../schemas/settingsSchema.js';
import * as settingsService from '../services/settingsService.js';
import * as auditLogService from '../services/auditLogService.js';
import { HttpError } from '../utils/httpError.js';

export const getSettings = async (_req: Request, res: Response) => {
  const result = await settingsService.getSystemSettings();
  res.json(result);
};

export const updateSettings = async (req: Request, res: Response) => {
  const payload = updateSettingsSchema.parse(req.body);
  try {
    const result = await settingsService.saveSystemSettings(payload, req.user?.id);
    await auditLogService.record({
      action: 'SYSTEM_SETTINGS_UPDATE',
      targetType: 'SYSTEM_SETTING',
      targetId: 'global',
      actorId: req.user?.id,
      metadata: { keys: Object.keys(payload.settings) },
      request: req,
    });
    res.json(result);
  } catch (error) {
    throw new HttpError(400, error instanceof Error ? error.message : '设置保存失败');
  }
};

export const getPublicSettings = async (_req: Request, res: Response) => {
  const [companyCode, pageCount] = await Promise.all([
    settingsService.getSettingValue('archive.defaultCompanyCode', 'WH'),
    settingsService.getSettingValue('archive.defaultPageCount', '1'),
  ]);
  res.json({
    archive: {
      defaultCompanyCode: companyCode,
      defaultPageCount: Number(pageCount) || 1,
    },
  });
};
