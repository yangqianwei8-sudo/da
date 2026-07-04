import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import apiClient from './apiClient';
import type {
  BoxArchiveListResponse,
  CascaderOption,
  StorageAutoMatchPayload,
  StorageAutoMatchResponse,
  StorageBoxPayload,
  StorageCabinetPayload,
  StorageLayerPayload,
  StorageRoomPayload,
  StorageTreeResponse,
} from '../types/storage';

export const fetchStorageTree = async () => {
  const response = await apiClient.get<StorageTreeResponse>('/storage/tree');
  return response.data;
};

export const fetchStorageCascaderOptions = async () => {
  const response = await apiClient.get<{ options: CascaderOption[] }>('/storage/cascader-options');
  return response.data.options;
};

export const fetchStorageAutoMatch = async (params: StorageAutoMatchPayload) => {
  const response = await apiClient.get<StorageAutoMatchResponse>('/storage/auto-match', { params });
  return response.data;
};

export const fetchLayerCapacity = async (
  layerId: string,
  params?: Pick<StorageAutoMatchPayload, 'widthX' | 'spanY' | 'heightZ'>,
) => {
  const response = await apiClient.get(`/storage/layers/${layerId}/capacity`, { params });
  return response.data;
};

export const fetchBoxArchives = async (boxId: string, params: { page?: number; pageSize?: number }) => {
  const response = await apiClient.get<BoxArchiveListResponse>(`/storage/boxes/${boxId}/archives`, { params });
  return response.data;
};

export const useStorageTree = () =>
  useQuery({
    queryKey: ['storage-tree'],
    queryFn: fetchStorageTree,
  });

export const useStorageCascaderOptions = () =>
  useQuery({
    queryKey: ['storage-cascader-options'],
    queryFn: fetchStorageCascaderOptions,
  });

export const useBoxArchives = (boxId?: string, page = 1) =>
  useQuery({
    queryKey: ['storage-box-archives', boxId, page],
    queryFn: () => fetchBoxArchives(boxId!, { page, pageSize: 10 }),
    enabled: Boolean(boxId),
  });

export const useStorageMutations = () => {
  const queryClient = useQueryClient();
  const invalidate = () => {
    queryClient.invalidateQueries({ queryKey: ['storage-tree'] });
    queryClient.invalidateQueries({ queryKey: ['storage-cascader-options'] });
  };

  const createRoom = useMutation({
    mutationFn: (payload: StorageRoomPayload) => apiClient.post('/storage/rooms', payload),
    onSuccess: invalidate,
  });

  const updateRoom = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<StorageRoomPayload> }) =>
      apiClient.put(`/storage/rooms/${id}`, payload),
    onSuccess: invalidate,
  });

  const deleteRoom = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/storage/rooms/${id}`),
    onSuccess: invalidate,
  });

  const createCabinet = useMutation({
    mutationFn: ({ roomId, payload }: { roomId: string; payload: StorageCabinetPayload }) =>
      apiClient.post(`/storage/rooms/${roomId}/cabinets`, payload),
    onSuccess: invalidate,
  });

  const updateCabinet = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<StorageCabinetPayload> }) =>
      apiClient.put(`/storage/cabinets/${id}`, payload),
    onSuccess: invalidate,
  });

  const deleteCabinet = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/storage/cabinets/${id}`),
    onSuccess: invalidate,
  });

  const createLayer = useMutation({
    mutationFn: ({ cabinetId, payload }: { cabinetId: string; payload: StorageLayerPayload }) =>
      apiClient.post(`/storage/cabinets/${cabinetId}/layers`, payload),
    onSuccess: invalidate,
  });

  const updateLayer = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<StorageLayerPayload> }) =>
      apiClient.put(`/storage/layers/${id}`, payload),
    onSuccess: invalidate,
  });

  const deleteLayer = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/storage/layers/${id}`),
    onSuccess: invalidate,
  });

  const createBox = useMutation({
    mutationFn: ({ layerId, payload }: { layerId: string; payload: StorageBoxPayload }) =>
      apiClient.post(`/storage/layers/${layerId}/boxes`, payload),
    onSuccess: invalidate,
  });

  const updateBox = useMutation({
    mutationFn: ({ id, payload }: { id: string; payload: Partial<StorageBoxPayload> }) =>
      apiClient.put(`/storage/boxes/${id}`, payload),
    onSuccess: invalidate,
  });

  const deleteBox = useMutation({
    mutationFn: (id: string) => apiClient.delete(`/storage/boxes/${id}`),
    onSuccess: invalidate,
  });

  return {
    createRoom,
    updateRoom,
    deleteRoom,
    createCabinet,
    updateCabinet,
    deleteCabinet,
    createLayer,
    updateLayer,
    deleteLayer,
    createBox,
    updateBox,
    deleteBox,
  };
};
