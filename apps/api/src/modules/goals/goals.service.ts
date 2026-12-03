import mongoose from 'mongoose';
import type {
  CreateContributionInput,
  CreateGoalInput,
  UpdateGoalInput,
} from '@duozelo/shared';
import { AppError } from '../../utils/appError.js';
import { GoalModel } from './goal.model.js';
import { ContributionModel } from './contribution.model.js';
import { recordAudit } from '../audit/audit.model.js';
import { evaluateCouplePlan, FREE_PLAN_LIMITS } from '../billing/planGuard.js';

function monthsBetweenNowAnd(target: Date): number {
  const now = new Date();
  const months =
    (target.getUTCFullYear() - now.getUTCFullYear()) * 12 +
    (target.getUTCMonth() - now.getUTCMonth());
  return Math.max(1, months);
}

export async function listGoals(coupleId: string) {
  const goals = await GoalModel.find({ coupleId, status: { $ne: 'cancelada' } })
    .sort({ status: 1, prioridade: -1, createdAt: -1 })
    .lean<
      Array<{
        _id: mongoose.Types.ObjectId;
        nome: string;
        valorAlvo: number;
        prazo?: Date;
        prioridade: number;
        status: string;
      }>
    >();

  const goalIds = goals.map((g) => g._id);
  const contributions = await ContributionModel.find({
    coupleId,
    goalId: { $in: goalIds },
  })
    .populate('userId', 'nome')
    .sort({ data: -1 })
    .lean<
      Array<{
        _id: mongoose.Types.ObjectId;
        goalId: mongoose.Types.ObjectId;
        valor: number;
        data: Date;
        observacao: string;
        userId: { _id: mongoose.Types.ObjectId; nome: string };
      }>
    >();

  return goals.map((g) => {
    const goalContribs = contributions.filter(
      (c) => c.goalId.toString() === g._id.toString(),
    );
    const totalAcumulado = goalContribs.reduce((s, c) => s + c.valor, 0);
    const falta = Math.max(0, g.valorAlvo - totalAcumulado);
    const percentual = Math.min(100, Math.round((totalAcumulado / g.valorAlvo) * 1000) / 10);

    const mesesRestantes = g.prazo ? monthsBetweenNowAnd(new Date(g.prazo)) : null;
    const aporteMensalSugerido =
      mesesRestantes && falta > 0 ? Math.ceil(falta / mesesRestantes) : null;

    const porPessoaMap = new Map<string, { nome: string; total: number }>();
    for (const c of goalContribs) {
      const uid = c.userId._id.toString();
      const prev = porPessoaMap.get(uid) ?? { nome: c.userId.nome, total: 0 };
      prev.total += c.valor;
      porPessoaMap.set(uid, prev);
    }

    return {
      id: g._id.toString(),
      nome: g.nome,
      valorAlvo: g.valorAlvo,
      totalAcumulado,
      falta,
      percentual,
      prazo: g.prazo ? g.prazo.toISOString().slice(0, 10) : null,
      mesesRestantes,
      aporteMensalSugerido,
      prioridade: g.prioridade,
      status: g.status,
      aportesPorPessoa: Array.from(porPessoaMap.values()),
      ultimosAportes: goalContribs.slice(0, 5).map((c) => ({
        id: c._id.toString(),
        valor: c.valor,
        autorNome: c.userId.nome,
        data: c.data,
        observacao: c.observacao,
      })),
    };
  });
}

export async function createGoal(
  coupleId: string,
  userId: string,
  input: CreateGoalInput,
  meta: { ip?: string; ua?: string },
) {
  const plan = await evaluateCouplePlan(coupleId);
  if (!plan.isPremiumAccess) {
    const activeGoals = await GoalModel.countDocuments({ coupleId, status: 'ativa' });
    if (activeGoals >= FREE_PLAN_LIMITS.maxActiveGoals) {
      throw new AppError(
        `O Plano Free permite até ${FREE_PLAN_LIMITS.maxActiveGoals} meta ativa. Ative o Casal Premium para metas ilimitadas.`,
        402,
        'PREMIUM_REQUIRED',
      );
    }
  }

  const created = await GoalModel.create({
    coupleId,
    nome: input.nome,
    valorAlvo: input.valorAlvo,
    prazo: input.prazo ? new Date(input.prazo) : undefined,
    prioridade: input.prioridade,
    status: 'ativa',
  });

  await recordAudit({
    coupleId,
    userId,
    entidade: 'Goal',
    entidadeId: created._id.toString(),
    acao: 'create',
    diff: { nome: input.nome, valorAlvo: input.valorAlvo },
    ip: meta.ip,
    ua: meta.ua,
  });

  return { id: created._id.toString() };
}

