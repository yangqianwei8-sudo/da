import * as storageRepository from '../repositories/storageRepository.js';
import type {
  ArchiveRoomInput,
  StorageAutoMatchInput,
  StorageBoxInput,
  StorageCabinetInput,
  StorageLayerInput,
} from '../schemas/storageSchema.js';
import { HttpError } from '../utils/httpError.js';
import { buildStorageLocationPath } from '../utils/storageLocation.js';
import {
  assertBoxFitsOnLayer,
  boxHasPageCapacity,
  rankBoxesForArchive,
  summarizeLayerCapacity,
} from '../utils/storageCapacity.js';

const mapLayerCapacity = (
  layer: {
    widthX: number;
    heightZ: number;
    spanY: number;
    boxes: Array<{ widthX: number; heightZ: number; spanY: number }>;
  },
  referenceBox?: { widthX: number; heightZ: number; spanY: number },
) =>
  summarizeLayerCapacity(
    { widthX: layer.widthX, heightZ: layer.heightZ, spanY: layer.spanY },
    layer.boxes.map((box) => ({
      widthX: box.widthX,
      heightZ: box.heightZ,
      spanY: box.spanY,
    })),
    referenceBox,
  );

const mapRoomTree = (rooms: Awaited<ReturnType<typeof storageRepository.findRooms>>) =>
  rooms.map((room) => ({
    id: room.id,
    code: room.code,
    name: room.name,
    location: room.location,
    manager: room.manager,
    description: room.description,
    status: room.status,
    archiveCount: room.cabinets.reduce(
      (roomTotal, cabinet) =>
        roomTotal +
        cabinet.layers.reduce(
          (cabinetTotal, layer) =>
            cabinetTotal + layer.boxes.reduce((layerTotal, box) => layerTotal + box._count.archives, 0),
          0,
        ),
      0,
    ),
    cabinets: room.cabinets.map((cabinet) => ({
      id: cabinet.id,
      roomId: cabinet.roomId,
      code: cabinet.code,
      name: cabinet.name,
      description: cabinet.description,
      status: cabinet.status,
      archiveCount: cabinet.layers.reduce(
        (total, layer) => total + layer.boxes.reduce((layerTotal, box) => layerTotal + box._count.archives, 0),
        0,
      ),
      layers: cabinet.layers.map((layer) => {
        const capacity = mapLayerCapacity(layer);
        return {
          id: layer.id,
          cabinetId: layer.cabinetId,
          levelNo: layer.levelNo,
          name: layer.name,
          description: layer.description,
          widthX: layer.widthX,
          heightZ: layer.heightZ,
          spanY: layer.spanY,
          capacity,
          archiveCount: layer.boxes.reduce((total, box) => total + box._count.archives, 0),
          boxes: layer.boxes.map((box) => ({
            id: box.id,
            layerId: box.layerId,
            code: box.code,
            name: box.name,
            widthX: box.widthX,
            heightZ: box.heightZ,
            spanY: box.spanY,
            capacity: box.capacity,
            description: box.description,
            status: box.status,
            archiveCount: box._count.archives,
            remainingPageCapacity:
              box.capacity == null
                ? null
                : Math.max(
                    box.capacity -
                      box.archives.reduce((sum, archive) => sum + archive.pageCount, 0),
                    0,
                  ),
            locationPath: buildStorageLocationPath({
              code: box.code,
              name: box.name,
              layer: {
                levelNo: layer.levelNo,
                cabinet: {
                  code: cabinet.code,
                  name: cabinet.name,
                  room: {
                    code: room.code,
                    name: room.name,
                  },
                },
              },
            }),
          })),
        };
      }),
    })),
  }));

export const getStorageTree = async () => {
  const rooms = await storageRepository.findRooms();
  return { items: mapRoomTree(rooms) };
};

