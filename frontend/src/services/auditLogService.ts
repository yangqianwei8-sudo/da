import { useQuery } from '@tanstack/react-query';
import dayjs from 'dayjs';
import apiClient from './apiClient';
import type { AuditLogFilters, AuditLogListResponse } from '../types/auditLog';

const serializeParams = (params: AuditLogFilters) => {
  const { actions, targetTypes, from, to, ...rest } = params;
  return {
    ...rest,
    actions: actions && actions.length > 0 ? actions : undefined,
    targetTypes: targetTypes && targetTypes.length > 0 ? targetTypes : undefined,
    from: from ? dayjs(from).toISOString() : undefined,
    to: to ? dayjs(to).toISOString() : undefined,
  };
};

export const fetchAuditLogs = async (params: AuditLogFilters) => {
  const response = await apiClient.get<AuditLogListResponse>('/audit-logs', {
    params: serializeParams(params),
  });
  return response.data;
};

export const useAuditLogs = (params: AuditLogFilters) =>
  useQuery({
    queryKey: ['audit-logs', params],
    queryFn: () => fetchAuditLogs(params),
    keepPreviousData: true,
  });
