import * as projectRepository from '../repositories/projectRepository.js';
import type { ProjectInput } from '../schemas/projectSchema.js';
import { HttpError } from '../utils/httpError.js';

type Pagination = {
  skip: number;
  take: number;
  orderBy?: string;
  orderDirection?: 'asc' | 'desc';
};

type ListParams = {
  pagination: Pagination;
};

export const listProjects = async ({ pagination }: ListParams) => {
  const { items, total } = await projectRepository.findMany(pagination);
  return {
    items,
    total,
    page: pagination.skip / pagination.take + 1,
    pageSize: pagination.take,
  };
};

export const getProjectById = async (id: string) => {
  const project = await projectRepository.findById(id);
  if (!project) {
    throw new HttpError(404, 'Project not found');
  }
  return project;
};

export const createProject = async (payload: ProjectInput) => {
  const project = await projectRepository.create({
    code: payload.code,
    name: payload.name,
    description: payload.description,
    startDate: payload.startDate,
    endDate: payload.endDate,
    status: payload.status,
    orgUnit: payload.orgUnitId ? { connect: { id: payload.orgUnitId } } : undefined,
  });

  return project;
};

export const updateProject = async (id: string, payload: Partial<ProjectInput>) => {
  await getProjectById(id);
  const { orgUnitId, ...rest } = payload;
  const project = await projectRepository.update(id, {
    ...rest,
    orgUnit:
      orgUnitId === undefined
        ? undefined
        : orgUnitId === null
          ? { disconnect: true }
          : { connect: { id: orgUnitId } },
  });

  return project;
};

export const deleteProject = async (id: string) => {
  const project = await getProjectById(id);
  await projectRepository.remove(id);
  return project;
};

