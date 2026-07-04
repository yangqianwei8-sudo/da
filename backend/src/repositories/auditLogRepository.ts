import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import type { AuditLogFilters } from '../schemas/auditLogSchema.js';

type Pagination = {
  skip: number;
  take: number;
  orderBy?: string;
  orderDirection?: 'asc' | 'desc';
};

const buildWhere = (filters: AuditLogFilters): Prisma.AuditLogWhereInput => {
  const where: Prisma.AuditLogWhereInput = {};

  if (filters.actorId) {
    where.actorId = { equals: filters.actorId };
  }

  if (filters.actions && filters.actions.length > 0) {
    where.action = { in: filters.actions };
  }

  if (filters.targetTypes && filters.targetTypes.length > 0) {
    where.targetType = { in: filters.targetTypes };
  }

  if (filters.from || filters.to) {
    where.createdAt = {};
    if (filters.from) {
      where.createdAt.gte = filters.from;
    }
    if (filters.to) {
      where.createdAt.lte = filters.to;
    }
  }

  if (filters.search) {
    where.OR = [
      { metadata: { contains: filters.search, mode: 'insensitive' } },
      { targetId: { contains: filters.search, mode: 'insensitive' } },
      { action: { contains: filters.search, mode: 'insensitive' } },
      {
        actor: {
          OR: [
            { username: { contains: filters.search, mode: 'insensitive' } },
            { fullName: { contains: filters.search, mode: 'insensitive' } },
          ],
        },
      },
    ];
  }

  return where;
};

export const create = (data: Prisma.AuditLogCreateInput) => prisma.auditLog.create({ data });

export const findMany = async (pagination: Pagination, filters: AuditLogFilters) => {
  const where = buildWhere(filters);
  const orderBy = pagination.orderBy
    ? { [pagination.orderBy]: pagination.orderDirection ?? 'desc' }
    : { createdAt: 'desc' };

  const [items, total] = await prisma.$transaction([
    prisma.auditLog.findMany({
      where,
      skip: pagination.skip,
      take: pagination.take,
      orderBy,
      include: {
        actor: {
          select: {
            id: true,
            username: true,
            fullName: true,
          },
        },
      },
    }),
    prisma.auditLog.count({ where }),
  ]);

  return { items, total };
};

export const groupByAction = async (filters: AuditLogFilters, take = 5) => {
  const where = buildWhere(filters);
  return prisma.auditLog.groupBy({
    by: ['action'],
    _count: { _all: true },
    where,
    orderBy: {
      _count: {
        _all: 'desc',
      },
    },
    take,
  });
};

export const groupByActor = async (filters: AuditLogFilters, take = 5) => {
  const baseWhere = buildWhere(filters);
  const where: Prisma.AuditLogWhereInput = {
    ...baseWhere,
    actorId: {
      not: null,
      ...(filters.actorId ? { equals: filters.actorId } : {}),
    },
  };
  return prisma.auditLog.groupBy({
    by: ['actorId'],
    _count: { _all: true },
    where,
    orderBy: {
      _count: {
        _all: 'desc',
      },
    },
    take,
  });
};
