import { HttpError } from '../utils/httpError.js';
import * as borrowRepository from '../repositories/borrowRepository.js';
import * as archiveRepository from '../repositories/archiveRepository.js';
import type {
  BorrowApprovalInput,
  BorrowFiltersInput,
  BorrowRequestInput,
  BorrowReturnInput,
} from '../schemas/borrowSchema.js';
import type { User } from '../types/user.js';

type Pagination = {
  skip: number;
  take: number;
  orderBy?: string;
  orderDirection?: 'asc' | 'desc';
};

type ListParams = {
  pagination: Pagination;
  filters: BorrowFiltersInput;
  currentUser: User;
};

const buildApprovalFlowEntry = (user: User, action: string, comment?: string) => ({
  approverId: user.id,
  approverName: user.fullName ?? user.username,
  action,
  comment,
  timestamp: new Date().toISOString(),
});

const buildSystemOverdueEntry = () => ({
  approverId: 'system',
  approverName: '系统自动',
  action: 'OVERDUE',
  timestamp: new Date().toISOString(),
});

const parseApprovalFlow = (value: unknown) => {
  if (!value) {
    return [];
  }
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return Array.isArray(value) ? value : [];
};

const stringifyApprovalFlow = (entries: unknown[]) => JSON.stringify(entries);

const toDomainRecord = <T extends { approvalFlow: unknown }>(record: T) => ({
  ...record,
  approvalFlow: parseApprovalFlow(record.approvalFlow),
});

const shouldMarkOverdue = (record: {
  status: string;
  plannedReturn: Date | string | null;
}) => {
  if (!record.plannedReturn) {
    return false;
  }
  const planned = record.plannedReturn instanceof Date ? record.plannedReturn : new Date(record.plannedReturn);
  if (Number.isNaN(planned.getTime())) {
    return false;
  }
  const now = new Date();
  return planned.getTime() < now.getTime() && ['BORROWED', 'APPROVED'].includes(record.status);
};

const ensureOverdueStatus = async <T extends { id: string; approvalFlow: unknown; status: string; plannedReturn: Date | string | null }>(
  record: T,
) => {
  if (!shouldMarkOverdue(record)) {
    return toDomainRecord(record);
  }

  const flow = parseApprovalFlow(record.approvalFlow);
  const updated = await borrowRepository.update(record.id, {
    status: 'OVERDUE',
    approvalFlow: stringifyApprovalFlow([...flow, buildSystemOverdueEntry()]),
  });

  return toDomainRecord(updated);
};

const ensureOverdueStatusForList = async (
  records: Array<{ id: string; approvalFlow: unknown; status: string; plannedReturn: Date | string | null }>,
) => {
  return Promise.all(records.map((record) => ensureOverdueStatus(record)));
};

export const listBorrowRecords = async ({ pagination, filters, currentUser }: ListParams) => {
  const { status, archiveId, borrowerOnly, returnedFrom, returnedTo } = filters;

  const repoFilters = {
    status: status && status.length > 0 ? status : undefined,
    archiveId,
    borrowerId: borrowerOnly ? currentUser.id : undefined,
    actualReturnFrom: returnedFrom,
    actualReturnTo: returnedTo,
  };

  // 普通员工默认仅查看自己的记录
  const isManager = currentUser.roles.some((role) =>
    ['ADMIN', 'ARCHIVE_MANAGER', 'PROJECT_MANAGER'].includes(role),
  );

  if (!isManager) {
    repoFilters.borrowerId = currentUser.id;
  }

  const { items, total } = await borrowRepository.findMany(pagination, repoFilters);
  const normalized = await ensureOverdueStatusForList(items);

  return {
    items: normalized,
    total,
    page: pagination.skip / pagination.take + 1,
    pageSize: pagination.take,
  };
};

export const getBorrowRecordById = async (id: string, currentUser: User) => {
  const record = await borrowRepository.findById(id);
  if (!record) {
    throw new HttpError(404, 'Borrow record not found');
  }
  const isOwner = record.borrowerId === currentUser.id;
  const isManager = currentUser.roles.some((role) =>
    ['ADMIN', 'ARCHIVE_MANAGER', 'PROJECT_MANAGER'].includes(role),
  );

  if (!isOwner && !isManager) {
    throw new HttpError(403, 'Forbidden');
  }

  return ensureOverdueStatus(record);
};

