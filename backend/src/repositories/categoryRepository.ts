import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';

type Pagination = {
  skip: number;
  take: number;
  orderBy?: string;
  orderDirection?: 'asc' | 'desc';
};

export const findMany = async ({ skip, take, orderBy, orderDirection }: Pagination) => {
  const [items, total] = await prisma.$transaction([
    prisma.archiveCategory.findMany({
      skip,
      take,
      orderBy: orderBy ? { [orderBy]: orderDirection ?? 'asc' } : { createdAt: 'desc' },
      include: {
        parent: {
          select: { id: true, name: true, code: true },
        },
        children: {
          select: { id: true, name: true, code: true },
        },
      },
    }),
    prisma.archiveCategory.count(),
  ]);

  return { items, total };
};

export const findById = (id: string) =>
  prisma.archiveCategory.findUnique({
    where: { id },
    include: {
      parent: true,
      children: true,
    },
  });

export const create = (data: Prisma.ArchiveCategoryCreateInput) =>
  prisma.archiveCategory.create({ data });

export const update = (id: string, data: Prisma.ArchiveCategoryUpdateInput) =>
  prisma.archiveCategory.update({
    where: { id },
    data,
  });

export const remove = (id: string) =>
  prisma.archiveCategory.delete({
    where: { id },
  });

