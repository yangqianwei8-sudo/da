import { useQuery } from '@tanstack/react-query';
import apiClient from './apiClient';
import type {
  BorrowFilters,
  BorrowListResponse,
  BorrowRecord,
  BorrowRequestPayload,
  BorrowReviewPayload,
  BorrowReturnPayload,
} from '../types/borrow';

export const fetchBorrowRecords = async (params: BorrowFilters) => {
  const { status, ...rest } = params;
  const query = {
    ...rest,
    status: status?.join(','),
  };
  const response = await apiClient.get<BorrowListResponse>('/borrows', { params: query });
  return response.data;
};

export const useBorrowList = (params: BorrowFilters) =>
  useQuery({
    queryKey: ['borrows', params],
    queryFn: () => fetchBorrowRecords(params),
    keepPreviousData: true,
  });

export const getBorrowRecord = async (id: string) => {
  const response = await apiClient.get<BorrowRecord>(`/borrows/${id}`);
  return response.data;
};

export const submitBorrowRequest = async (payload: BorrowRequestPayload) => {
  const response = await apiClient.post<BorrowRecord>('/borrows', payload);
  return response.data;
};

export const approveBorrowRequest = async (id: string, payload: BorrowReviewPayload) => {
  const response = await apiClient.post<BorrowRecord>(`/borrows/${id}/approve`, payload);
  return response.data;
};

export const markBorrowReturned = async (id: string, payload: BorrowReturnPayload) => {
  const response = await apiClient.post<BorrowRecord>(`/borrows/${id}/return`, payload);
  return response.data;
};

export const cancelBorrowRequest = async (id: string) => {
  const response = await apiClient.post<BorrowRecord>(`/borrows/${id}/cancel`);
  return response.data;
};

