import type { NextFunction, Request, Response } from 'express';
import { AppError } from '../../utils/appError.js';
import { CoupleModel } from '../couples/couple.model.js';

export const FREE_PLAN_LIMITS = {
  maxAccounts: 2,
  maxCards: 1,
  maxBudgetsPerMonth: 3,
  maxActiveGoals: 1,
  allowedSplitModels: ['junto', '50-50'] as const,
};

export interface CouplePlanEvaluation {
  statusEfetivo: 'premium' | 'trial' | 'free';
  isPremiumAccess: boolean;
  vitalicio: boolean;
  diasRestantesTrial: number;
  planoExpiraEm: string | null;
  trialExpiraEm: string | null;
}

export async function evaluateCouplePlan(coupleId: string): Promise<CouplePlanEvaluation> {
  const couple = await CoupleModel.findById(coupleId)
    .select('plano planoExpiraEm trialExpiraEm planoVitalicio')
    .lean<{
      plano?: 'free' | 'premium';
      planoExpiraEm?: Date;
      trialExpiraEm?: Date;
      planoVitalicio?: boolean;
    } | null>();

  if (!couple) {
    throw new AppError('Espaço não encontrado', 404, 'COUPLE_NOT_FOUND');
  }

  const now = Date.now();
  const vitalicio = Boolean(couple.planoVitalicio);
  const expiraMs = couple.planoExpiraEm ? new Date(couple.planoExpiraEm).getTime() : 0;
  const trialMs = couple.trialExpiraEm ? new Date(couple.trialExpiraEm).getTime() : 0;

  const isPaidPremium =
    vitalicio || (couple.plano === 'premium' && (!couple.planoExpiraEm || expiraMs > now));
  const isTrialActive = !isPaidPremium && trialMs > now;
  const diasRestantesTrial = isTrialActive
    ? Math.max(1, Math.ceil((trialMs - now) / (24 * 60 * 60 * 1000)))
    : 0;

  const statusEfetivo: 'premium' | 'trial' | 'free' = isPaidPremium
    ? 'premium'
    : isTrialActive
      ? 'trial'
      : 'free';

  return {
    statusEfetivo,
    isPremiumAccess: isPaidPremium || isTrialActive,
    vitalicio,
    diasRestantesTrial,
    planoExpiraEm: couple.planoExpiraEm ? couple.planoExpiraEm.toISOString() : null,
    trialExpiraEm: couple.trialExpiraEm ? couple.trialExpiraEm.toISOString() : null,
  };
}

export async function assertPremiumAccess(coupleId: string, featureLabel: string): Promise<void> {
  const plan = await evaluateCouplePlan(coupleId);
  if (!plan.isPremiumAccess) {
    throw new AppError(
      `${featureLabel} faz parte do Casal Premium. Ative em Contas & Casal (uma assinatura para os dois titulares).`,
      402,
      'PREMIUM_REQUIRED',
    );
  }
}

export function requirePremium(featureLabel: string) {
  return async (req: Request, _res: Response, next: NextFunction): Promise<void> => {
    if (!req.coupleId) {
      throw new AppError('Espaço não identificado', 400, 'INVALID_COUPLE_ID');
    }
    await assertPremiumAccess(req.coupleId, featureLabel);
    next();
  };
}
