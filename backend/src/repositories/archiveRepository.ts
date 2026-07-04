import type { Prisma, Archive } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import type { ArchiveFilters } from '../schemas/archiveSchema.js';

export type ArchiveListParams = {
  pagination: {
    skip: number;
    take: number;
    orderBy?: string;
    orderDirection?: 'asc' | 'desc';
  };
  filters: ArchiveFilters;
};

const buildWhereClause = (filters: ArchiveFilters): Prisma.ArchiveWhereInput => {
  const where: Prisma.ArchiveWhereInput = {};

  if (filters.projectId) {
    where.projectId = filters.projectId;
  }
  if (filters.categoryId) {
    where.categoryId = filters.categoryId;
  }
  if (filters.primaryCategory) {
    where.primaryCategory = filters.primaryCategory;
  }
  if (filters.companyCode) {
    where.companyCode = filters.companyCode.toUpperCase();
  }
  if (filters.projectCode) {
    where.projectCode = filters.projectCode;
  }
  if (filters.securityLevel) {
    where.securityLevel = filters.securityLevel;
  }
  if (filters.retentionPeriod) {
    where.retentionPeriod = filters.retentionPeriod;
  }
  if (filters.fromDate || filters.toDate) {
    where.createdDate = {};
    if (filters.fromDate) {
      where.createdDate.gte = filters.fromDate;
    }
    if (filters.toDate) {
      where.createdDate.lte = filters.toDate;
    }
  }
  if (filters.archiveFromDate || filters.archiveToDate) {
    where.archiveDate = {};
    if (filters.archiveFromDate) {
      where.archiveDate.gte = filters.archiveFromDate;
    }
    if (filters.archiveToDate) {
      where.archiveDate.lte = filters.archiveToDate;
    }
  }
  if (filters.search) {
    where.OR = [
      { title: { contains: filters.search, mode: 'insensitive' } },
      { keywords: { contains: filters.search, mode: 'insensitive' } },
      { summary: { contains: filters.search, mode: 'insensitive' } },
      { archiveNo: { contains: filters.search, mode: 'insensitive' } },
    ];
  }
  if (filters.keyword) {
    where.keywords = { contains: filters.keyword, mode: 'insensitive' };
  }
  if (filters.shelvingStatus === 'UNSHELVED') {
    where.storageBoxId = null;
  } else if (filters.shelvingStatus === 'SHELVED') {
    where.storageBoxId = { not: null };
  }

  if (filters.storageBoxId) {
    where.storageBoxId = filters.storageBoxId;
  } else if (filters.storageLayerId) {
    where.storageBox = { layerId: filters.storageLayerId };
  } else if (filters.storageCabinetId) {
    where.storageBox = { layer: { cabinetId: filters.storageCabinetId } };
  } else if (filters.storageRoomId) {
    where.storageBox = { layer: { cabinet: { roomId: filters.storageRoomId } } };
  }

  return where;
};

export const findMany = async ({ pagination, filters }: ArchiveListParams) => {
  const where = buildWhereClause(filters);

  const [items, total] = await prisma.$transaction([
    prisma.archive.findMany({
      where,
      skip: pagination.skip,
      take: pagination.take,
      orderBy: pagination.orderBy
        ? { [pagination.orderBy]: pagination.orderDirection ?? 'asc' }
        : { createdAt: 'desc' },
      include: {
        category: true,
        project: true,
        orgUnit: true,
        storageBox: {
          include: {
            layer: {
              include: {
                cabinet: {
                  include: { room: true },
                },
              },
            },
          },
        },
      },
    }),
    prisma.archive.count({ where }),
  ]);

  return { items, total };
};

export const findById = (id: string) =>
  prisma.archive.findUnique({
    where: { id },
    include: {
      category: true,
      project: true,
      orgUnit: true,
      storageBox: {
        include: {
          layer: {
            include: {
              cabinet: {
                include: { room: true },
              },
            },
          },
        },
      },
      versions: {
        orderBy: { createdAt: 'desc' },
      },
      borrowRecords: {
        orderBy: { createdAt: 'desc' },
      },
    },
  });

export const create = (data: Prisma.ArchiveCreateInput) => prisma.archive.create({ data });

export const update = (id: string, data: Prisma.ArchiveUpdateInput) =>
  prisma.archive.update({
    where: { id },
    data,
  });

export const remove = (id: string) =>
  prisma.archive.delete({
    where: { id },
  });

export const countVersions = (archiveId: string) =>
  prisma.archiveVersion.count({
    where: { archiveId },
  });

export const createVersion = (
  archiveId: string,
  data: Omit<Prisma.ArchiveVersionCreateInput, 'archive'>,
) =>
  prisma.archiveVersion.create({
    data: {
      ...data,
      archive: { connect: { id: archiveId } },
    },
  });

export const listVersions = (archiveId: string) =>
  prisma.archiveVersion.findMany({
    where: { archiveId },
    orderBy: { createdAt: 'desc' },
  });

export const findLastSequence = (companyCode: string, projectCode: string, categoryCode: string) =>
  prisma.archive.findFirst({
    where: {
      companyCode,
      projectCode,
      categoryCode,
    },
    orderBy: {
      sequenceNumber: 'desc',
    },
    select: {
      sequenceNumber: true,
    },
  });