export const getCascaderOptions = async () => {
  const rooms = await storageRepository.findActiveCascaderOptions();
  return rooms.map((room) => ({
    value: room.id,
    label: `${room.code}｜${room.name}`,
    children: room.cabinets.map((cabinet) => ({
      value: cabinet.id,
      label: `${cabinet.code}｜${cabinet.name}`,
      children: cabinet.layers.map((layer) => {
        const capacity =
          layer.boxes.length > 0
            ? mapLayerCapacity(layer, {
                widthX: layer.boxes[0].widthX,
                heightZ: layer.boxes[0].heightZ,
                spanY: layer.boxes[0].spanY,
              })
            : null;
        return {
          value: layer.id,
          label: capacity
            ? `${layer.name ? `第${layer.levelNo}层(${layer.name})` : `第${layer.levelNo}层`} [X${layer.widthX}×Y${layer.spanY}×Z${layer.heightZ}mm 余${capacity.remainingBoxSlots}位]`
            : `第${layer.levelNo}层 [X${layer.widthX}×Y${layer.spanY}×Z${layer.heightZ}mm]`,
          children: layer.boxes.map((box) => {
            const usedPages = box.archives.reduce((sum, archive) => sum + archive.pageCount, 0);
            const full = !boxHasPageCapacity(usedPages, box.capacity);
            return {
              value: box.id,
              label: `${box.code}盒(X${box.widthX}×Y${box.spanY}×Z${box.heightZ}mm) [${usedPages}${box.capacity ? `/${box.capacity}` : ''}页]`,
              disabled: full,
            };
          }),
        };
      }),
    })),
  }));
};

export const autoMatchStorage = async (payload: StorageAutoMatchInput) => {
  const targetBox = {
    widthX: payload.widthX,
    heightZ: payload.heightZ,
    spanY: payload.spanY,
  };

  const incomingPages = payload.pageCount ?? 1;

  const [layers, existingBoxes] = await Promise.all([
    storageRepository.findLayersForAutoMatch(payload.layerId),
    storageRepository.findMatchableBoxes(targetBox),
  ]);

  const matchableBoxes = await Promise.all(
    existingBoxes.map(async (box) => {
      const usedPages = await storageRepository.sumPagesInBox(box.id);
      return {
        id: box.id,
        code: box.code,
        name: box.name,
        widthX: box.widthX,
        heightZ: box.heightZ,
        spanY: box.spanY,
        capacity: box.capacity,
        usedPages,
        archiveCount: box._count.archives,
        locationPath: buildStorageLocationPath(box),
      };
    }),
  );

  const rankedBoxes = rankBoxesForArchive(matchableBoxes, incomingPages);

  const availableLayers = layers
    .map((layer) => {
      const capacity = mapLayerCapacity(layer, targetBox);
      const locationPath = `${layer.cabinet.room.name}(${layer.cabinet.room.code}) / ${layer.cabinet.name}(${layer.cabinet.code}) / 第${layer.levelNo}层`;
      return {
        layerId: layer.id,
        levelNo: layer.levelNo,
        layerName: layer.name,
        locationPath,
        dimensions: {
          widthX: layer.widthX,
          heightZ: layer.heightZ,
          spanY: layer.spanY,
        },
        capacity,
        canPlaceNewBox: capacity.remainingBoxSlots > 0,
      };
    })
    .filter((layer) => layer.canPlaceNewBox);

  return {
    targetBox,
    recommendedBox: rankedBoxes[0] ?? null,
    existingBoxes: rankedBoxes,
    availableLayers,
  };
};

export const createRoom = async (payload: ArchiveRoomInput) => {
  const room = await storageRepository.createRoom({
    code: payload.code.toUpperCase(),
    name: payload.name,
    location: payload.location,
    manager: payload.manager,
    description: payload.description,
    status: payload.status ?? 'ACTIVE',
  });
  return room;
};

export const updateRoom = async (id: string, payload: Partial<ArchiveRoomInput>) => {
  const room = await storageRepository.findRoomById(id);
  if (!room) {
    throw new HttpError(404, '档案室不存在');
  }
  return storageRepository.updateRoom(id, {
    ...payload,
    code: payload.code ? payload.code.toUpperCase() : undefined,
  });
};

export const deleteRoom = async (id: string) => {
  const room = await storageRepository.findRoomById(id);
  if (!room) {
    throw new HttpError(404, '档案室不存在');
  }
  const archiveCount = room.cabinets.reduce(
    (total, cabinet) =>
      total +
      cabinet.layers.reduce(
        (layerTotal, layer) =>
          layerTotal + layer.boxes.reduce((boxTotal, box) => boxTotal + box._count.archives, 0),
        0,
      ),
    0,
  );
  if (archiveCount > 0) {
    throw new HttpError(400, '档案室下仍有档案，无法删除');
  }
  await storageRepository.deleteRoom(id);
  return room;
};

