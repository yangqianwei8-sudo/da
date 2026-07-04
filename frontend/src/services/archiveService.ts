import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import apiClient from './apiClient';
import type {
  Archive,
  ArchiveListResponse,
  ArchivePayload,
  ArchiveQueryParams,
  ArchiveShelvingPayload,
  ArchiveShelvingResponse,
  ArchiveVersion,
} from '../types/archive';

export const fetchArchives = async (params: ArchiveQueryParams) => {
  const response = await apiClient.get<ArchiveListResponse>('/archives', { params });
  return response.data;
};

export const fetchArchiveById = async (id: string) => {
  const response = await apiClient.get<Archive>(`/archives/${id}`);
  return response.data;
};

export const fetchArchiveVersions = async (id: string) => {
  const response = await apiClient.get<ArchiveVersion[]>(`/archives/${id}/versions`);
  return response.data;
};

export const createArchive = async (payload: ArchivePayload) => {
  const response = await apiClient.post<Archive>('/archives', payload);
  return response.data;
};

export const updateArchive = async (id: string, payload: ArchivePayload) => {
  const response = await apiClient.put<Archive>(`/archives/${id}`, payload);
  return response.data;
};

export const deleteArchive = async (id: string) => {
  await apiClient.delete(`/archives/${id}`);
};

export const shelveArchives = async (payload: ArchiveShelvingPayload) => {
  const response = await apiClient.post<ArchiveShelvingResponse>('/archives/shelving', payload);
  return response.data;
};

export const unshelveArchive = async (id: string) => {
  const response = await apiClient.post<Archive>(`/archives/${id}/unshelving`);
  return response.data;
};

export const uploadArchiveVersion = async (
  archiveId: string,
  payload: { file: File; versionLabel?: string },
) => {
  const formData = new FormData();
  formData.append('file', payload.file);
  if (payload.versionLabel) {
    formData.append('versionLabel', payload.versionLabel);
  }
  const response = await apiClient.post<ArchiveVersion>(`/archives/${archiveId}/versions`, formData, {
    headers: {
      'Content-Type': 'multipart/form-data',
    },
  });
  return response.data;
};

export const useArchiveList = (params: ArchiveQueryParams) =>
  useQuery({
    queryKey: ['archives', params],
    queryFn: () => fetchArchives(params),
    keepPreviousData: true,
  });

export const useArchiveDetail = (id: string) =>
  useQuery({
    queryKey: ['archive', id],
    queryFn: () => fetchArchiveById(id),
    enabled: Boolean(id),
  });

export const useArchiveVersions = (id: string) =>
  useQuery({
    queryKey: ['archiveVersions', id],
    queryFn: () => fetchArchiveVersions(id),
    enabled: Boolean(id),
  });

export const useCreateArchive = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: createArchive,
    onSuccess: async () => {
      await queryClient.invalidateQueries({ queryKey: ['archives'] });
    },
  });
};

export const useUpdateArchive = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: ArchivePayload }) =>
      updateArchive(id, payload),
    onSuccess: async (_data, variables) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['archives'] }),
        queryClient.invalidateQueries({ queryKey: ['archive', variables.id] }),
      ]);
    },
  });
};

export const useDeleteArchive = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: deleteArchive,
    onSuccess: async (_data, id) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['archives'] }),
        queryClient.invalidateQueries({ queryKey: ['archive', id] }),
        queryClient.invalidateQueries({ queryKey: ['archive-shelving'] }),
        queryClient.invalidateQueries({ queryKey: ['storage-tree'] }),
        queryClient.invalidateQueries({ queryKey: ['storage-cascader-options'] }),
      ]);
    },
  });
};

export const useShelveArchives = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: shelveArchives,
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['archives'] }),
        queryClient.invalidateQueries({ queryKey: ['archive-shelving'] }),
        queryClient.invalidateQueries({ queryKey: ['storage-tree'] }),
        queryClient.invalidateQueries({ queryKey: ['storage-cascader-options'] }),
      ]);
    },
  });
};

export const useUnshelveArchive = () => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: unshelveArchive,
    onSuccess: async (data) => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['archives'] }),
        queryClient.invalidateQueries({ queryKey: ['archive', data.id] }),
        queryClient.invalidateQueries({ queryKey: ['archive-shelving'] }),
        queryClient.invalidateQueries({ queryKey: ['storage-tree'] }),
        queryClient.invalidateQueries({ queryKey: ['storage-cascader-options'] }),
      ]);
    },
  });
};

export const useArchiveShelvingList = (params: ArchiveQueryParams) =>
  useQuery({
    queryKey: ['archive-shelving', params],
    queryFn: () => fetchArchives(params),
    keepPreviousData: true,
  });

export const useUploadArchiveVersion = (archiveId: string) => {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (payload: { file: File; versionLabel?: string }) =>
      uploadArchiveVersion(archiveId, payload),
    onSuccess: async () => {
      await Promise.all([
        queryClient.invalidateQueries({ queryKey: ['archiveVersions', archiveId] }),
        queryClient.invalidateQueries({ queryKey: ['archive', archiveId] }),
      ]);
    },
  });
};

