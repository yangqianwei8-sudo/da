import { z } from 'zod';

export const archiveCategorySchema = z.object({
  name: z.string().min(1),
  code: z.string().min(1),
  description: z.string().optional(),
  parentId: z.string().uuid().nullable().optional(),
});

export type ArchiveCategoryInput = z.infer<typeof archiveCategorySchema>;

