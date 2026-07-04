import { z } from 'zod';

const statusSchema = z.enum(['ACTIVE', 'INACTIVE']).default('ACTIVE');

const positiveDimension = z.number().positive('尺寸必须大于 0');

export const archiveRoomSchema = z.object({
  code: z
    .string()
    .min(1)
    .max(32)
    .regex(/^[A-Za-z0-9_-]+$/, '编号仅支持字母、数字、下划线或中划线'),
  name: z.string().min(1).max(100),
  location: z.string().max(200).nullish(),
  manager: z.string().max(50).nullish(),
  description: z.string().max(500).nullish(),
  status: statusSchema.optional(),
});

export const storageCabinetSchema = z.object({
  code: z
    .string()
    .min(1)
    .max(32)
    .regex(/^[A-Za-z0-9_-]+$/, '编号仅支持字母、数字、下划线或中划线'),
  name: z.string().min(1).max(100),
  description: z.string().max(500).nullish(),
  status: statusSchema.optional(),
});

export const storageLayerSchema = z.object({
  levelNo: z.number().int().min(1).max(99),
  name: z.string().max(100).nullish(),
  description: z.string().max(500).nullish(),
  widthX: positiveDimension,
  spanY: positiveDimension,
  heightZ: positiveDimension,
});

export const storageBoxSchema = z.object({
  code: z
    .string()
    .min(1)
    .max(32)
    .regex(/^[A-Za-z0-9_-]+$/, '编号仅支持字母、数字、下划线或中划线'),
  name: z.string().max(100).nullish(),
  widthX: positiveDimension,
  spanY: positiveDimension,
  heightZ: positiveDimension,
  capacity: z.number().int().positive().nullish().describe('建议容量，单位：页'),
  description: z.string().max(500).nullish(),
  status: statusSchema.optional(),
});

export const storageAutoMatchSchema = z.object({
  widthX: z.coerce.number().positive(),
  spanY: z.coerce.number().positive(),
  heightZ: z.coerce.number().positive(),
  pageCount: z.coerce.number().int().positive().optional().default(1),
});

export type ArchiveRoomInput = z.infer<typeof archiveRoomSchema>;
export type StorageCabinetInput = z.infer<typeof storageCabinetSchema>;
export type StorageLayerInput = z.infer<typeof storageLayerSchema>;
export type StorageBoxInput = z.infer<typeof storageBoxSchema>;
export type StorageAutoMatchInput = z.infer<typeof storageAutoMatchSchema>;
