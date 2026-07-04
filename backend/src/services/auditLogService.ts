import type { Request } from 'express';
import { prisma } from '../lib/prisma.js';
import * as auditLogRepository from '../repositories/auditLogRepository.js';
import type { AuditLogFilters } from '../schemas/auditLogSchema.js';
import { logger } from '../utils/logger.js';

const serializeMetadata = (metadata: unknown) => {
  if (metadata === undefined || metadata === null) {
    return undefined;
  }

  if (typeof metadata === 'string') {
    return metadata;
  }

  try {
    return JSON.stringify(metadata);
  } catch (error) {
    logger.warn({ error }, 'Failed to serialize audit metadata');
    return undefined;
  }
};

type RecordAuditLogParams = {
  action: string;
  targetType: string;
  targetId?: string | null;
  actorId?: string;
  metadata?: unknown;
  request?: Request;
};

const resolveIpAddress = (req?: Request) => {
  if (!req) return undefined;
  const forwarded = req.headers['x-forwarded-for'];
  if (Array.isArray(forwarded)) {
    return forwarded[0];
  }
  if (typeof forwarded === 'string') {
    const parts = forwarded.split(',');
    if (parts.length > 0) {
      return parts[0]!.trim();
    }
    return forwarded;
  }
  return req.ip ?? req.socket.remoteAddress ?? undefined;
};

const resolveUserAgent = (req?: Request) => {
  if (!req) return undefined;
  return req.get('user-agent') ?? undefined;
};

export const record = async ({
  action,
  targetType,
  targetId,
  actorId,
  metadata,
  request,
}: RecordAuditLogParams) => {
  let metadataToPersist = metadata;
  let actorRelation:
    | {
        connect: {
          id: string;
        };
      }
    | undefined;

  if (actorId) {
    try {
      const actor = await prisma.user.findUnique({
        where: { id: actorId },
        select: { id: true },
      });
      if (actor) {
        actorRelation = { connect: { id: actorId } };
      } else {
        metadataToPersist =
          metadata && typeof metadata === 'object' && !Array.isArray(metadata)
            ? { ...metadata, actorId }
            : { actorId, value: metadata };
      }
    } catch (error) {
      logger.warn({ error, actorId }, 'Failed to verify actor for audit log');
      metadataToPersist =
        metadata && typeof metadata === 'object' && !Array.isArray(metadata)
          ? { ...metadata, actorId }
          : { actorId, value: metadata };
    }
  }

  const payload = {
    action,
    targetType,
    targetId: targetId ?? undefined,
    metadata: serializeMetadata(metadataToPersist),
    ipAddress: resolveIpAddress(request),
    userAgent: resolveUserAgent(request),
    ...(actorRelation ? { actor: actorRelation } : {}),
  };

  try {
    await auditLogRepository.create(payload);
  } catch (error) {
    logger.error({ error, action, targetType, targetId }, 'Failed to write audit log');
  }
};

type ListAuditLogsParams = {
  pagination: {
    skip: number;
    take: number;
    orderBy?: string;
    orderDirection?: 'asc' | 'desc';
    page: number;
    pageSize: number;
  };
  filters: AuditLogFilters;
};

const parseMetadata = (value: string | null | undefined) => {
  if (!value) return null;
  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
};

export const listAuditLogs = async ({ pagination, filters }: ListAuditLogsParams) => {
  const { items, total } = await auditLogRepository.findMany(pagination, filters);
  const actionStatsRaw = await auditLogRepository.groupByAction(filters, 6);
  const actorStatsRaw = await auditLogRepository.groupByActor(filters, 6);
  const actorIds = actorStatsRaw
    .map((entry) => entry.actorId)
    .filter((value: string | null | undefined): value is string => Boolean(value));

  const actors = actorIds.length
    ? await prisma.user.findMany({
        where: { id: { in: actorIds } },
        select: { id: true, username: true, fullName: true },
      })
    : [];

  const actionStats = actionStatsRaw.map((entry) => ({
    action: entry.action,
    count: entry._count._all,
  }));

  const actorStats = actorStatsRaw.map((entry) => ({
    actorId: entry.actorId,
    count: entry._count._all,
    actor:
      entry.actorId
        ? actors.find((actor) => actor.id === entry.actorId) ?? null
        : null,
  }));

  return {
    items: items.map((item) => ({
      id: item.id,
      action: item.action,
      targetType: item.targetType,
      targetId: item.targetId,
      metadata: parseMetadata(item.metadata),
      ipAddress: item.ipAddress,
      userAgent: item.userAgent,
      createdAt: item.createdAt,
      actor: item.actor,
    })),
    total,
    page: pagination.page,
    pageSize: pagination.pageSize,
    stats: {
      actions: actionStats,
      actors: actorStats,
    },
  };
};
