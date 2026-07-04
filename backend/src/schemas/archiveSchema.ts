import { z } from 'zod';
import {
  ARCHIVE_PRIMARY_CATEGORY_VALUES,
  ARCHIVE_RETENTION_PERIOD_VALUES,
  ARCHIVE_SECURITY_LEVEL_VALUES,
} from '../types/enums.js';

const metadataSchema = z.union([z.string(), z.record(z.any())]).optional();

export const archiveCreateSchema = z.object({
  title: z.string().min(1),
  primaryCategory: z.enum(ARCHIVE_PRIMARY_CATEGORY_VALUES).default('PROJECT'),
  companyCode: z.string().min(1).optional(),
  projectId: z.string().cuid().nullable().optional(),
  customProjectCode: z
    .string()
    .min(2)
    .regex(/^[a-zA-Z0-9-]+$/, '项目编号仅支持字母、数字或中划线')
    .optional(),
  categoryId: z.string().cuid(),
  orgUnitId: z.string().cuid().nullable().optional(),
  securityLevel: z.enum(ARCHIVE_SECURITY_LEVEL_VALUES).optional(),
  retentionPeriod: z.enum(ARCHIVE_RETENTION_PERIOD_VALUES).optional(),
  keywords: z.string().optional(),
  summary: z.string().optional(),
  storageLocation: z.string().optional(),
  storageBoxId: z.string().cuid().nullable().optional(),
  fileType: z.string().optional(),
  fileSize: z.number().int().positive().optional(),
  pageCount: z.number().int().positive().default(1),
  createdDate: z.coerce.date(),
  archiveDate: z.coerce.date().optional(),
  createdBy: z.string().optional(),
  updatedBy: z.string().optional(),
  metadata: metadataSchema,
});

export const archiveUpdateSchema = archiveCreateSchema
  .omit({
    primaryCategory: true,
    companyCode: true,
    customProjectCode: true,
    projectId: true,
  })
  .partial()
  .extend({
    projectId: z.string().cuid().nullable().optional(),
  });

export const archiveQuerySchema = z.object({
  search: z.string().optional(),
  keyword: z.string().optional(),
  primaryCategory: z.enum(ARCHIVE_PRIMARY_CATEGORY_VALUES).optional(),
  projectId: z.string().cuid().optional(),
  categoryId: z.string().cuid().optional(),
  securityLevel: z.enum(ARCHIVE_SECURITY_LEVEL_VALUES).optional(),
  retentionPeriod: z.enum(ARCHIVE_RETENTION_PERIOD_VALUES).optional(),
  companyCode: z.string().optional(),
  projectCode: z.string().optional(),
  fromDate: z.coerce.date().optional(),
  toDate: z.coerce.date().optional(),
  archiveFromDate: z.coerce.date().optional(),
  archiveToDate: z.coerce.date().optional(),
  storageRoomId: z.string().cuid().optional(),
  storageCabinetId: z.string().cuid().optional(),
  storageLayerId: z.string().cuid().optional(),
  storageBoxId: z.string().cuid().optional(),
  shelvingStatus: z.enum(['UNSHELVED', 'SHELVED']).optional(),
});

export const archiveShelvingSchema = z.object({
  archiveIds: z.array(z.string().cuid()).min(1, '请至少选择一份档案'),
  storageBoxId: z.string().cuid(),
});

export type ArchiveCreateInput = z.infer<typeof archiveCreateSchema>;
export type ArchiveUpdateInput = z.infer<typeof archiveUpdateSchema>;
export type ArchiveFilters = z.infer<typeof archiveQuerySchema>;
export type ArchiveShelvingInput = z.infer<typeof archiveShelvingSchema>;
