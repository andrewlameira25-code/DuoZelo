import mongoose from 'mongoose';
import type { UpsertBudgetInput } from '@duozelo/shared';
import { AppError } from '../../utils/appError.js';
import { buildVisibilityFilter } from '../../middlewares/tenantGuard.js';
import { BudgetModel } from './budget.model.js';
import { TransactionModel } from '../transactions/transaction.model.js';
import { currentCompetencia } from '../transactions/transactions.service.js';
import { evaluateCouplePlan, FREE_PLAN_LIMITS } from '../billing/planGuard.js';

function getDaysRemainingInMonth(mes: string): number {
  const [y, m] = mes.split('-').map(Number);
  const now = new Date();
  const totalDays = new Date(Date.UTC(y, m, 0)).getUTCDate();
  if (now.getUTCFullYear() === y && now.getUTCMonth() + 1 === m) {
    return Math.max(1, totalDays - now.getUTCDate() + 1);
  }
  return totalDays;
}

export async function listBudgets(coupleId: string, userId: string, mesParam?: string) {
  const mes =
    mesParam && /^\d{4}-\d{2}$/.test(mesParam) ? mesParam : currentCompetencia();

  const budgets = await BudgetModel.find({ coupleId, mes })
    .populate('categoriaId', 'nome icone')
    .lean<
      Array<{
        _id: mongoose.Types.ObjectId;
        mes: string;
        teto: number;
        categoriaId: { _id: mongoose.Types.ObjectId; nome: string; icone: string } | null;
      }>
    >();

  const gastos = await TransactionModel.find({
    ...buildVisibilityFilter(coupleId, userId),
    competencia: mes,
    tipo: 'despesa',
  })
    .select('valor categoriaId')
    .lean<Array<{ valor: number; categoriaId?: mongoose.Types.ObjectId }>>();

  const gastoPorCategoria = new Map<string, number>();
  for (const tx of gastos) {
    if (!tx.categoriaId) continue;
    const key = tx.categoriaId.toString();
    gastoPorCategoria.set(key, (gastoPorCategoria.get(key) ?? 0) + tx.valor);
  }

  const diasRestantes = getDaysRemainingInMonth(mes);

  const items = budgets
    .filter((b) => b.categoriaId)
    .map((b) => {
      const catId = b.categoriaId!._id.toString();
      const gasto = gastoPorCategoria.get(catId) ?? 0;
      const restante = b.teto - gasto;
      const percentual = Math.round((gasto / b.teto) * 1000) / 10;
      const semaforo: 'verde' | 'amarelo' | 'laranja' | 'vermelho' =
        percentual >= 100
          ? 'vermelho'
          : percentual >= 80
            ? 'laranja'
            : percentual >= 50
              ? 'amarelo'
              : 'verde';

      return {
        id: b._id.toString(),
        mes: b.mes,
        categoriaId: catId,
        categoriaNome: b.categoriaId!.nome,
        teto: b.teto,
        gasto,
        restante,
        percentual,
        semaforo,
        valorDiarioDisponivel: restante > 0 ? Math.floor(restante / diasRestantes) : 0,
      };
    });

  return {
    mes,
    diasRestantes,
    totalTeto: items.reduce((s, i) => s + i.teto, 0),
    totalGasto: items.reduce((s, i) => s + i.gasto, 0),
    orcamentos: items,
  };
}

export async function upsertBudget(coupleId: string, input: UpsertBudgetInput) {
  if (!mongoose.isValidObjectId(input.categoriaId)) {
    throw new AppError('Categoria inválida', 400, 'INVALID_CATEGORY_ID');
  }

  const plan = await evaluateCouplePlan(coupleId);
  if (!plan.isPremiumAccess) {
    const existing = await BudgetModel.exists({
      coupleId,
      mes: input.mes,
      categoriaId: input.categoriaId,
    });
    if (!existing) {
      const monthCount = await BudgetModel.countDocuments({ coupleId, mes: input.mes });
      if (monthCount >= FREE_PLAN_LIMITS.maxBudgetsPerMonth) {
        throw new AppError(
          `O Plano Free permite até ${FREE_PLAN_LIMITS.maxBudgetsPerMonth} orçamentos por mês. Ative o Casal Premium para orçamentos ilimitados.`,
          402,
          'PREMIUM_REQUIRED',
        );
      }
    }
  }

  const budget = await BudgetModel.findOneAndUpdate(
    { coupleId, mes: input.mes, categoriaId: input.categoriaId },
    { $set: { teto: input.teto } },
    { upsert: true, new: true, runValidators: true },
  );

  return {
    id: budget._id.toString(),
    mes: budget.mes,
    categoriaId: budget.categoriaId.toString(),
    teto: budget.teto,
  };
}

export async function deleteBudget(coupleId: string, budgetId: string) {
  if (!mongoose.isValidObjectId(budgetId)) {
    throw new AppError('ID de orçamento inválido', 400, 'INVALID_BUDGET_ID');
  }
  await BudgetModel.deleteOne({ _id: budgetId, coupleId });
}
