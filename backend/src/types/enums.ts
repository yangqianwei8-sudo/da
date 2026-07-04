export const ORG_UNIT_TYPE_VALUES = ['HEADQUARTERS', 'SUBSIDIARY', 'DEPARTMENT', 'PROJECT_TEAM'] as const;
export type OrgUnitType = (typeof ORG_UNIT_TYPE_VALUES)[number];

export const PROJECT_STATUS_VALUES = ['PLANNING', 'ACTIVE', 'COMPLETED', 'ARCHIVED'] as const;
export type ProjectStatus = (typeof PROJECT_STATUS_VALUES)[number];

export const ARCHIVE_SECURITY_LEVEL_VALUES = ['PUBLIC', 'INTERNAL', 'SECRET', 'CONFIDENTIAL'] as const;
export type ArchiveSecurityLevel = (typeof ARCHIVE_SECURITY_LEVEL_VALUES)[number];

export const ARCHIVE_RETENTION_PERIOD_VALUES = ['PERMANENT', 'LONG_TERM', 'SHORT_TERM'] as const;
export type ArchiveRetentionPeriod = (typeof ARCHIVE_RETENTION_PERIOD_VALUES)[number];

export const BORROW_METHOD_VALUES = ['ONLINE_VIEW', 'ON_SITE', 'LOAN_COPY', 'DOWNLOAD'] as const;
export type BorrowMethod = (typeof BORROW_METHOD_VALUES)[number];

export const BORROW_STATUS_VALUES = [
  'PENDING',
  'APPROVED',
  'BORROWED',
  'RETURNED',
  'OVERDUE',
  'REJECTED',
  'CANCELLED',
] as const;
export type BorrowStatus = (typeof BORROW_STATUS_VALUES)[number];

export const USER_STATUS_VALUES = ['ACTIVE', 'SUSPENDED', 'INACTIVE'] as const;
export type UserStatus = (typeof USER_STATUS_VALUES)[number];

export const ARCHIVE_PRIMARY_CATEGORY_VALUES = [
  'PROJECT',
  'CUSTOMER',
  'ADMIN',
  'HR',
  'FINANCE',
  'AUDIO_VISUAL',
  'PHYSICAL',
] as const;
export type ArchivePrimaryCategory = (typeof ARCHIVE_PRIMARY_CATEGORY_VALUES)[number];

