import type { Request, Response } from 'express';
import { archiveCategorySchema } from '../schemas/archiveCategorySchema.js';
import * as categoryService from '../services/categoryService.js';
import * as auditLogService from '../services/auditLogService.js';
import { parsePaginationQuery } from '../schemas/paginationSchema.js';

export const listCategories = async (req: Request, res: Response) => {
  const pagination = parsePaginationQuery(req.query);
  const result = await categoryService.listCategories({ pagination });
  res.json(result);
};

export const getCategoryById = async (req: Request, res: Response) => {
  const category = await categoryService.getCategoryById(req.params.id);
  res.json(category);
};

export const createCategory = async (req: Request, res: Response) => {
  const payload = archiveCategorySchema.parse(req.body);
  const category = await categoryService.createCategory(payload);
  await auditLogService.record({
    action: 'CATEGORY_CREATE',
    targetType: 'ARCHIVE_CATEGORY',
    targetId: category.id,
    actorId: req.user?.id,
    metadata: {
      code: category.code,
      name: category.name,
    },
    request: req,
  });
  res.status(201).json(category);
};

export const updateCategory = async (req: Request, res: Response) => {
  const payload = archiveCategorySchema.partial().parse(req.body);
  const category = await categoryService.updateCategory(req.params.id, payload);
  await auditLogService.record({
    action: 'CATEGORY_UPDATE',
    targetType: 'ARCHIVE_CATEGORY',
    targetId: category.id,
    actorId: req.user?.id,
    metadata: {
      code: category.code,
      name: category.name,
      changes: payload,
    },
    request: req,
  });
  res.json(category);
};

export const deleteCategory = async (req: Request, res: Response) => {
  const category = await categoryService.deleteCategory(req.params.id);
  await auditLogService.record({
    action: 'CATEGORY_DELETE',
    targetType: 'ARCHIVE_CATEGORY',
    targetId: category?.id ?? req.params.id,
    actorId: req.user?.id,
    metadata: category
      ? {
          code: category.code,
          name: category.name,
        }
      : undefined,
    request: req,
  });
  res.status(204).send();
};

