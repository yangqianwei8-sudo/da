import { useQuery } from '@tanstack/react-query';
import apiClient from './apiClient';
import type { CategoryListResponse } from '../types/category';

type CategoryQueryParams = {
  page?: number;
  pageSize?: number;
};

export const fetchCategories = async (params: CategoryQueryParams) => {
  const response = await apiClient.get<CategoryListResponse>('/categories', { params });
  return response.data;
};

export const useCategoryList = (params: CategoryQueryParams) =>
  useQuery({
    queryKey: ['categories', params],
    queryFn: () => fetchCategories(params),
    keepPreviousData: true,
  });

