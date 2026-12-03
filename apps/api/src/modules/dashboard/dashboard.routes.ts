import { Router } from 'express';
import mongoose from 'mongoose';
import { authGuard } from '../../middlewares/authGuard.js';
import { tenantGuard, buildVisibilityFilter } from '../../middlewares/tenantGuard.js';
import { TransactionModel } from '../transactions/transaction.model.js';
import { AuditModel } from '../audit/audit.model.js';
import { currentCompetencia, listTransactions } from '../transactions/transactions.service.js';
import { getCoupleDetails } from '../couples/couples.service.js';
import { listAccounts } from '../accounts/accounts.service.js';
import { listCategories } from '../categories/categories.service.js';
import { getSettlementSummary } from '../settlements/settlements.service.js';
import { listBudgets } from '../budgets/budgets.service.js';
import { listRecurrings } from '../recurrings/recurrings.service.js';
import { listGoals } from '../goals/goals.service.js';
import { listNotifications } from '../notifications/notifications.service.js';
import {
  generateMonthlyAgenda,
  getAgreement,
  listMeetings,
} from '../meetings/meetings.service.js';
import { getCashflowProjection, getCoupleXRay } from '../reports/reports.service.js';
import { listCardsWithInvoices } from '../cards/cards.service.js';
import { listDebtsWithSimulation } from '../debts/debts.service.js';
import { getBillingStatus } from '../billing/infinitepay.service.js';
import { listGenerosity } from '../generosity/generosity.service.js';

export const dashboardRouter = Router({ mergeParams: true });

dashboardRouter.use(authGuard, tenantGuard);

dashboardRouter.get('/analytics', async (req, res) => {
  const coupleId = req.coupleId!;
  const userId = req.user!.id;
  const rawComp = req.query.competencia;
  const competencia =
    typeof rawComp === 'string' && /^\d{4}-\d{2}$/.test(rawComp)
      ? rawComp
      : currentCompetencia();

  const visFilter = buildVisibilityFilter(coupleId, userId);

  const despesas = await TransactionModel.find({
    ...visFilter,
    competencia,
    tipo: 'despesa',
  })
    .populate('categoriaId', 'nome icone')
    .lean<
      Array<{
        valor: number;
        categoriaId?: { _id: mongoose.Types.ObjectId; nome: string; icone: string } | null;
      }>
    >();

  const byCategoryMap = new Map<string, { categoriaId: string | null; nome: string; total: number }>();
  let totalDespesas = 0;

  for (const tx of despesas) {
    totalDespesas += tx.valor;
    const catId = tx.categoriaId?._id?.toString() ?? 'sem-categoria';
    const nome = tx.categoriaId?.nome ?? 'Sem categoria';
    const current = byCategoryMap.get(catId) ?? {
      categoriaId: tx.categoriaId?._id?.toString() ?? null,
      nome,
      total: 0,
    };
    current.total += tx.valor;
    byCategoryMap.set(catId, current);
  }

  const porCategoria = Array.from(byCategoryMap.values())
    .sort((a, b) => b.total - a.total)
    .map((item) => ({
      ...item,
      percentual: totalDespesas > 0 ? Math.round((item.total / totalDespesas) * 1000) / 10 : 0,
    }));

  const audits = await AuditModel.find({ coupleId })
    .populate('userId', 'nome')
    .sort({ createdAt: -1 })
    .limit(12)
    .lean<
      Array<{
        _id: mongoose.Types.ObjectId;
        entidade: string;
        acao: string;
        createdAt: Date;
        userId?: { nome: string } | null;
      }>
    >();

  res.json({
    competencia,
    totalDespesas,
    porCategoria,
    auditoriaRecente: audits.map((a) => ({
      id: a._id.toString(),
      entidade: a.entidade,
      acao: a.acao,
      autorNome: a.userId?.nome ?? 'Sistema',
      createdAt: a.createdAt,
    })),
  });
});

/**
 * Endpoint unificado de carregamento do /app (RNF04).
 * Substitui 15+ chamadas paralelas por 1 única requisição HTTP.
 */
