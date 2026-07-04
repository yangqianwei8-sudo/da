import { z } from 'zod';

export const auditLogQuerySchema = z.object({
  actorId: z.string().trim().min(1).optional(),
  actions: z
    .union([z.string().trim().min(1), z.array(z.string().trim().min(1))])
    .optional()
    .transform((value) => {
      if (!value) return undefined;
      return Array.isArray(value) ? value : [value];
    }),
  targetTypes: z
    .union([z.string().trim().min(1), z.array(z.string().trim().min(1))])
    .optional()
    .transform((value) => {
      if (!value) return undefined;
      return Array.isArray(value) ? value : [value];
    }),
  from: z.coerce.date().optional(),
  to: z.coerce.date().optional(),
  search: z.string().trim().min(1).optional(),
});

export type AuditLogFilters = {
  actorId?: string;
  actions?: string[];
  targetTypes?: string[];
  from?: Date;
  to?: Date;
  search?: string;
};
