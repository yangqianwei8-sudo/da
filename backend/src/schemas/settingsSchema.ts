import { z } from 'zod';

export const settingGroupSchema = z.enum(['basic', 'archive', 'storage']);

export const updateSettingsSchema = z.object({
  settings: z.record(z.string(), z.string()),
});

export type UpdateSettingsInput = z.infer<typeof updateSettingsSchema>;
