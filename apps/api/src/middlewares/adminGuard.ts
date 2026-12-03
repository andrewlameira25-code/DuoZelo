import type { NextFunction, Request, Response } from 'express';
import { env } from '../config/env.js';
import { AppError } from '../utils/appError.js';

export function isAdminEmail(email?: string): boolean {
  if (!email) return false;
  return env.adminEmails.includes(email.trim().toLowerCase());
}

export function adminGuard(req: Request, _res: Response, next: NextFunction): void {
  if (!req.user) {
    throw new AppError('Autenticação obrigatória', 401, 'UNAUTHORIZED');
  }

  if (!isAdminEmail(req.user.email)) {
    throw new AppError(
      'Acesso restrito aos administradores do DuoZelo',
      403,
      'ADMIN_FORBIDDEN',
    );
  }

  next();
}
