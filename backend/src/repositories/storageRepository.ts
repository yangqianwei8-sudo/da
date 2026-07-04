import type { Prisma } from '@prisma/client';
import { prisma } from '../lib/prisma.js';
import { storageBoxInclude } from '../utils/storageLocation.js';

export const findRooms = () =>
  prisma.archiveRoom.findMany({
    orderBy: { code: 'asc' },
    include: {
      cabinets: {
        orderBy: { code: 'asc' },
        include: {
          layers: {
            orderBy: { levelNo: 'asc' },
            include: {
              boxes: {
                orderBy: { code: 'asc' },
                include: {
                  _count: { select: { archives: true } },
                  archives: { select: { pageCount: true } },
                },
              },
            },
          },
        },
      },
    },
  });

export const findRoomById = (id: string) =>
  prisma.archiveRoom.findUnique({
    where: { id },
    include: {
      cabinets: {
        orderBy: { code: 'asc' },
        include: {
          layers: {
            orderBy: { levelNo: 'asc' },
            include: {
              boxes: {
                orderBy: { code: 'asc' },
                include: {
                  _count: { select: { archives: true } },
                  archives: { select: { pageCount: true } },
                },
              },
            },
          },
        },
      },
    },
  });

export const createRoom = (data: Prisma.ArchiveRoomCreateInput) => prisma.archiveRoom.create({ data });

export const updateRoom = (id: string, data: Prisma.ArchiveRoomUpdateInput) =>
  prisma.archiveRoom.update({ where: { id }, data });

export const deleteRoom = (id: string) => prisma.archiveRoom.delete({ where: { id } });

export const findCabinetById = (id: string) =>
  prisma.storageCabinet.findUnique({
    where: { id },
    include: { room: true },
  });

export const createCabinet = (data: Prisma.StorageCabinetCreateInput) =>
  prisma.storageCabinet.create({ data });

export const updateCabinet = (id: string, data: Prisma.StorageCabinetUpdateInput) =>
  prisma.storageCabinet.update({ where: { id }, data });

export const deleteCabinet = (id: string) => prisma.storageCabinet.delete({ where: { id } });

export const findLayerById = (id: string) =>
  prisma.storageLayer.findUnique({
    where: { id },
    include: {
      boxes: {
        include: {
          _count: { select: { archives: true } },
        },
      },
      cabinet: {
        include: { room: true },
      },
    },
  });

export const createLayer = (data: Prisma.StorageLayerCreateInput) => prisma.storageLayer.create({ data });

export const updateLayer = (id: string, data: Prisma.StorageLayerUpdateInput) =>
  prisma.storageLayer.update({ where: { id }, data });

export const deleteLayer = (id: string) => prisma.storageLayer.delete({ where: { id } });

export const findBoxById = (id: string) =>
  prisma.storageBox.findUnique({
    where: { id },
    include: {
      ...storageBoxInclude,
      _count: { select: { archives: true } },
    },
  });

export const createBox = (data: Prisma.StorageBoxCreateInput) => prisma.storageBox.create({ data });

export const updateBox = (id: string, data: Prisma.StorageBoxUpdateInput) =>
  prisma.storageBox.update({ where: { id }, data });

export const deleteBox = (id: string) => prisma.storageBox.delete({ where: { id } });

export const countArchivesInCabinet = (cabinetId: string) =>
  prisma.archive.count({
    where: {
      storageBox: {
        layer: { cabinetId },
      },
    },
  });

export const countArchivesInLayer = (layerId: string) =>
  prisma.archive.count({
    where: {
      storageBox: { layerId },
    },
  });

export const sumPagesInBox = async (boxId: string, excludeArchiveIds?: string | string[]) => {
  const excludedIds = excludeArchiveIds
    ? Array.isArray(excludeArchiveIds)
      ? excludeArchiveIds
      : [excludeArchiveIds]
    : [];

  const result = await prisma.archive.aggregate({
    where: {
      storageBoxId: boxId,
      ...(excludedIds.length > 0 ? { id: { notIn: excludedIds } } : {}),
    },
    _sum: { pageCount: true },
  });
  return result._sum.pageCount ?? 0;
};

export const findArchiveInBox = (archiveId: string, boxId: string) =>
  prisma.archive.findFirst({
    where: { id: archiveId, storageBoxId: boxId },
    select: { id: true },
  });

export const findBoxArchives = (boxId: string, pagination: { skip: number; take: number }) =>
  prisma.$transaction([
    prisma.archive.findMany({
      where: { storageBoxId: boxId },
      skip: pagination.skip,
      take: pagination.take,
      orderBy: { createdAt: 'desc' },
      include: {
        category: true,
        project: true,
      },
    }),
    prisma.archive.count({ where: { storageBoxId: boxId } }),
  ]);

export const findActiveCascaderOptions = () =>
  prisma.archiveRoom.findMany({
    where: { status: 'ACTIVE' },
    orderBy: { code: 'asc' },
    include: {
      cabinets: {
        where: { status: 'ACTIVE' },
        orderBy: { code: 'asc' },
        include: {
          layers: {
            orderBy: { levelNo: 'asc' },
            include: {
              boxes: {
                where: { status: 'ACTIVE' },
                orderBy: { code: 'asc' },
                include: {
                  _count: { select: { archives: true } },
                  archives: { select: { pageCount: true } },
                },
              },
            },
          },
        },
      },
    },
  });

export const findLayersForAutoMatch = (layerId?: string) =>
  prisma.storageLayer.findMany({
    where: layerId ? { id: layerId } : undefined,
    include: {
      boxes: {
        where: { status: 'ACTIVE' },
        include: {
          _count: { select: { archives: true } },
          layer: {
            include: {
              cabinet: {
                include: { room: true },
              },
            },
          },
        },
      },
      cabinet: {
        include: { room: true },
      },
    },
    orderBy: [{ cabinet: { code: 'asc' } }, { levelNo: 'asc' }],
  });

export const findMatchableBoxes = (dimensions: { widthX: number; heightZ: number; spanY: number }) =>
  prisma.storageBox.findMany({
    where: {
      status: 'ACTIVE',
      widthX: dimensions.widthX,
      heightZ: dimensions.heightZ,
      spanY: dimensions.spanY,
    },
    include: {
      _count: { select: { archives: true } },
      layer: {
        include: {
          cabinet: {
            include: { room: true },
          },
        },
      },
    },
  });
