import { useQuery } from '@tanstack/react-query';
import apiClient from './apiClient';
import type { Project, ProjectListResponse } from '../types/project';

type ProjectQueryParams = {
  page?: number;
  pageSize?: number;
};

export const fetchProjects = async (params: ProjectQueryParams) => {
  const response = await apiClient.get<ProjectListResponse>('/projects', { params });
  return response.data;
};

export const fetchProjectById = async (id: string) => {
  const response = await apiClient.get<Project>(`/projects/${id}`);
  return response.data;
};

export const useProjectList = (params: ProjectQueryParams) =>
  useQuery({
    queryKey: ['projects', params],
    queryFn: () => fetchProjects(params),
    keepPreviousData: true,
  });

