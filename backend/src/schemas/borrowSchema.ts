import { z } from 'zod';
import {
  BORROW_METHOD_VALUES,
  BORROW_STATUS_VALUES,
  BorrowStatus,
} from '../types/enums.js';

export const borrowRequestSchema = z.object({
  archiveId: z.string().cuid(),
  borrowMethod: z.enum(BORROW_METHOD_VALUES),
  plannedReturn: z.coerce.date().optional(),
  purpose: z.string().max(500).optional(),
});

export const borrowApprovalSchema = z.object({
  approved: z.boolean(),
  plannedReturn: z.coerce.date().optional(),
  comment: z.string().max(500).optional(),
});

export const borrowReturnSchema = z.object({
  comment: z.string().max(500).optional(),
});

export const borrowFiltersSchema = z.object({
  status: z
    .union([z.string(), z.array(z.enum(BORROW_STATUS_VALUES))])
    .optional()
    .transform((value) => {
      if (!value) {
        return undefined;
      }

      if (Array.isArray(value)) {
        return value;
      }

      const candidates = value
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean) as BorrowStatus[];

      const validSet = new Set<string>(BORROW_STATUS_VALUES);
      return candidates.filter((item) => validSet.has(item)) as BorrowStatus[];
    }),
  archiveId: z.string().cuid().optional(),
  borrowerOnly: z.coerce.boolean().optional(),
  page: z.coerce.number().int().positive().optional(),
  pageSize: z.coerce.number().int().positive().max(100).optional(),
  returnedFrom: z.coerce.date().optional(),
  returnedTo: z.coerce.date().optional(),
});

export type BorrowRequestInput = z.infer<typeof borrowRequestSchema>;
export type BorrowApprovalInput = z.infer<typeof borrowApprovalSchema>;
export type BorrowReturnInput = z.infer<typeof borrowReturnSchema>;
export type BorrowFiltersInput = z.infer<typeof borrowFiltersSchema>;

