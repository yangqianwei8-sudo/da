import type { Archive } from './archive';

export type ProjectStatus = 'PLANNING' | 'ACTIVE' | 'COMPLETED' | 'ARCHIVED';

export type Project = {
  id: string;
  code: string;
  name: string;
  description?: string | null;
  status: ProjectStatus;
  startDate?: string | null;
  endDate?: string | null;
  orgUnit?: {
    id: string;
    name: string;
    code: string;
  } | null;
  archives?: Pick<
    Archive,
    'id' | 'archiveNo' | 'title' | 'securityLevel' | 'retentionPeriod'
  >[];
};

export type ProjectListResponse = {
  items: Project[];
  total: number;
  page: number;
  pageSize: number;
};

