import type { Request, Response } from 'express';
import { projectSchema } from '../schemas/projectSchema.js';
import * as projectService from '../services/projectService.js';
import * as auditLogService from '../services/auditLogService.js';
import { parsePaginationQuery } from '../schemas/paginationSchema.js';

export const listProjects = async (req: Request, res: Response) => {
  const pagination = parsePaginationQuery(req.query);
  const result = await projectService.listProjects({ pagination });
  res.json(result);
};

export const getProjectById = async (req: Request, res: Response) => {
  const project = await projectService.getProjectById(req.params.id);
  res.json(project);
};

export const createProject = async (req: Request, res: Response) => {
  const payload = projectSchema.parse(req.body);
  const project = await projectService.createProject(payload);
  await auditLogService.record({
    action: 'PROJECT_CREATE',
    targetType: 'PROJECT',
    targetId: project.id,
    actorId: req.user?.id,
    metadata: {
      code: project.code,
      name: project.name,
    },
    request: req,
  });
  res.status(201).json(project);
};

export const updateProject = async (req: Request, res: Response) => {
  const payload = projectSchema.partial().parse(req.body);
  const project = await projectService.updateProject(req.params.id, payload);
  await auditLogService.record({
    action: 'PROJECT_UPDATE',
    targetType: 'PROJECT',
    targetId: project.id,
    actorId: req.user?.id,
    metadata: {
      code: project.code,
      name: project.name,
      changes: payload,
    },
    request: req,
  });
  res.json(project);
};

export const deleteProject = async (req: Request, res: Response) => {
  const project = await projectService.deleteProject(req.params.id);
  await auditLogService.record({
    action: 'PROJECT_DELETE',
    targetType: 'PROJECT',
    targetId: project?.id ?? req.params.id,
    actorId: req.user?.id,
    metadata: project
      ? {
          code: project.code,
          name: project.name,
        }
      : undefined,
    request: req,
  });
  res.status(204).send();
};