export const createCabinet = async (roomId: string, payload: StorageCabinetInput) => {
  const room = await storageRepository.findRoomById(roomId);
  if (!room) {
    throw new HttpError(404, '档案室不存在');
  }
  return storageRepository.createCabinet({
    code: payload.code.toUpperCase(),
    name: payload.name,
    description: payload.description,
    status: payload.status ?? 'ACTIVE',
    room: { connect: { id: roomId } },
  });
};

export const updateCabinet = async (id: string, payload: Partial<StorageCabinetInput>) => {
  const cabinet = await storageRepository.findCabinetById(id);
  if (!cabinet) {
    throw new HttpError(404, '柜架不存在');
  }
  return storageRepository.updateCabinet(id, {
    ...payload,
    code: payload.code ? payload.code.toUpperCase() : undefined,
  });
};

export const deleteCabinet = async (id: string) => {
  const cabinet = await storageRepository.findCabinetById(id);
  if (!cabinet) {
    throw new HttpError(404, '柜架不存在');
  }
  const archiveCount = await storageRepository.countArchivesInCabinet(id);
  if (archiveCount > 0) {
    throw new HttpError(400, '柜架下仍有档案，无法删除');
  }
  await storageRepository.deleteCabinet(id);
  return cabinet;
};

const validateLayerDimensions = (
  layer: { widthX: number; heightZ: number; spanY: number; boxes: Array<{ widthX: number; heightZ: number; spanY: number }> },
  next?: Partial<{ widthX: number; heightZ: number; spanY: number }>,
) => {
  const merged = {
    widthX: next?.widthX ?? layer.widthX,
    heightZ: next?.heightZ ?? layer.heightZ,
    spanY: next?.spanY ?? layer.spanY,
  };

  for (const box of layer.boxes) {
    if (box.widthX > merged.widthX || box.heightZ > merged.heightZ || box.spanY > merged.spanY) {
      throw new HttpError(400, '层位尺寸不能小于已有文件盒尺寸');
    }
  }
};

export const createLayer = async (cabinetId: string, payload: StorageLayerInput) => {
  const cabinet = await storageRepository.findCabinetById(cabinetId);
  if (!cabinet) {
    throw new HttpError(404, '柜架不存在');
  }
  return storageRepository.createLayer({
    levelNo: payload.levelNo,
    name: payload.name,
    description: payload.description,
    widthX: payload.widthX,
    heightZ: payload.heightZ,
    spanY: payload.spanY,
    cabinet: { connect: { id: cabinetId } },
  });
};

export const updateLayer = async (id: string, payload: Partial<StorageLayerInput>) => {
  const layer = await storageRepository.findLayerById(id);
  if (!layer) {
    throw new HttpError(404, '层位不存在');
  }
  validateLayerDimensions(layer, payload);
  return storageRepository.updateLayer(id, payload);
};

export const deleteLayer = async (id: string) => {
  const layer = await storageRepository.findLayerById(id);
  if (!layer) {
    throw new HttpError(404, '层位不存在');
  }
  const archiveCount = await storageRepository.countArchivesInLayer(id);
  if (archiveCount > 0) {
    throw new HttpError(400, '层位下仍有档案，无法删除');
  }
  await storageRepository.deleteLayer(id);
  return layer;
};

export const createBox = async (layerId: string, payload: StorageBoxInput) => {
  const layer = await storageRepository.findLayerById(layerId);
  if (!layer) {
    throw new HttpError(404, '层位不存在');
  }

  try {
    assertBoxFitsOnLayer(
      { widthX: layer.widthX, heightZ: layer.heightZ, spanY: layer.spanY },
      { widthX: payload.widthX, heightZ: payload.heightZ, spanY: payload.spanY },
      layer.boxes.map((box) => ({
        widthX: box.widthX,
        heightZ: box.heightZ,
        spanY: box.spanY,
      })),
    );
  } catch (error) {
    throw new HttpError(400, error instanceof Error ? error.message : '文件盒无法放入该层位');
  }

  return storageRepository.createBox({
    code: payload.code.toUpperCase(),
    name: payload.name,
    widthX: payload.widthX,
    heightZ: payload.heightZ,
    spanY: payload.spanY,
    capacity: payload.capacity,
    description: payload.description,
    status: payload.status ?? 'ACTIVE',
    layer: { connect: { id: layerId } },
  });
};

