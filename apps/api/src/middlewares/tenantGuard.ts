import type { NextFunction, Request, Response } from 'express';
import mongoose from 'mongoose';
import type { PapelCasal } from '@duozelo/shared';
import { CoupleUserModel } from '../modules/couples/coupleUser.model.js';
import { AppError } from '../utils/appError.js';

export async function tenantGuard(
  req: Request,
  _res: Response,
  next: NextFunction,
): Promise<void> {
  if (!req.user?.id) {
    throw new AppError('Autenticação obrigatória', 401, 'UNAUTHORIZED');
  }

  const rawCoupleId = req.params.coupleId;
  const coupleId = typeof rawCoupleId === 'string' ? rawCoupleId : undefined;
  if (!coupleId || !mongoose.isValidObjectId(coupleId)) {
    throw new AppError('coupleId inválido ou ausente', 400, 'INVALID_COUPLE_ID');
  }

  const vinculo = await CoupleUserModel.findOne({
    coupleId,
    userId: req.user.id,
    ativo: true,
  }).lean<{ papel: PapelCasal }>();

  if (!vinculo) {
    throw new AppError('Sem permissão para acessar este espaço', 403, 'FORBIDDEN_TENANT');
  }

  req.coupleId = coupleId;
  req.papel = vinculo.papel;
  next();
}

/**
 * Filtro obrigatório de privacidade granular (RN06).
 * Garante que registros privados jamais sejam expostos ao parceiro.
 */
export function buildVisibilityFilter(coupleId: string, userId: string) {
  return {
    coupleId,
    deletedAt: { $exists: false },
    $or: [{ visibilidade: 'compartilhada' }, { autorId: userId }],
  };
}
