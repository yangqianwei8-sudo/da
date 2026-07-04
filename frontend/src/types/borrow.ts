import type { ArchiveSecurityLevel } from './archive';

export type BorrowMethod = 'ONLINE_VIEW' | 'ON_SITE' | 'LOAN_COPY' | 'DOWNLOAD';
export type BorrowStatus =
  | 'PENDING'
  | 'APPROVED'
  | 'BORROWED'
  | 'RETURNED'
  | 'OVERDUE'
  | 'REJECTED'
  | 'CANCELLED';

export type BorrowRecord = {
  id: string;
  archiveId: string;
  archive?: {
    id: string;
    archiveNo: string;
    title: string;
    securityLevel: ArchiveSecurityLevel;
  };
  borrowerId: string;
  borrowerName: string;
  purpose?: string | null;
  borrowMethod: BorrowMethod;
  plannedReturn?: string | null;
  actualReturn?: string | null;
  status: BorrowStatus;
  approvalFlow?: Array<{
    approverId: string;
    approverName: string;
    action: string;
    comment?: string;
    timestamp: string;
  }> | null;
  createdAt: string;
  updatedAt: string;
};

export type BorrowListResponse = {
  items: BorrowRecord[];
  total: number;
  page: number;
  pageSize: number;
};

export type BorrowRequestPayload = {
  archiveId: string;
  borrowMethod: BorrowMethod;
  plannedReturn?: string;
  purpose?: string;
};

export type BorrowReviewPayload = {
  approved: boolean;
  plannedReturn?: string;
  comment?: string;
};

export type BorrowReturnPayload = {
  comment?: string;
};

export type BorrowFilters = {
  status?: BorrowStatus[];
  archiveId?: string;
  borrowerOnly?: boolean;
  page?: number;
  pageSize?: number;
  returnedFrom?: string;
  returnedTo?: string;
};

