import type { Request, Response } from 'express';
import {
  archiveCreateSchema,
  archiveQuerySchema,
  archiveShelvingSchema,
  archiveUpdateSchema,
} from '../schemas/archiveSchema.js';
import * as archiveService from '../services/archiveService.js';
import * as auditLogService from '../services/auditLogService.js';
import { parsePaginationQuery } from '../schemas/paginationSchema.js';
import { HttpError } from '../utils/httpError.js';

export const listArchives = async (req: Request, res: Response) => {
  const pagination = parsePaginationQuery(req.query);
  const filters = archiveQuerySchema.parse(req.query);
  const result = await archiveService.listArchives({ pagination, filters });
  res.json(result);
};

export const shelveArchives = async (req: Request, res: Response) => {
  const payload = archiveShelvingSchema.parse(req.body);
  const result = await archiveService.shelveArchives(payload.archiveIds, payload.storageBoxId);
  await auditLogService.record({
    action: 'ARCHIVE_SHELVE',
    targetType: 'ARCHIVE',
    targetId: payload.archiveIds.join(','),
    actorId: req.user?.id,
    metadata: {
      archiveIds: payload.archiveIds,
      storageBoxId: payload.storageBoxId,
      storageLocation: result.storageLocation,
      count: result.count,
    },
    request: req,
  });
  res.json(result);
};

export const unshelveArchive = async (req: Request, res: Response) => {
  const archive = await archiveService.unshelveArchive(req.params.id);
  if (archive) {
    await auditLogService.record({
      action: 'ARCHIVE_UNSHELVE',
      targetType: 'ARCHIVE',
      targetId: archive.id,
      actorId: req.user?.id,
      metadata: {
        archiveNo: archive.archiveNo,
        title: archive.title,
      },
      request: req,
    });
  }
  res.json(archive);
};

export const getArchiveById = async (req: Request, res: Response) => {
  const archive = await archiveService.getArchiveById(req.params.id);
  res.json(archive);
};

export const createArchive = async (req: Request, res: Response) => {
  const payload = archiveCreateSchema.parse(req.body);
  const archive = await archiveService.createArchive(payload);
  if (archive) {
    await auditLogService.record({
      action: 'ARCHIVE_CREATE',
      targetType: 'ARCHIVE',
      targetId: archive.id,
      actorId: req.user?.id,
      metadata: {
        archiveNo: archive.archiveNo,
        title: archive.title,
      },
      request: req,
    });
  }
  res.status(201).json(archive);
};

export const updateArchive = async (req: Request, res: Response) => {
  const payload = archiveUpdateSchema.parse(req.body);
  const archive = await archiveService.updateArchive(req.params.id, payload);
  if (archive) {
    await auditLogService.record({
      action: 'ARCHIVE_UPDATE',
      targetType: 'ARCHIVE',
      targetId: archive.id,
      actorId: req.user?.id,
      metadata: {
        archiveNo: archive.archiveNo,
        title: archive.title,
        changes: payload,
      },
      request: req,
    });
  }
  res.json(archive);
};

export const deleteArchive = async (req: Request, res: Response) => {
  const archive = await archiveService.deleteArchive(req.params.id);
  await auditLogService.record({
    action: 'ARCHIVE_DELETE',
    targetType: 'ARCHIVE',
    targetId: archive?.id ?? req.params.id,
    actorId: req.user?.id,
    metadata: archive
      ? {
          archiveNo: archive.archiveNo,
          title: archive.title,
        }
      : undefined,
    request: req,
  });
  res.status(204).send();
};

export const listArchiveVersions = async (req: Request, res: Response) => {
  const versions = await archiveService.listArchiveVersions(req.params.id);
  res.json(versions);
};

export const uploadArchiveVersion = async (req: Request, res: Response) => {
  if (!req.file) {
    throw new HttpError(400, '缺少上传文件');
  }

  const version = await archiveService.uploadArchiveVersion({
    archiveId: req.params.id,
    file: req.file,
    versionLabel: req.body?.versionLabel,
    user: req.user!,
  });

  await auditLogService.record({
    action: 'ARCHIVE_UPLOAD_VERSION',
    targetType: 'ARCHIVE_VERSION',
    targetId: version.id,
    actorId: req.user?.id,
    metadata: {
      archiveId: req.params.id,
      versionLabel: version.versionLabel,
      fileName: version.fileName,
      fileSize: version.fileSize,
    },
    request: req,
  });

  res.status(201).json(version);
};

