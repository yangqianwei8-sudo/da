import * as categoryRepository from '../repositories/categoryRepository.js';
import type { ArchiveCategoryInput } from '../schemas/archiveCategorySchema.js';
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

export const listCategories = async ({ pagination }: ListParams) => {
  const { items, total } = await categoryRepository.findMany(pagination);
  return {
    items,
    total,
    page: pagination.skip / pagination.take + 1,
    pageSize: pagination.take,
  };
};

export const getCategoryById = async (id: string) => {
  const category = await categoryRepository.findById(id);
  if (!category) {
    throw new HttpError(404, 'Archive category not found');
  }
  return category;
};

export const createCategory = async (payload: ArchiveCategoryInput) => {
  const category = await categoryRepository.create({
    name: payload.name,
    code: payload.code,
    description: payload.description,
    parent: payload.parentId ? { connect: { id: payload.parentId } } : undefined,
  });

  return category;
};

export const updateCategory = async (id: string, payload: Partial<ArchiveCategoryInput>) => {
  await getCategoryById(id);
  const { parentId, ...rest } = payload;
  const category = await categoryRepository.update(id, {
    ...rest,
    parent:
      parentId === undefined
        ? undefined
        : parentId === null
          ? { disconnect: true }
          : { connect: { id: parentId } },
  });

  return category;
};

export const deleteCategory = async (id: string) => {
  const category = await getCategoryById(id);
  await categoryRepository.remove(id);
  return category;
};

