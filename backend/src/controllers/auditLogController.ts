import type { Request, Response } from 'express';
import { auditLogQuerySchema } from '../schemas/auditLogSchema.js';
import { parsePaginationQuery } from '../schemas/paginationSchema.js';
import * as auditLogService from '../services/auditLogService.js';

export const listAuditLogs = async (req: Request, res: Response) => {
  const pagination = parsePaginationQuery(req.query);
  const filters = auditLogQuerySchema.parse(req.query);
  const result = await auditLogService.listAuditLogs({ pagination, filters });
  res.json(result);
};
