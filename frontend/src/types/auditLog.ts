export type AuditLogActor = {
  id: string;
  username: string;
  fullName?: string | null;
};

export type AuditLogItem = {
  id: string;
  action: string;
  targetType: string;
  targetId?: string | null;
  metadata?: Record<string, unknown> | string | null;
  ipAddress?: string | null;
  userAgent?: string | null;
  createdAt: string;
  actor?: AuditLogActor | null;
};

export type AuditLogFilters = {
  page?: number;
  pageSize?: number;
  actions?: string[];
  targetTypes?: string[];
  actorId?: string;
  from?: string;
  to?: string;
  search?: string;
};

export type AuditLogSummary = {
  actions: Array<{ action: string; count: number }>;
  actors: Array<{ actorId: string | null; count: number; actor?: AuditLogActor | null }>;
};

export type AuditLogListResponse = {
  items: AuditLogItem[];
  total: number;
  page: number;
  pageSize: number;
  stats: AuditLogSummary;
};
