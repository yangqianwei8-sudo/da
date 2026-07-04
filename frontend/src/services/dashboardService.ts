import { useQuery } from '@tanstack/react-query';
import apiClient from './apiClient';
import type { DashboardSummary } from '../types/dashboard';

export const fetchDashboardSummary = async () => {
  const response = await apiClient.get<DashboardSummary>('/dashboard/summary');
  return response.data;
};

export const useDashboardSummary = () =>
  useQuery({
    queryKey: ['dashboardSummary'],
    queryFn: fetchDashboardSummary,
    staleTime: 0,
    structuralSharing: false,
  });