export const updateBox = async (id: string, payload: Partial<StorageBoxInput>) => {
  const box = await storageRepository.findBoxById(id);
  if (!box) {
    throw new HttpError(404, '文件盒不存在');
  }

  const layer = await storageRepository.findLayerById(box.layerId);
  if (!layer) {
    throw new HttpError(404, '层位不存在');
  }

  const nextBox = {
    widthX: payload.widthX ?? box.widthX,
    heightZ: payload.heightZ ?? box.heightZ,
    spanY: payload.spanY ?? box.spanY,
  };

  const otherBoxes = layer.boxes.filter((item) => item.id !== id).map((item) => ({
    widthX: item.widthX,
    heightZ: item.heightZ,
    spanY: item.spanY,
  }));

  try {
    assertBoxFitsOnLayer(
      { widthX: layer.widthX, heightZ: layer.heightZ, spanY: layer.spanY },
      nextBox,
      otherBoxes,
    );
  } catch (error) {
    throw new HttpError(400, error instanceof Error ? error.message : '文件盒尺寸超出层位容量');
  }

  return storageRepository.updateBox(id, {
    ...payload,
    code: payload.code ? payload.code.toUpperCase() : undefined,
  });
};

export const deleteBox = async (id: string) => {
  const box = await storageRepository.findBoxById(id);
  if (!box) {
    throw new HttpError(404, '文件盒不存在');
  }
  const [_, archiveCount] = await storageRepository.findBoxArchives(id, { skip: 0, take: 1 });
  if (archiveCount > 0) {
    throw new HttpError(400, '文件盒内仍有档案，无法删除');
  }
  await storageRepository.deleteBox(id);
  return box;
};

export const listBoxArchives = async (boxId: string, pagination: { skip: number; take: number }) => {
  const box = await storageRepository.findBoxById(boxId);
  if (!box) {
    throw new HttpError(404, '文件盒不存在');
  }
  const [items, total] = await storageRepository.findBoxArchives(boxId, pagination);
  return {
    box: {
      id: box.id,
      code: box.code,
      name: box.name,
      widthX: box.widthX,
      heightZ: box.heightZ,
      spanY: box.spanY,
      locationPath: buildStorageLocationPath(box),
    },
    items,
    total,
    page: pagination.skip / pagination.take + 1,
    pageSize: pagination.take,
  };
};

export const resolveStorageBox = async (
  storageBoxId?: string | null,
  excludeArchiveIds?: string | string[],
  incomingPageCount = 1,
) => {
  if (!storageBoxId) {
    return null;
  }
  const box = await storageRepository.findBoxById(storageBoxId);
  if (!box) {
    throw new HttpError(400, '存放位置不存在');
  }
  if (box.status !== 'ACTIVE') {
    throw new HttpError(400, '所选文件盒已停用');
  }

  const usedPages = await storageRepository.sumPagesInBox(storageBoxId, excludeArchiveIds);
  if (!boxHasPageCapacity(usedPages, box.capacity, incomingPageCount)) {
    throw new HttpError(400, '所选文件盒剩余页数容量不足，请重新自动匹配或更换文件盒');
  }
  return {
    box,
    storageLocation: buildStorageLocationPath(box),
  };
};

export const getLayerCapacity = async (layerId: string, box?: StorageAutoMatchInput) => {
  const layer = await storageRepository.findLayerById(layerId);
  if (!layer) {
    throw new HttpError(404, '层位不存在');
  }
  const referenceBox = box
    ? { widthX: box.widthX, heightZ: box.heightZ, spanY: box.spanY }
    : undefined;
  return {
    layerId: layer.id,
    levelNo: layer.levelNo,
    dimensions: {
      widthX: layer.widthX,
      heightZ: layer.heightZ,
      spanY: layer.spanY,
    },
    capacity: mapLayerCapacity(layer, referenceBox),
  };
};
