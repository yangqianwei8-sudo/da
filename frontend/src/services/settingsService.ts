import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import apiClient from './apiClient';

export type SystemSettingItem = {
  key: string;
  value: string;
  label: string;
  group: string;
  updatedAt: string;
  updatedBy?: string | null;
};

export type SystemSettingsResponse = {
  grouped: {
    basic: SystemSettingItem[];
    archive: SystemSettingItem[];
    storage: SystemSettingItem[];
  };
  runtime: {
    uploadMaxSizeMb: number;
    fileStorageDriver: string;
    apiVersion: string;
  };
};

export type PublicSettingsResponse = {
  archive: {
    defaultCompanyCode: string;
    defaultPageCount: number;
  };
};

export const fetchSystemSettings = async () => {
  const response = await apiClient.get<SystemSettingsResponse>('/settings');
  return response.data;
};

export const fetchPublicSettings = async () => {
  const response = await apiClient.get<PublicSettingsResponse>('/settings/public');
  return response.data;
};

export const updateSystemSettings = async (settings: Record<string, string>) => {
  const response = await apiClient.put<SystemSettingsResponse>('/settings', { settings });
  return response.data;
};

export const useSystemSettings = () =>
  useQuery({
    queryKey: ['system-settings'],
    queryFn: fetchSystemSettings,
  });

export const usePublicSettings = () =>
  useQuery({
    queryKey: ['public-settings'],
    queryFn: fetchPublicSettings,
    staleTime: 60_000,
  });

export const useUpdateSystemSettings = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: updateSystemSettings,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['system-settings'] }),
        queryClient.invalidateQueries({ queryKey: ['public-settings'] }),
      ]);
    },
  });
};
