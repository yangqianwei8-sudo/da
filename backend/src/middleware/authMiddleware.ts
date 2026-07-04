import type { NextFunction, Request, Response } from 'express';
import { verifyAccessToken } from '../utils/token.js';
import * as userService from '../services/userService.js';
import { HttpError } from '../utils/httpError.js';
import type { RoleName } from '../types/user.js';

export const authenticate = async (req: Request, _res: Response, next: NextFunction) => {
  try {
    const authHeader = req.headers.authorization;
    if (!authHeader?.startsWith('Bearer ')) {
      throw new HttpError(401, 'Unauthorized');
    }

    const token = authHeader.slice(7);
    const payload = verifyAccessToken(token);
    const user = await userService.findUserById(payload.sub);

    if (!user) {
      throw new HttpError(401, 'Unauthorized');
    }

    req.user = user;
    next();
  } catch (error) {
    if (error instanceof HttpError) {
      return next(error);
    }
    return next(new HttpError(401, 'Unauthorized'));
  }
};

export const authorize =
  (roles: RoleName[] = []) =>
  (req: Request, _res: Response, next: NextFunction) => {
    if (!req.user) {
      return next(new HttpError(401, 'Unauthorized'));
    }

    if (roles.length === 0) {
      return next();
    }

    const hasRole = req.user.roles.some((role) => roles.includes(role));
    if (!hasRole) {
      return next(new HttpError(403, 'Forbidden'));
    }

    return next();
  };

