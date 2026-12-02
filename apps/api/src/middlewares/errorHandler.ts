import type { NextFunction, Request, Response } from 'express';
import { ZodError } from 'zod';
import { AppError } from '../utils/appError.js';
import { logger } from '../utils/logger.js';

export function errorHandler(
  err: unknown,
  req: Request,
  res: Response,
  _next: NextFunction,
): void {
  if (err instanceof AppError) {
    res.status(err.statusCode).json({
      erro: err.message,
      codigo: err.code,
      ...(err.details ? { detalhes: err.details } : {}),
    });
    return;
  }

  if (err instanceof ZodError) {
    res.status(400).json({
      erro: 'Dados inválidos na requisição',
      codigo: 'VALIDATION_ERROR',
      detalhes: err.flatten().fieldErrors,
    });
    return;
  }

  const mongooseErr = err as { code?: number; name?: string; message?: string };

  if (mongooseErr?.code === 11000) {
    res.status(409).json({
      erro: 'Registro duplicado',
      codigo: 'DUPLICATE_KEY',
    });
    return;
  }

  if (mongooseErr?.name === 'CastError') {
    res.status(400).json({
      erro: 'Identificador inválido',
      codigo: 'INVALID_ID',
    });
    return;
  }

  logger.error('Erro interno não tratado', {
    method: req.method,
    path: req.originalUrl,
    error: err instanceof Error ? err.message : String(err),
  });

  res.status(500).json({
    erro: 'Erro interno do servidor',
    codigo: 'INTERNAL_SERVER_ERROR',
  });
}
