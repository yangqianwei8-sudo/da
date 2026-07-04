import type { Request, Response } from 'express';
import {
  archiveRoomSchema,
  storageAutoMatchSchema,
  storageBoxSchema,
  storageCabinetSchema,
  storageLayerSchema,
} from '../schemas/storageSchema.js';
import { parsePaginationQuery } from '../schemas/paginationSchema.js';
import * as storageService from '../services/storageService.js';
import * as auditLogService from '../services/auditLogService.js';

export const getStorageTree = async (_req: Request, res: Response) => {
  const result = await storageService.getStorageTree();
  res.json(result);
};

export const getCascaderOptions = async (_req: Request, res: Response) => {
  const options = await storageService.getCascaderOptions();
  res.json({ options });
};

export const autoMatchStorage = async (req: Request, res: Response) => {
  const payload = storageAutoMatchSchema.parse(req.query);
  const result = await storageService.autoMatchStorage(payload);
  res.json(result);
};

export const getLayerCapacity = async (req: Request, res: Response) => {
  const box =
    req.query.widthX && req.query.spanY && req.query.heightZ
      ? storageAutoMatchSchema.pick({ widthX: true, spanY: true, heightZ: true }).parse(req.query)
      : undefined;
  const result = await storageService.getLayerCapacity(req.params.id, box);
  res.json(result);
};

export const createRoom = async (req: Request, res: Response) => {
  const payload = archiveRoomSchema.parse(req.body);
  const room = await storageService.createRoom(payload);
  await auditLogService.record({
    action: 'STORAGE_ROOM_CREATE',
    targetType: 'ARCHIVE_ROOM',
    targetId: room.id,
    actorId: req.user?.id,
    metadata: { code: room.code, name: room.name },
    request: req,
  });
  res.status(201).json(room);
};

export const updateRoom = async (req: Request, res: Response) => {
  const payload = archiveRoomSchema.partial().parse(req.body);
  const room = await storageService.updateRoom(req.params.id, payload);
  await auditLogService.record({
    action: 'STORAGE_ROOM_UPDATE',
    targetType: 'ARCHIVE_ROOM',
    targetId: room.id,
    actorId: req.user?.id,
    metadata: { code: room.code, name: room.name, changes: payload },
    request: req,
  });
  res.json(room);
};

export const deleteRoom = async (req: Request, res: Response) => {
  const room = await storageService.deleteRoom(req.params.id);
  await auditLogService.record({
    action: 'STORAGE_ROOM_DELETE',
    targetType: 'ARCHIVE_ROOM',
    targetId: room.id,
    actorId: req.user?.id,
    metadata: { code: room.code, name: room.name },
    request: req,
  });
  res.status(204).send();
};

export const createCabinet = async (req: Request, res: Response) => {
  const payload = storageCabinetSchema.parse(req.body);
  const cabinet = await storageService.createCabinet(req.params.roomId, payload);
  await auditLogService.record({
    action: 'STORAGE_CABINET_CREATE',
    targetType: 'STORAGE_CABINET',
    targetId: cabinet.id,
    actorId: req.user?.id,
    metadata: { code: cabinet.code, name: cabinet.name, roomId: req.params.roomId },
    request: req,
  });
  res.status(201).json(cabinet);
};

export const updateCabinet = async (req: Request, res: Response) => {
  const payload = storageCabinetSchema.partial().parse(req.body);
  const cabinet = await storageService.updateCabinet(req.params.id, payload);
  await auditLogService.record({
    action: 'STORAGE_CABINET_UPDATE',
    targetType: 'STORAGE_CABINET',
    targetId: cabinet.id,
    actorId: req.user?.id,
    metadata: { code: cabinet.code, name: cabinet.name, changes: payload },
    request: req,
  });
  res.json(cabinet);
};

export const deleteCabinet = async (req: Request, res: Response) => {
  const cabinet = await storageService.deleteCabinet(req.params.id);
  await auditLogService.record({
    action: 'STORAGE_CABINET_DELETE',
    targetType: 'STORAGE_CABINET',
    targetId: cabinet.id,
    actorId: req.user?.id,
    metadata: { code: cabinet.code, name: cabinet.name },
    request: req,
  });
  res.status(204).send();
};

export const createLayer = async (req: Request, res: Response) => {
  const payload = storageLayerSchema.parse(req.body);
  const layer = await storageService.createLayer(req.params.cabinetId, payload);
  await auditLogService.record({
    action: 'STORAGE_LAYER_CREATE',
    targetType: 'STORAGE_LAYER',
    targetId: layer.id,
    actorId: req.user?.id,
    metadata: { levelNo: layer.levelNo, cabinetId: req.params.cabinetId },
    request: req,
  });
  res.status(201).json(layer);
};

export const updateLayer = async (req: Request, res: Response) => {
  const payload = storageLayerSchema.partial().parse(req.body);
  const layer = await storageService.updateLayer(req.params.id, payload);
  await auditLogService.record({
    action: 'STORAGE_LAYER_UPDATE',
    targetType: 'STORAGE_LAYER',
    targetId: layer.id,
    actorId: req.user?.id,
    metadata: { levelNo: layer.levelNo, changes: payload },
    request: req,
  });
  res.json(layer);
};

export const deleteLayer = async (req: Request, res: Response) => {
  const layer = await storageService.deleteLayer(req.params.id);
  await auditLogService.record({
    action: 'STORAGE_LAYER_DELETE',
    targetType: 'STORAGE_LAYER',
    targetId: layer.id,
    actorId: req.user?.id,
    metadata: { levelNo: layer.levelNo },
    request: req,
  });
  res.status(204).send();
};

export const createBox = async (req: Request, res: Response) => {
  const payload = storageBoxSchema.parse(req.body);
  const box = await storageService.createBox(req.params.layerId, payload);
  await auditLogService.record({
    action: 'STORAGE_BOX_CREATE',
    targetType: 'STORAGE_BOX',
    targetId: box.id,
    actorId: req.user?.id,
    metadata: { code: box.code, name: box.name, layerId: req.params.layerId },
    request: req,
  });
  res.status(201).json(box);
};

export const updateBox = async (req: Request, res: Response) => {
  const payload = storageBoxSchema.partial().parse(req.body);
  const box = await storageService.updateBox(req.params.id, payload);
  await auditLogService.record({
    action: 'STORAGE_BOX_UPDATE',
    targetType: 'STORAGE_BOX',
    targetId: box.id,
    actorId: req.user?.id,
    metadata: { code: box.code, name: box.name, changes: payload },
    request: req,
  });
  res.json(box);
};

export const deleteBox = async (req: Request, res: Response) => {
  const box = await storageService.deleteBox(req.params.id);
  await auditLogService.record({
    action: 'STORAGE_BOX_DELETE',
    targetType: 'STORAGE_BOX',
    targetId: box.id,
    actorId: req.user?.id,
    metadata: { code: box.code, name: box.name },
    request: req,
  });
  res.status(204).send();
};

export const listBoxArchives = async (req: Request, res: Response) => {
  const pagination = parsePaginationQuery(req.query);
  const result = await storageService.listBoxArchives(req.params.id, pagination);
  res.json(result);
};
