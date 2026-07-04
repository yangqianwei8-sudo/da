import { z } from 'zod';

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  pageSize: z.coerce.number().int().positive().max(100).optional(),
  orderBy: z.string().optional(),
  orderDirection: z.enum(['asc', 'desc']).optional(),
});

export type PaginationQuery = z.infer<typeof paginationQuerySchema>;

export const parsePaginationQuery = (raw: unknown) => {
  const { page = 1, pageSize = 20, orderBy, orderDirection } =
    paginationQuerySchema.parse(raw ?? {});

  return {
    page,
    pageSize,
    skip: (page - 1) * pageSize,
    take: pageSize,
    orderBy,
    orderDirection,
  };
};

