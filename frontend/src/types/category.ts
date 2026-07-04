export type ArchiveCategory = {
  id: string;
  name: string;
  code: string;
  description?: string | null;
  parent?: {
    id: string;
    name: string;
    code: string;
  } | null;
  children?: {
    id: string;
    name: string;
    code: string;
  }[];
};

export type CategoryListResponse = {
  items: ArchiveCategory[];
  total: number;
  page: number;
  pageSize: number;
};

