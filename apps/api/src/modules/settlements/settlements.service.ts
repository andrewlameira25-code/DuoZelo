import mongoose from 'mongoose';
import {
  calcularAcertoMensal,
  type ModeloDivisao,
  type SettleInput,
} from '@duozelo/shared';
import { AppError } from '../../utils/appError.js';
import { CoupleModel } from '../couples/couple.model.js';
import { CoupleUserModel } from '../couples/coupleUser.model.js';
import { TransactionModel } from '../transactions/transaction.model.js';
import { SettlementModel } from './settlement.model.js';
import { recordAudit } from '../audit/audit.model.js';
import { currentCompetencia } from '../transactions/transactions.service.js';

export async function getSettlementSummary(coupleId: string, competenciaParam?: string) {
  const competencia =
    competenciaParam && /^\d{4}-\d{2}$/.test(competenciaParam)
      ? competenciaParam
      : currentCompetencia();

  const couple = await CoupleModel.findById(coupleId).lean<{
    modeloDivisao: ModeloDivisao;
  } | null>();

  if (!couple) {
    throw new AppError('Espaço não encontrado', 404, 'COUPLE_NOT_FOUND');
  }

  const membersRaw = await CoupleUserModel.find({ coupleId, papel: 'titular', ativo: true })
    .populate('userId', 'nome rendaMensal')
    .sort({ entrouEm: 1 })
    .lean<
      Array<{
        cotaPercentual: number;
        userId: { _id: mongoose.Types.ObjectId; nome: string; rendaMensal?: number };
      }>
    >();

  const membros = membersRaw.map((m) => ({
    userId: m.userId._id.toString(),
    nome: m.userId.nome,
    rendaMensal: m.userId.rendaMensal ?? 0,
    cotaPercentual: m.cotaPercentual,
  }));

  // Apenas despesas comuns compartilhadas entram no rateio (RN06)
  const despesasComunsRaw = await TransactionModel.find({
    coupleId,
    competencia,
    tipo: 'despesa',
    escopo: 'comum',
    visibilidade: 'compartilhada',
    deletedAt: { $exists: false },
  })
    .select('valor pagadorId')
    .lean<Array<{ valor: number; pagadorId: mongoose.Types.ObjectId }>>();

  const acertosPagosRaw = await SettlementModel.find({
    coupleId,
    competencia,
    status: 'pago',
  })
    .populate('deUserId', 'nome')
    .populate('paraUserId', 'nome')
    .sort({ pagoEm: -1 })
    .lean<
      Array<{
        _id: mongoose.Types.ObjectId;
        deUserId: { _id: mongoose.Types.ObjectId; nome: string };
        paraUserId: { _id: mongoose.Types.ObjectId; nome: string };
        valor: number;
        competencia: string;
        observacao: string;
        pagoEm: Date;
      }>
    >();

  const calculo = calcularAcertoMensal({
    modeloDivisao: couple.modeloDivisao,
    membros,
    despesasComuns: despesasComunsRaw.map((d) => ({
      valor: d.valor,
      pagadorId: d.pagadorId.toString(),
    })),
    acertosJaPagos: acertosPagosRaw.map((a) => ({
      deUserId: a.deUserId._id.toString(),
      paraUserId: a.paraUserId._id.toString(),
      valor: a.valor,
    })),
  });

  return {
    competencia,
    ...calculo,
    historicoAcertos: acertosPagosRaw.map((a) => ({
      id: a._id.toString(),
      deNome: a.deUserId.nome,
      paraNome: a.paraUserId.nome,
      valor: a.valor,
      competencia: a.competencia,
      observacao: a.observacao,
      pagoEm: a.pagoEm,
    })),
  };
}

export async function createSettlement(
  coupleId: string,
  userId: string,
  input: SettleInput,
  meta: { ip?: string; ua?: string },
) {
  if (input.deUserId === input.paraUserId) {
    throw new AppError('Pagador e recebedor devem ser diferentes', 400, 'INVALID_SETTLEMENT');
  }

  const created = await SettlementModel.create({
    coupleId,
    deUserId: input.deUserId,
    paraUserId: input.paraUserId,
    valor: input.valor,
    competencia: input.competencia,
    observacao: input.observacao ?? '',
    status: 'pago',
    pagoEm: new Date(),
  });

  await recordAudit({
    coupleId,
    userId,
    entidade: 'Settlement',
    entidadeId: created._id.toString(),
    acao: 'create',
    diff: { valor: input.valor, competencia: input.competencia },
    ip: meta.ip,
    ua: meta.ua,
  });

  return getSettlementSummary(coupleId, input.competencia);
}
