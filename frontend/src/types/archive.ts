export type ArchiveSecurityLevel = 'PUBLIC' | 'INTERNAL' | 'SECRET' | 'CONFIDENTIAL';
export type ArchiveRetentionPeriod = 'PERMANENT' | 'LONG_TERM' | 'SHORT_TERM';
export type ArchivePrimaryCategory =
  | 'PROJECT'
  | 'CUSTOMER'
  | 'ADMIN'
  | 'HR'
  | 'FINANCE'
  | 'AUDIO_VISUAL'
  | 'PHYSICAL';

import type { BorrowRecord } from './borrow';

export type ArchiveVersion = {
  id: string;
  versionLabel: string;
  fileKey: string;
  fileName: string;
  fileSize: number;
  mimeType?: string | null;
  checksum?: string | null;
  storageProvider: string;
  storagePath: string;
  createdBy?: string | null;
  createdAt: string;
};

export type Archive = {
  id: string;
  archiveNo: string;
  title: string;
  primaryCategory: ArchivePrimaryCategory;
  companyCode?: string | null;
  projectCode?: string | null;
  categoryCode?: string | null;
  sequenceNumber?: number | null;
  projectId?: string | null;
  categoryId: string;
  orgUnitId?: string | null;
  securityLevel: ArchiveSecurityLevel;
  retentionPeriod: ArchiveRetentionPeriod;
  keywords?: string | null;
  summary?: string | null;
  storageLocation?: string | null;
  storageBoxId?: string | null;
  storageBox?: {
    id: string;
    code: string;
    name?: string | null;
    widthX?: number;
    spanY?: number;
    heightZ?: number;
    layer?: {
      levelNo: number;
      cabinet?: {
        code: string;
        name: string;
        room?: {
          code: string;
          name: string;
        };
      };
    };
  } | null;
  fileType?: string | null;
  fileSize?: number | null;
  pageCount: number;
  createdDate: string;
  archiveDate: string;
  createdBy?: string | null;
  updatedBy?: string | null;
  metadata?: Record<string, unknown> | string | null;
  category?: {
    id: string;
    name: string;
    code: string;
  };
  project?: {
    id: string;
    name: string;
    code: string;
  };
  orgUnit?: {
    id: string;
    name: string;
    code: string;
  };
  borrowRecords?: BorrowRecord[];
  versions?: ArchiveVersion[];
};

export type ArchiveListResponse = {
  items: Archive[];
  total: number;
  page: number;
  pageSize: number;
};

export type ArchiveQueryParams = {
  page?: number;
  pageSize?: number;
  search?: string;
  primaryCategory?: ArchivePrimaryCategory;
  projectId?: string;
  categoryId?: string;
  securityLevel?: ArchiveSecurityLevel;
  retentionPeriod?: ArchiveRetentionPeriod;
  companyCode?: string;
  projectCode?: string;
  fromDate?: string;
  toDate?: string;
  archiveFromDate?: string;
  archiveToDate?: string;
  storageRoomId?: string;
  storageCabinetId?: string;
  storageLayerId?: string;
  storageBoxId?: string;
  shelvingStatus?: 'UNSHELVED' | 'SHELVED';
};

export type ArchiveShelvingPayload = {
  archiveIds: string[];
  storageBoxId: string;
};

export type ArchiveShelvingResponse = {
  count: number;
  storageBoxId: string;
  storageLocation: string;
  archives: Array<{
    id: string;
    archiveNo: string;
    title: string;
  }>;
};

export type ArchivePayload = {
  title: string;
  primaryCategory: ArchivePrimaryCategory;
  companyCode?: string;
  projectId?: string | null;
  customProjectCode?: string;
  categoryId: string;
  orgUnitId?: string | null;
  securityLevel?: ArchiveSecurityLevel;
  retentionPeriod?: ArchiveRetentionPeriod;
  keywords?: string;
  summary?: string;
  storageLocation?: string;
  storageBoxId?: string | null;
  fileType?: string;
  fileSize?: number;
  pageCount?: number;
  createdDate: string;
  archiveDate?: string;
  metadata?: string | Record<string, unknown>;
};

