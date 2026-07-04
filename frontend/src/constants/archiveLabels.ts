import type { Archive } from '../types/archive';

export const primaryCategoryLabelMap: Record<Archive['primaryCategory'], string> = {
  PROJECT: '项目档案',
  CUSTOMER: '客户档案',
  ADMIN: '行政档案',
  HR: '人事档案',
  FINANCE: '财务档案',
  AUDIO_VISUAL: '声像档案',
  PHYSICAL: '实物档案',
};

export const primaryCategoryColorMap: Record<Archive['primaryCategory'], string> = {
  PROJECT: 'processing',
  CUSTOMER: 'cyan',
  ADMIN: 'geekblue',
  HR: 'purple',
  FINANCE: 'volcano',
  AUDIO_VISUAL: 'gold',
  PHYSICAL: 'magenta',
};

export const securityLevelMap: Record<Archive['securityLevel'], string> = {
  PUBLIC: '公开',
  INTERNAL: '内部',
  SECRET: '秘密',
  CONFIDENTIAL: '机密',
};

export const securityColorMap: Record<Archive['securityLevel'], string> = {
  PUBLIC: 'green',
  INTERNAL: 'blue',
  SECRET: 'orange',
  CONFIDENTIAL: 'red',
};

export const retentionMap: Record<Archive['retentionPeriod'], string> = {
  PERMANENT: '永久',
  LONG_TERM: '长期',
  SHORT_TERM: '短期',
};

export const primaryCategoryOptions = Object.entries(primaryCategoryLabelMap).map(([value, label]) => ({
  value: value as Archive['primaryCategory'],
  label,
}));
