import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { logger } from '../utils/logger.js';
import { HttpError } from '../utils/httpError.js';

export const notFoundHandler = (_req: Request, _res: Response, next: NextFunction) => {
  next(new HttpError(404, 'Resource not found'));
};

export const errorHandler = (
  error: unknown,
  _req: Request,
  res: Response,
  _next: NextFunction,
) => {
  if (error instanceof ZodError) {
    const response = {
      message: 'Validation failed',
      errors: error.errors,
    };
    return res.status(422).json(response);
  }

  if (error instanceof HttpError) {
    if (error.status >= 500) {
      logger.error({ err: error }, 'Internal server error');
    } else {
      logger.warn({ err: error }, 'Client error');
    }

    return res.status(error.status).json({
      message: error.message,
      details: error.details,
    });
  }

  logger.error({ err: error }, 'Unhandled error');
  return res.status(500).json({
    message: 'Internal server error',
  });
};

