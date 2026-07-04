import type { Prisma } from '@prisma/client';
import type { Express } from 'express';
import * as archiveRepository from '../repositories/archiveRepository.js';
import type {
  ArchiveCreateInput,
  ArchiveFilters,
  ArchiveUpdateInput,
} from '../schemas/archiveSchema.js';
import { HttpError } from '../utils/httpError.js';
import * as fileStorageService from './fileStorageService.js';
import * as storageService from './storageService.js';
import type { User } from '../types/user.js';
import { prisma } from '../lib/prisma.js';

type ListParams = {
  pagination: {
    skip: number;
    take: number;
    orderBy?: string;
    orderDirection?: 'asc' | 'desc';
  };
  filters: ArchiveFilters;
};

const DEFAULT_COMPANY_CODE = 'WH';
const DEFAULT_PROJECT_CODE = '0000000';

const serializeMetadata = (metadata: unknown) => {
  if (metadata === undefined || metadata === null) {
    return undefined;
  }
  if (typeof metadata === 'string') {
    return metadata;
  }
  try {
    return JSON.stringify(metadata);
  } catch {
    return JSON.stringify(metadata);
  }
};

const generateArchiveSerial = async (
  companyCode: string,
  projectCode: string,
  categoryCode: string,
) => {
  const last = await archiveRepository.findLastSequence(companyCode, projectCode, categoryCode);
  const nextSequence = (last?.sequenceNumber ?? 0) + 1;
  const archiveNo = `${companyCode}-${projectCode}-${categoryCode}-${String(nextSequence).padStart(3, '0')}`;
  return { archiveNo, sequenceNumber: nextSequence };
};

export const listArchives = async ({ pagination, filters }: ListParams) => {
  const { items, total } = await archiveRepository.findMany({ pagination, filters });

  return {
    items,
    total,
    page: pagination.skip / pagination.take + 1,
    pageSize: pagination.take,
  };
};

export const getArchiveById = async (id: string) => {
  const archive = await archiveRepository.findById(id);
  if (!archive) {
    throw new HttpError(404, 'Archive not found');
  }
  return archive;
};

export const createArchive = async (payload: ArchiveCreateInput) => {
  const [category, orgUnit, project] = await Promise.all([
    prisma.archiveCategory.findUnique({ where: { id: payload.categoryId } }),
    payload.orgUnitId ? prisma.orgUnit.findUnique({ where: { id: payload.orgUnitId } }) : Promise.resolve(null),
    payload.projectId ? prisma.project.findUnique({ where: { id: payload.projectId } }) : Promise.resolve(null),
  ]);

  if (!category) {
    throw new HttpError(400, '档案分类不存在');
  }

  if (payload.orgUnitId && !orgUnit) {
    throw new HttpError(400, '所属机构不存在');
  }

  if (payload.projectId && !project) {
    throw new HttpError(400, '所属项目不存在');
  }

  const companyCode = (payload.companyCode ?? orgUnit?.code ?? DEFAULT_COMPANY_CODE).toUpperCase();

  let projectCode = DEFAULT_PROJECT_CODE;
  if (project) {
    projectCode = project.code.toUpperCase();
  } else if (payload.customProjectCode) {
    projectCode = payload.customProjectCode.toUpperCase();
  } else if (payload.primaryCategory === 'PROJECT') {
    throw new HttpError(400, '项目档案必须关联项目或填写项目编号');
  }

  const categoryCode = category.code;
  const { archiveNo, sequenceNumber } = await generateArchiveSerial(companyCode, projectCode, categoryCode);
  const metadata = serializeMetadata(payload.metadata);
  const storage = await storageService.resolveStorageBox(
    payload.storageBoxId,
    undefined,
    payload.pageCount ?? 1,
  );

  const created = await archiveRepository.create({
    archiveNo,
    title: payload.title,
    primaryCategory: payload.primaryCategory,
    companyCode,
    projectCode,
    categoryCode,
    sequenceNumber,
    createdDate: payload.createdDate,
    archiveDate: payload.archiveDate ?? new Date(),
    keywords: payload.keywords,
    summary: payload.summary,
    storageLocation: storage?.storageLocation ?? payload.storageLocation,
    storageBox: storage ? { connect: { id: storage.box.id } } : undefined,
    fileType: payload.fileType,
    fileSize: payload.fileSize ?? null,
    pageCount: payload.pageCount ?? 1,
    securityLevel: payload.securityLevel ?? 'INTERNAL',
    retentionPeriod: payload.retentionPeriod ?? 'LONG_TERM',
    createdBy: payload.createdBy,
    updatedBy: payload.updatedBy,
    metadata,
    category: { connect: { id: category.id } },
    project: project ? { connect: { id: project.id } } : undefined,
    orgUnit: orgUnit ? { connect: { id: orgUnit.id } } : undefined,
  });

  return archiveRepository.findById(created.id);
};

