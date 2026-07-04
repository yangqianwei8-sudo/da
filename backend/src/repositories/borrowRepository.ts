import type { Prisma } from '@prisma/client';
import type { BorrowStatus } from '../types/enums.js';
import { prisma } from '../lib/prisma.js';

type Pagination = {
  skip: number;
  take: number;
  orderBy?: string;
  orderDirection?: 'asc' | 'desc';
};

type BorrowFilters = {
  status?: BorrowStatus | BorrowStatus[];
  borrowerId?: string;
  archiveId?: string;
  actualReturnFrom?: Date;
  actualReturnTo?: Date;
};

const buildWhere = (filters: BorrowFilters): Prisma.BorrowRecordWhereInput => {
  const where: Prisma.BorrowRecordWhereInput = {};

  if (filters.archiveId) {
    where.archiveId = filters.archiveId;
  }

  if (filters.borrowerId) {
    where.borrowerId = filters.borrowerId;
  }

  if (filters.status) {
    where.status = Array.isArray(filters.status) ? { in: filters.status } : filters.status;
  }

  if (filters.actualReturnFrom || filters.actualReturnTo) {
    where.actualReturn = {
      ...(filters.actualReturnFrom ? { gte: filters.actualReturnFrom } : {}),
      ...(filters.actualReturnTo ? { lt: filters.actualReturnTo } : {}),
    };
  }

  return where;
};

export const findMany = async (pagination: Pagination, filters: BorrowFilters) => {
  const where = buildWhere(filters);

  const [items, total] = await prisma.$transaction([
    prisma.borrowRecord.findMany({
      where,
      skip: pagination.skip,
      take: pagination.take,
      orderBy: pagination.orderBy
        ? { [pagination.orderBy]: pagination.orderDirection ?? 'asc' }
        : { createdAt: 'desc' },
      include: {
        archive: {
          select: {
            id: true,
            archiveNo: true,
            title: true,
            securityLevel: true,
          },
        },
      },
    }),
    prisma.borrowRecord.count({ where }),
  ]);

  return { items, total };
};

export const findById = (id: string) =>
  prisma.borrowRecord.findUnique({
    where: { id },
    include: {
      archive: true,
    },
  });

export const create = (data: Prisma.BorrowRecordCreateInput) => prisma.borrowRecord.create({ data });

export const update = (id: string, data: Prisma.BorrowRecordUpdateInput) =>
  prisma.borrowRecord.update({
    where: { id },
    data,
  });

export const findActiveByArchive = (archiveId: string) =>
  prisma.borrowRecord.findFirst({
    where: {
      archiveId,
      status: {
        in: ['PENDING', 'APPROVED', 'BORROWED', 'OVERDUE'],
      },
    },
    orderBy: {
      createdAt: 'desc',
    },
  });

