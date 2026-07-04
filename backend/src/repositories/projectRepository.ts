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
    prisma.project.findMany({
      skip,
      take,
      orderBy: orderBy ? { [orderBy]: orderDirection ?? 'asc' } : { createdAt: 'desc' },
      include: {
        orgUnit: true,
        archives: {
          select: {
            id: true,
            archiveNo: true,
            title: true,
            securityLevel: true,
            retentionPeriod: true,
          },
          take: 5,
          orderBy: { createdAt: 'desc' },
        },
      },
    }),
    prisma.project.count(),
  ]);

  return { items, total };
};

export const findById = (id: string) =>
  prisma.project.findUnique({
    where: { id },
    include: {
      orgUnit: true,
      archives: true,
    },
  });

export const create = (data: Prisma.ProjectCreateInput) => prisma.project.create({ data });

export const update = (id: string, data: Prisma.ProjectUpdateInput) =>
  prisma.project.update({
    where: { id },
    data,
  });

export const remove = (id: string) =>
  prisma.project.delete({
    where: { id },
  });

