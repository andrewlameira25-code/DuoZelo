import mongoose from 'mongoose';
import type { CreateRecurringInput } from '@duozelo/shared';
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
    contaNome: r.contaId?.nome ?? null,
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
