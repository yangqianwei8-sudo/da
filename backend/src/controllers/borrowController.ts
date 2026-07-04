import type { Request, Response } from 'express';
import {
  borrowApprovalSchema,
  borrowFiltersSchema,
  borrowRequestSchema,
  borrowReturnSchema,
} from '../schemas/borrowSchema.js';
import * as borrowService from '../services/borrowService.js';
import * as auditLogService from '../services/auditLogService.js';
import { parsePaginationQuery } from '../schemas/paginationSchema.js';

export const listBorrowRecords = async (req: Request, res: Response) => {
  const filters = borrowFiltersSchema.parse(req.query);
  const pagination = parsePaginationQuery(req.query);
  const result = await borrowService.listBorrowRecords({
    pagination,
    filters,
    currentUser: req.user!,
  });
  res.json(result);
};

export const getBorrowRecordById = async (req: Request, res: Response) => {
  const record = await borrowService.getBorrowRecordById(req.params.id, req.user!);
  res.json(record);
};

export const createBorrowRequest = async (req: Request, res: Response) => {
  const payload = borrowRequestSchema.parse(req.body);
  const record = await borrowService.createBorrowRequest(payload, req.user!);
  await auditLogService.record({
    action: 'BORROW_REQUEST_CREATE',
    targetType: 'BORROW_RECORD',
    targetId: record.id,
    actorId: req.user?.id,
    metadata: {
      archiveId: record.archiveId,
      borrowMethod: record.borrowMethod,
      plannedReturn: record.plannedReturn,
    },
    request: req,
  });
  res.status(201).json(record);
};

export const reviewBorrowRequest = async (req: Request, res: Response) => {
  const payload = borrowApprovalSchema.parse(req.body);
  const record = await borrowService.reviewBorrowRequest(req.params.id, payload, req.user!);
  await auditLogService.record({
    action: 'BORROW_REVIEW',
    targetType: 'BORROW_RECORD',
    targetId: record.id,
    actorId: req.user?.id,
    metadata: {
      approved: payload.approved,
      plannedReturn: payload.plannedReturn,
      comment: payload.comment,
      status: record.status,
    },
    request: req,
  });
  res.json(record);
};

export const markBorrowAsReturned = async (req: Request, res: Response) => {
  const payload = borrowReturnSchema.parse(req.body);
  const record = await borrowService.markBorrowAsReturned(req.params.id, payload, req.user!);
  await auditLogService.record({
    action: 'BORROW_RETURN',
    targetType: 'BORROW_RECORD',
    targetId: record.id,
    actorId: req.user?.id,
    metadata: {
      comment: payload.comment,
      status: record.status,
      actualReturn: record.actualReturn,
    },
    request: req,
  });
  res.json(record);
};

export const cancelBorrowRequest = async (req: Request, res: Response) => {
  const record = await borrowService.cancelBorrowRequest(req.params.id, req.user!);
  await auditLogService.record({
    action: 'BORROW_CANCEL',
    targetType: 'BORROW_RECORD',
    targetId: record.id,
    actorId: req.user?.id,
    metadata: {
      status: record.status,
    },
    request: req,
  });
  res.json(record);
};

