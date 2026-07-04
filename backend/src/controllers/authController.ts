import type { Request, Response } from 'express';
import { loginSchema } from '../schemas/authSchema.js';
import * as authService from '../services/authService.js';
import * as auditLogService from '../services/auditLogService.js';

export const login = async (req: Request, res: Response) => {
  const payload = loginSchema.parse(req.body);
  const result = await authService.login(payload);
  await auditLogService.record({
    action: 'AUTH_LOGIN',
    targetType: 'USER',
    targetId: result.user.id,
    actorId: result.user.id,
    metadata: {
      username: result.user.username,
      roles: result.user.roles,
    },
    request: req,
  });
  res.json(result);
};

export const profile = async (req: Request, res: Response) => {
  res.json(req.user);
};