dashboardRouter.get('/bootstrap', async (req, res) => {
  const coupleId = req.coupleId!;
  const userId = req.user!.id;
  const rawComp = req.query.competencia;
  const competencia =
    typeof rawComp === 'string' && /^\d{4}-\d{2}$/.test(rawComp)
      ? rawComp
      : currentCompetencia();
  const rawEscopo = req.query.escopo;
  const escopo =
    rawEscopo === 'comum' || rawEscopo === 'individual' || rawEscopo === 'reembolso'
      ? rawEscopo
      : undefined;

  const visFilter = buildVisibilityFilter(coupleId, userId);

  const [
    couple,
    accounts,
    categories,
    transactions,
    despesas,
    audits,
    settlement,
    budgets,
    recurrings,
    goals,
    notifications,
    agreement,
    agenda,
    atas,
    cashflow,
    xray,
    cards,
    debts,
    billing,
    generosity,
  ] = await Promise.all([
    getCoupleDetails(coupleId),
    listAccounts(coupleId, userId),
    listCategories(coupleId),
    listTransactions(coupleId, userId, { competencia, escopo }),
    TransactionModel.find({ ...visFilter, competencia, tipo: 'despesa' })
      .populate('categoriaId', 'nome icone')
      .lean<
        Array<{
          valor: number;
          categoriaId?: { _id: mongoose.Types.ObjectId; nome: string; icone: string } | null;
        }>
      >(),
    AuditModel.find({ coupleId })
      .populate('userId', 'nome')
      .sort({ createdAt: -1 })
      .limit(12)
      .lean<
        Array<{
          _id: mongoose.Types.ObjectId;
          entidade: string;
          acao: string;
          createdAt: Date;
          userId?: { nome: string } | null;
        }>
      >(),
    getSettlementSummary(coupleId, competencia),
    listBudgets(coupleId, userId, competencia),
    listRecurrings(coupleId),
    listGoals(coupleId),
    listNotifications(coupleId, userId),
    getAgreement(coupleId),
    generateMonthlyAgenda(coupleId, userId, competencia),
    listMeetings(coupleId),
    getCashflowProjection(coupleId, userId),
    getCoupleXRay(coupleId, userId, competencia),
    listCardsWithInvoices(coupleId, userId, competencia),
    listDebtsWithSimulation(coupleId, 20000),
    getBillingStatus(coupleId),
    listGenerosity(coupleId, userId, competencia),
  ]);

  const byCategoryMap = new Map<
    string,
    { categoriaId: string | null; nome: string; total: number }
  >();
  let totalDespesas = 0;
  for (const tx of despesas) {
    totalDespesas += tx.valor;
    const catId = tx.categoriaId?._id?.toString() ?? 'sem-categoria';
    const nome = tx.categoriaId?.nome ?? 'Sem categoria';
    const current = byCategoryMap.get(catId) ?? {
      categoriaId: tx.categoriaId?._id?.toString() ?? null,
      nome,
      total: 0,
    };
    current.total += tx.valor;
    byCategoryMap.set(catId, current);
  }

  const porCategoria = Array.from(byCategoryMap.values())
    .sort((a, b) => b.total - a.total)
    .map((item) => ({
      ...item,
      percentual: totalDespesas > 0 ? Math.round((item.total / totalDespesas) * 1000) / 10 : 0,
    }));

  res.json({
    competencia,
    couple,
    accounts,
    categories,
    transactions,
    analytics: {
      competencia,
      totalDespesas,
      porCategoria,
      auditoriaRecente: audits.map((a) => ({
        id: a._id.toString(),
        entidade: a.entidade,
        acao: a.acao,
        autorNome: a.userId?.nome ?? 'Sistema',
        createdAt: a.createdAt,
      })),
    },
    settlement,
    budgets,
    recurrings,
    goals,
    notifications,
    agreement,
    agenda,
    atas,
    cashflow,
    xray,
    cards,
    debts,
    billing,
    generosity,
  });
});
