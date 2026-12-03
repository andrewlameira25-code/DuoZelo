import mongoose from 'mongoose';
import {
  compararEstrategiasDividas,
  type CreateDebtInput,
  type UpdateDebtInput,
} from '@duozelo/shared';
import { AppError } from '../../utils/appError.js';
import { DebtModel } from './debt.model.js';

export async function listDebtsWithSimulation(coupleId: string, extraMensal = 0) {
  const debts = await DebtModel.find({ coupleId, ativa: true })
    .sort({ jurosAm: -1, saldo: 1 })
    .lean<
      Array<{
        _id: mongoose.Types.ObjectId;
        credor: string;
        saldo: number;
        jurosAm: number;
        parcelaMinima: number;
        parcelasRestantes?: number;
        estrategia: string;
      }>
    >();

  const items = debts.map((d) => ({
    id: d._id.toString(),
    credor: d.credor,
    saldo: d.saldo,
    jurosAm: d.jurosAm,
    parcelaMinima: d.parcelaMinima,
    parcelasRestantes: d.parcelasRestantes ?? null,
    estrategia: d.estrategia,
  }));

  const simulacao = compararEstrategiasDividas(
    items.map((i) => ({
      id: i.id,
      credor: i.credor,
      saldo: i.saldo,
      jurosAm: i.jurosAm,
      parcelaMinima: i.parcelaMinima,
    })),
    extraMensal,
  );

  return {
    totalDividas: items.reduce((s, i) => s + i.saldo, 0),
    alertaRotativo: items.some((i) => i.jurosAm >= 8),
    dividas: items,
    simulacao,
  };
}

export async function createDebt(coupleId: string, input: CreateDebtInput) {
  const created = await DebtModel.create({
    coupleId,
    credor: input.credor,
    saldo: input.saldo,
    jurosAm: input.jurosAm,
    parcelaMinima: input.parcelaMinima,
    parcelasRestantes: input.parcelasRestantes,
    estrategia: input.estrategia,
  });
  return { id: created._id.toString() };
}

export async function updateDebt(
  coupleId: string,
  debtId: string,
  input: UpdateDebtInput,
) {
  if (!mongoose.isValidObjectId(debtId)) {
    throw new AppError('ID de dívida inválido', 400, 'INVALID_DEBT_ID');
  }
  const updated = await DebtModel.findOneAndUpdate(
    { _id: debtId, coupleId, ativa: true },
    { $set: input },
    { new: true },
  );
  if (!updated) throw new AppError('Dívida não encontrada', 404, 'DEBT_NOT_FOUND');
  return { id: updated._id.toString() };
}

export async function deleteDebt(coupleId: string, debtId: string) {
  if (!mongoose.isValidObjectId(debtId)) {
    throw new AppError('ID de dívida inválido', 400, 'INVALID_DEBT_ID');
  }
  await DebtModel.updateOne({ _id: debtId, coupleId }, { $set: { ativa: false } });
}