export const createBorrowRequest = async (payload: BorrowRequestInput, currentUser: User) => {
  const archive = await archiveRepository.findById(payload.archiveId);
  if (!archive) {
    throw new HttpError(404, 'Archive not found');
  }

  if (!currentUser.fullName) {
    throw new HttpError(400, 'User information incomplete');
  }

  if (payload.borrowMethod !== 'ONLINE_VIEW' && !payload.plannedReturn) {
    throw new HttpError(400, '线下借阅必须指定计划归还日期');
  }

  const existingActive = await borrowRepository.findActiveByArchive(payload.archiveId);
  if (existingActive && ['BORROWED', 'OVERDUE'].includes(existingActive.status)) {
    throw new HttpError(400, '该档案当前存在在借记录，请归还后再申请');
  }

  const record = await borrowRepository.create({
    archive: { connect: { id: payload.archiveId } },
    borrowerId: currentUser.id,
    borrowerName: currentUser.fullName,
    purpose: payload.purpose,
    borrowMethod: payload.borrowMethod,
    plannedReturn: payload.plannedReturn,
    status: 'PENDING',
    approvalFlow: stringifyApprovalFlow([]),
  });

  return toDomainRecord(record);
};

const ensureManager = (user: User) => {
  const isManager = user.roles.some((role) =>
    ['ADMIN', 'ARCHIVE_MANAGER', 'PROJECT_MANAGER'].includes(role),
  );

  if (!isManager) {
    throw new HttpError(403, 'Forbidden');
  }
};

export const reviewBorrowRequest = async (
  id: string,
  payload: BorrowApprovalInput,
  currentUser: User,
) => {
  ensureManager(currentUser);

  const record = await borrowRepository.findById(id);
  if (!record) {
    throw new HttpError(404, 'Borrow record not found');
  }

  if (record.status !== 'PENDING') {
    throw new HttpError(400, 'Borrow record is not pending');
  }

  const currentFlow = parseApprovalFlow(record.approvalFlow);

  if (payload.approved) {
    const nextPlannedReturn = payload.plannedReturn ?? record.plannedReturn;
    if (record.borrowMethod !== 'ONLINE_VIEW' && !nextPlannedReturn) {
      throw new HttpError(400, '线下借阅必须指定计划归还日期');
    }

    const updated = await borrowRepository.update(id, {
      status: record.borrowMethod === 'ONLINE_VIEW' ? 'APPROVED' : 'BORROWED',
      plannedReturn: nextPlannedReturn ?? null,
      approvalFlow: stringifyApprovalFlow([
        ...currentFlow,
        buildApprovalFlowEntry(currentUser, 'APPROVED', payload.comment),
      ]),
    });
    return ensureOverdueStatus(updated);
  }

  const updated = await borrowRepository.update(id, {
    status: 'REJECTED',
    approvalFlow: stringifyApprovalFlow([
      ...currentFlow,
      buildApprovalFlowEntry(currentUser, 'REJECTED', payload.comment),
    ]),
  });
  return toDomainRecord(updated);
};

export const markBorrowAsReturned = async (
  id: string,
  payload: BorrowReturnInput,
  currentUser: User,
) => {
  const record = await borrowRepository.findById(id);
  if (!record) {
    throw new HttpError(404, 'Borrow record not found');
  }

  const isBorrower = record.borrowerId === currentUser.id;
  const isManager = currentUser.roles.some((role) =>
    ['ADMIN', 'ARCHIVE_MANAGER'].includes(role),
  );

  if (!isBorrower && !isManager) {
    throw new HttpError(403, 'Forbidden');
  }

  if (!['BORROWED', 'APPROVED', 'OVERDUE'].includes(record.status)) {
    throw new HttpError(400, 'Borrow record is not active');
  }

  const updated = await borrowRepository.update(id, {
    status: 'RETURNED',
    actualReturn: new Date(),
    approvalFlow: stringifyApprovalFlow([
      ...parseApprovalFlow(record.approvalFlow),
      buildApprovalFlowEntry(currentUser, 'RETURNED', payload.comment),
    ]),
  });

  return toDomainRecord(updated);
};

export const cancelBorrowRequest = async (id: string, currentUser: User) => {
  const record = await borrowRepository.findById(id);
  if (!record) {
    throw new HttpError(404, 'Borrow record not found');
  }

  if (record.borrowerId !== currentUser.id) {
    throw new HttpError(403, 'Only borrower can cancel request');
  }

  if (record.status !== 'PENDING') {
    throw new HttpError(400, 'Only pending requests can be cancelled');
  }

  const updated = await borrowRepository.update(id, {
    status: 'CANCELLED',
    approvalFlow: stringifyApprovalFlow([
      ...parseApprovalFlow(record.approvalFlow),
      buildApprovalFlowEntry(currentUser, 'CANCELLED'),
    ]),
  });

  return toDomainRecord(updated);
};

