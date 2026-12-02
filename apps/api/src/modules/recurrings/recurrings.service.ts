import mongoose from 'mongoose';
import type { CreateRecurringInput, UpdateRecurringInput } from '@duozelo/shared';
import { AppError } from '../../utils/appError.js';
import { RecurringModel } from './recurring.model.js';
import { AccountModel } from '../accounts/account.model.js';
import { createTransaction, currentCompetencia } from '../transactions/transactions.service.js';

export async function listRecurrings(coupleId: string) {
  const items = await RecurringModel.find({ coupleId, ativa: true })
    .populate('contaId', 'nome')
    .populate('categoriaId', 'nome')
    .sort({ dia: 1 })
    .lean<
      Array<{
        _id: mongoose.Types.ObjectId;
        descricao: string;
        tipo: 'receita' | 'despesa';
        escopo: string;
        valor: number;
        dia: number;
        ultimaCompetenciaGerada?: string;
        contaId?: { _id: mongoose.Types.ObjectId; nome: string } | null;
        categoriaId?: { _id: mongoose.Types.ObjectId; nome: string } | null;
      }>
    >();

  return items.map((r) => ({
    id: r._id.toString(),
    descricao: r.descricao,
    tipo: r.tipo,
    escopo: r.escopo,
    valor: r.valor,
    dia: r.dia,
    ultimaCompetenciaGerada: r.ultimaCompetenciaGerada ?? null,
    contaId: r.contaId?._id?.toString() ?? null,
    contaNome: r.contaId?.nome ?? null,
    categoriaId: r.categoriaId?._id?.toString() ?? null,
    categoriaNome: r.categoriaId?.nome ?? null,
  }));
}

export async function createRecurring(
  coupleId: string,
  userId: string,
  input: CreateRecurringInput,
) {
  if (!mongoose.isValidObjectId(input.contaId)) {
    throw new AppError('Conta inválida', 400, 'INVALID_ACCOUNT_ID');
  }

  const conta = await AccountModel.findOne({ _id: input.contaId, coupleId, ativa: true }).lean();
  if (!conta) {
    throw new AppError('Conta não encontrada', 404, 'ACCOUNT_NOT_FOUND');
  }

  const created = await RecurringModel.create({
    coupleId,
    autorId: userId,
    contaId: input.contaId,
    categoriaId: input.categoriaId && mongoose.isValidObjectId(input.categoriaId) ? input.categoriaId : undefined,
    descricao: input.descricao,
    tipo: input.tipo,
    escopo: input.escopo,
    valor: input.valor,
    dia: input.dia,
  });

  return { id: created._id.toString() };
}

export async function updateRecurring(
  coupleId: string,
  recurringId: string,
  input: UpdateRecurringInput,
) {
  if (!mongoose.isValidObjectId(recurringId)) {
    throw new AppError('ID inválido', 400, 'INVALID_RECURRING_ID');
  }

  const $set: Record<string, unknown> = {};
  const $unset: Record<string, 1> = {};

  if (input.descricao !== undefined) $set.descricao = input.descricao;
  if (input.tipo !== undefined) $set.tipo = input.tipo;
  if (input.escopo !== undefined) $set.escopo = input.escopo;
  if (input.valor !== undefined) $set.valor = input.valor;
  if (input.dia !== undefined) $set.dia = input.dia;
  if (input.contaId !== undefined) {
    if (!mongoose.isValidObjectId(input.contaId)) {
      throw new AppError('Conta inválida', 400, 'INVALID_ACCOUNT_ID');
    }
    const conta = await AccountModel.findOne({ _id: input.contaId, coupleId, ativa: true }).lean();
    if (!conta) {
      throw new AppError('Conta não encontrada', 404, 'ACCOUNT_NOT_FOUND');
    }
    $set.contaId = input.contaId;
  }
  if (input.categoriaId === null) {
    $unset.categoriaId = 1;
  } else if (input.categoriaId !== undefined) {
    if (!mongoose.isValidObjectId(input.categoriaId)) {
      throw new AppError('Categoria inválida', 400, 'INVALID_CATEGORY_ID');
    }
    $set.categoriaId = input.categoriaId;
  }

  const updateOp: Record<string, unknown> = {};
  if (Object.keys($set).length > 0) updateOp.$set = $set;
  if (Object.keys($unset).length > 0) updateOp.$unset = $unset;

  const updated = await RecurringModel.findOneAndUpdate(
    { _id: recurringId, coupleId, ativa: true },
    updateOp,
    { new: true },
  );

  if (!updated) {
    throw new AppError('Recorrência não encontrada', 404, 'RECURRING_NOT_FOUND');
  }

  return { id: updated._id.toString() };
}

export async function deleteRecurring(coupleId: string, recurringId: string) {
  if (!mongoose.isValidObjectId(recurringId)) {
    throw new AppError('ID inválido', 400, 'INVALID_RECURRING_ID');
  }
  await RecurringModel.updateOne({ _id: recurringId, coupleId }, { $set: { ativa: false } });
}

/**
 * Materializa de forma idempotente todas as recorrências pendentes da competência informada.
 */
export async function processRecurringsForMonth(
  coupleId: string,
  userId: string,
  competenciaParam: string | undefined,
  meta: { ip?: string; ua?: string },
) {
  const competencia =
    competenciaParam && /^\d{4}-\d{2}$/.test(competenciaParam)
      ? competenciaParam
      : currentCompetencia();

  const pendentes = await RecurringModel.find({
    coupleId,
    ativa: true,
    ultimaCompetenciaGerada: { $ne: competencia },
  });

  let gerados = 0;

  for (const rec of pendentes) {
    const dayStr = String(rec.dia).padStart(2, '0');
    const dataIso = `${competencia}-${dayStr}`;

    await createTransaction(
      coupleId,
      userId,
      {
        tipo: rec.tipo as 'receita' | 'despesa',
        contaId: rec.contaId.toString(),
        categoriaId: rec.categoriaId?.toString(),
        escopo: rec.escopo as 'comum' | 'individual' | 'reembolso',
        valor: rec.valor,
        data: dataIso,
        descricao: `${rec.descricao} (Fixa)`,
      },
      meta,
    );

    rec.ultimaCompetenciaGerada = competencia;
    await rec.save();
    gerados += 1;
  }

  return { competencia, gerados };
}