export const updateArchive = async (id: string, payload: ArchiveUpdateInput) => {
  await getArchiveById(id);
  const { projectId, categoryId, orgUnitId, metadata, storageBoxId, storageLocation, ...rest } = payload;

  const updates: Prisma.ArchiveUpdateInput = {
    ...rest,
  };

  if (metadata !== undefined) {
    updates.metadata = serializeMetadata(metadata);
  }

  if (storageBoxId !== undefined) {
    if (storageBoxId === null) {
      updates.storageBox = { disconnect: true };
      updates.storageLocation = storageLocation ?? null;
    } else {
      const storage = await storageService.resolveStorageBox(
        storageBoxId,
        id,
        payload.pageCount ?? rest.pageCount ?? 1,
      );
      updates.storageBox = { connect: { id: storageBoxId } };
      updates.storageLocation = storage?.storageLocation ?? storageLocation ?? null;
    }
  } else if (storageLocation !== undefined) {
    updates.storageLocation = storageLocation;
  }

  if (storageBoxId === undefined && payload.pageCount !== undefined) {
    const current = await archiveRepository.findById(id);
    if (current?.storageBoxId) {
      await storageService.resolveStorageBox(current.storageBoxId, id, payload.pageCount);
    }
  }

  if (projectId !== undefined) {
    updates.project =
      projectId === null
        ? { disconnect: true }
        : {
            connect: {
              id: projectId,
            },
          };
  }

  if (categoryId) {
    updates.category = { connect: { id: categoryId } };
  }

  if (orgUnitId !== undefined) {
    updates.orgUnit =
      orgUnitId === null
        ? { disconnect: true }
        : {
            connect: {
              id: orgUnitId,
            },
          };
  }

  await archiveRepository.update(id, updates);

  return archiveRepository.findById(id);
};

export const shelveArchives = async (archiveIds: string[], storageBoxId: string) => {
  const uniqueIds = [...new Set(archiveIds)];
  const archives = await prisma.archive.findMany({
    where: { id: { in: uniqueIds } },
    select: {
      id: true,
      archiveNo: true,
      title: true,
      pageCount: true,
      storageBoxId: true,
    },
  });

  if (archives.length !== uniqueIds.length) {
    throw new HttpError(404, '部分档案不存在');
  }

  const alreadyShelved = archives.filter((archive) => archive.storageBoxId);
  if (alreadyShelved.length > 0) {
    throw new HttpError(
      400,
      `以下档案已上架：${alreadyShelved.map((archive) => archive.archiveNo).join('、')}`,
    );
  }

  const incomingPages = archives.reduce((total, archive) => total + archive.pageCount, 0);
  const storage = await storageService.resolveStorageBox(storageBoxId, uniqueIds, incomingPages);
  if (!storage) {
    throw new HttpError(400, '请选择有效的存放位置');
  }

  await prisma.$transaction(
    archives.map((archive) =>
      archiveRepository.update(archive.id, {
        storageBox: { connect: { id: storageBoxId } },
        storageLocation: storage.storageLocation,
      }),
    ),
  );

  return {
    count: archives.length,
    storageBoxId,
    storageLocation: storage.storageLocation,
    archives: archives.map((archive) => ({
      id: archive.id,
      archiveNo: archive.archiveNo,
      title: archive.title,
    })),
  };
};

export const unshelveArchive = async (id: string) => {
  const archive = await getArchiveById(id);
  if (!archive.storageBoxId) {
    throw new HttpError(400, '该档案尚未上架');
  }

  await archiveRepository.update(id, {
    storageBox: { disconnect: true },
    storageLocation: null,
  });

  return archiveRepository.findById(id);
};

export const deleteArchive = async (id: string) => {
  const archive = await getArchiveById(id);
  await archiveRepository.remove(id);
  return archive;
};

type UploadArchiveVersionParams = {
  archiveId: string;
  file: Express.Multer.File;
  versionLabel?: string;
  user: User;
};

export const uploadArchiveVersion = async ({
  archiveId,
  file,
  versionLabel,
  user,
}: UploadArchiveVersionParams) => {
  const archive = await archiveRepository.findById(archiveId);
  if (!archive) {
    throw new HttpError(404, 'Archive not found');
  }

  if (!file || !file.buffer?.length) {
    throw new HttpError(400, 'No file uploaded');
  }

  const storedFile = await fileStorageService.saveFile({
    buffer: file.buffer,
    originalName: file.originalname,
    mimeType: file.mimetype,
  });

  const existingCount = await archiveRepository.countVersions(archiveId);
  const normalizedLabel =
    versionLabel?.trim() && versionLabel.trim().length > 0
      ? versionLabel.trim()
      : `v${existingCount + 1}`;

  const version = await archiveRepository.createVersion(archiveId, {
    versionLabel: normalizedLabel,
    fileKey: storedFile.fileKey,
    fileName: storedFile.fileName,
    fileSize: storedFile.fileSize,
    mimeType: storedFile.mimeType,
    checksum: storedFile.checksum,
    storageProvider: storedFile.storageProvider,
    storagePath: storedFile.storagePath,
    createdBy: user.id,
  });

  return version;
};

export const listArchiveVersions = async (archiveId: string) => {
  const archive = await archiveRepository.findById(archiveId);
  if (!archive) {
    throw new HttpError(404, 'Archive not found');
  }

  return archiveRepository.listVersions(archiveId);
};

