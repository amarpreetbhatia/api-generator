import { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { logger } from '../utils/logger';

export class AppError extends Error {
  status: number;
  code: string;
  details?: unknown;
  constructor(message: string, status = 500, code = 'internal_error', details?: unknown) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

export function errorHandler(err: unknown, req: Request, res: Response, _next: NextFunction): void {
  const requestId = (req as any).requestId;
  if (err instanceof AppError) {
    logger.error({ err, requestId }, 'AppError');
    res.status(err.status).json({ error: { code: err.code, message: err.message, details: err.details, requestId } });
    return;
  }
  if (err instanceof ZodError) {
    logger.warn({ err, requestId }, 'ValidationError');
    res.status(400).json({ error: { code: 'validation_error', message: 'Invalid request', details: err.flatten(), requestId } });
    return;
  }
  logger.error({ err, requestId }, 'UnhandledError');
  res.status(500).json({ error: { code: 'internal_error', message: 'Something went wrong', requestId } });
}


