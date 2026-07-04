import { z } from 'zod';
import { PROJECT_STATUS_VALUES } from '../types/enums.js';

export const projectSchema = z.object({
  code: z.string().min(1),
  name: z.string().min(1),
  description: z.string().optional(),
  orgUnitId: z.string().uuid().nullable().optional(),
  startDate: z.coerce.date().optional(),
  endDate: z.coerce.date().optional(),
  status: z.enum(PROJECT_STATUS_VALUES).optional(),
});

export type ProjectInput = z.infer<typeof projectSchema>;

