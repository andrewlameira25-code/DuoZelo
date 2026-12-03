import mongoose from 'mongoose';
import type { CreateAccountInput, UpdateAccountInput } from '@duozelo/shared';
import { AppError } from '../../utils/appError.js';
import { AccountModel } from './account.model.js';
import { recordAudit } from '../audit/audit.model.js';
import { evaluateCouplePlan, FREE_PLAN_LIMITS } from '../billing/planGuard.js';

interface PopulatedAccount {
  _id: mongoose.Types.ObjectId;
  coupleId: mongoose.Types.ObjectId;
  donoId: { _id: mongoose.Types.ObjectId; nome: string };
  nome: string;
  tipo: string;
  saldoInicial: number;
  saldoAtual: number;
  visibilidade: 'privada' | 'agregada' | 'compartilhada';
  cor: string;
  ativa: boolean;
}

export async function listAccounts(coupleId: string, userId: string) {
  // RN06: conta privada só é visível para o próprio dono
  const accounts = await AccountModel.find({
    coupleId,
    ativa: true,
    $or: [{ visibilidade: { $in: ['compartilhada', 'agregada'] } }, { donoId: userId }],
  })
    .populate('donoId', 'nome')
    .sort({ createdAt: 1 })
    .lean<PopulatedAccount[]>();

  const items = accounts.map((acc) => {
    const isOwner = acc.donoId._id.toString() === userId;
    return {
      id: acc._id.toString(),
      nome: acc.nome,
      tipo: acc.tipo,
      saldoInicial: acc.saldoInicial,
      saldoAtual: acc.saldoAtual,
      visibilidade: acc.visibilidade,
      cor: acc.cor,
      donoId: acc.donoId._id.toString(),
      donoNome: acc.donoId.nome,
      isOwner,
      podeVerExtrato: acc.visibilidade === 'compartilhada' || isOwner,
    };
  });

  const saldoConsolidado = items.reduce((sum, acc) => sum + acc.saldoAtual, 0);

  return {
    saldoConsolidado,
    contas: items,
  };
}

export async function createAccount(
  coupleId: string,
  userId: string,
  input: CreateAccountInput,
  meta: { ip?: string; ua?: string },
) {
  const plan = await evaluateCouplePlan(coupleId);
  if (!plan.isPremiumAccess) {
    const activeCount = await AccountModel.countDocuments({ coupleId, ativa: true });
    if (activeCount >= FREE_PLAN_LIMITS.maxAccounts) {
      throw new AppError(
        `O Plano Free permite até ${FREE_PLAN_LIMITS.maxAccounts} contas bancárias. Ative o Casal Premium para contas ilimitadas.`,
        402,
        'PREMIUM_REQUIRED',
      );
    }
  }

  const created = await AccountModel.create({
    coupleId,
    donoId: userId,
    nome: input.nome,
    tipo: input.tipo,
    saldoInicial: input.saldoInicial,
    saldoAtual: input.saldoInicial,
    visibilidade: input.visibilidade,
    cor: input.cor ?? '#047857',
  });

  await recordAudit({
    coupleId,
    userId,
    entidade: 'Account',
    entidadeId: created._id.toString(),
    acao: 'create',
    diff: { nome: input.nome, tipo: input.tipo, visibilidade: input.visibilidade },
    ip: meta.ip,
    ua: meta.ua,
  });

  return {
    id: created._id.toString(),
    nome: created.nome,
    tipo: created.tipo,
    saldoInicial: created.saldoInicial,
    saldoAtual: created.saldoAtual,
    visibilidade: created.visibilidade,
    cor: created.cor,
    donoId: userId,
    isOwner: true,
    podeVerExtrato: true,
  };
}

export async function updateAccount(
  coupleId: string,
  accountId: string,
  userId: string,
  input: UpdateAccountInput,
  meta: { ip?: string; ua?: string },
) {
  if (!mongoose.isValidObjectId(accountId)) {
    throw new AppError('ID de conta inválido', 400, 'INVALID_ACCOUNT_ID');
  }

  const account = await AccountModel.findOne({ _id: accountId, coupleId, ativa: true });
  if (!account) {
    throw new AppError('Conta não encontrada', 404, 'ACCOUNT_NOT_FOUND');
  }

  if (account.donoId.toString() !== userId && account.visibilidade !== 'compartilhada') {
    throw new AppError('Apenas o dono pode editar esta conta', 403, 'FORBIDDEN_ACCOUNT');
  }

  if (input.nome !== undefined) account.nome = input.nome;
  if (input.tipo !== undefined) account.tipo = input.tipo;
  if (input.visibilidade !== undefined) account.visibilidade = input.visibilidade;
  if (input.cor !== undefined) account.cor = input.cor;
  await account.save();

  await recordAudit({
    coupleId,
    userId,
    entidade: 'Account',
    entidadeId: accountId,
    acao: 'update',
    diff: input as Record<string, unknown>,
    ip: meta.ip,
    ua: meta.ua,
  });

  return {
    id: account._id.toString(),
    nome: account.nome,
    tipo: account.tipo,
    saldoAtual: account.saldoAtual,
    visibilidade: account.visibilidade,
    cor: account.cor,
  };
}

export async function archiveAccount(
  coupleId: string,
  accountId: string,
  userId: string,
  meta: { ip?: string; ua?: string },
) {
  if (!mongoose.isValidObjectId(accountId)) {
    throw new AppError('ID de conta inválido', 400, 'INVALID_ACCOUNT_ID');
  }

  const account = await AccountModel.findOne({ _id: accountId, coupleId, ativa: true });
  if (!account) {
    throw new AppError('Conta não encontrada', 404, 'ACCOUNT_NOT_FOUND');
  }

  if (account.donoId.toString() !== userId) {
    throw new AppError('Apenas o dono pode arquivar esta conta', 403, 'FORBIDDEN_ACCOUNT');
  }

  account.ativa = false;
  await account.save();

  await recordAudit({
    coupleId,
    userId,
    entidade: 'Account',
    entidadeId: accountId,
    acao: 'delete',
    diff: { ativa: false },
    ip: meta.ip,
    ua: meta.ua,
  });
}