export async function addContribution(
  coupleId: string,
  goalId: string,
  userId: string,
  input: CreateContributionInput,
  meta: { ip?: string; ua?: string },
) {
  if (!mongoose.isValidObjectId(goalId)) {
    throw new AppError('Meta inválida', 400, 'INVALID_GOAL_ID');
  }

  const goal = await GoalModel.findOne({ _id: goalId, coupleId, status: { $ne: 'cancelada' } });
  if (!goal) {
    throw new AppError('Meta não encontrada', 404, 'GOAL_NOT_FOUND');
  }

  const created = await ContributionModel.create({
    coupleId,
    goalId: goal._id,
    userId,
    valor: input.valor,
    data: input.data ? new Date(input.data) : new Date(),
    observacao: input.observacao ?? '',
  });

  const agg = await ContributionModel.aggregate<{ total: number }>([
    { $match: { coupleId: new mongoose.Types.ObjectId(coupleId), goalId: goal._id } },
    { $group: { _id: null, total: { $sum: '$valor' } } },
  ]);

  const totalAcumulado = agg[0]?.total ?? 0;
  let bateuMetaAgora = false;

  if (totalAcumulado >= goal.valorAlvo && goal.status !== 'concluida') {
    goal.status = 'concluida';
    await goal.save();
    bateuMetaAgora = true;
  }

  await recordAudit({
    coupleId,
    userId,
    entidade: 'Contribution',
    entidadeId: created._id.toString(),
    acao: 'create',
    diff: { goalId, valor: input.valor, bateuMetaAgora },
    ip: meta.ip,
    ua: meta.ua,
  });

  return { id: created._id.toString(), totalAcumulado, bateuMetaAgora };
}

export async function updateGoal(
  coupleId: string,
  goalId: string,
  userId: string,
  input: UpdateGoalInput,
  meta: { ip?: string; ua?: string },
) {
  if (!mongoose.isValidObjectId(goalId)) {
    throw new AppError('Meta inválida', 400, 'INVALID_GOAL_ID');
  }

  const goal = await GoalModel.findOne({ _id: goalId, coupleId, status: { $ne: 'cancelada' } });
  if (!goal) {
    throw new AppError('Meta não encontrada', 404, 'GOAL_NOT_FOUND');
  }

  if (input.nome !== undefined) goal.nome = input.nome;
  if (input.valorAlvo !== undefined) goal.valorAlvo = input.valorAlvo;
  if (input.prioridade !== undefined) goal.prioridade = input.prioridade;
  if (input.prazo === null || input.prazo === '') {
    goal.prazo = undefined;
  } else if (input.prazo !== undefined) {
    goal.prazo = new Date(input.prazo);
  }

  const agg = await ContributionModel.aggregate<{ total: number }>([
    { $match: { coupleId: new mongoose.Types.ObjectId(coupleId), goalId: goal._id } },
    { $group: { _id: null, total: { $sum: '$valor' } } },
  ]);
  const totalAcumulado = agg[0]?.total ?? 0;
  goal.status = totalAcumulado >= goal.valorAlvo ? 'concluida' : 'ativa';

  await goal.save();

  await recordAudit({
    coupleId,
    userId,
    entidade: 'Goal',
    entidadeId: goalId,
    acao: 'update',
    diff: input as Record<string, unknown>,
    ip: meta.ip,
    ua: meta.ua,
  });

  return { id: goal._id.toString() };
}

export async function deleteGoal(coupleId: string, goalId: string) {
  if (!mongoose.isValidObjectId(goalId)) {
    throw new AppError('Meta inválida', 400, 'INVALID_GOAL_ID');
  }
  await GoalModel.updateOne({ _id: goalId, coupleId }, { $set: { status: 'cancelada' } });
}
