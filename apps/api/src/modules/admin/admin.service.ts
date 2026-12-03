import mongoose from 'mongoose';
import { AppError } from '../../utils/appError.js';
import { UserModel } from '../users/user.model.js';
import { CoupleModel } from '../couples/couple.model.js';
import { CoupleUserModel } from '../couples/coupleUser.model.js';
import { AuditModel, recordAudit } from '../audit/audit.model.js';
import { TransactionModel } from '../transactions/transaction.model.js';
import { AccountModel } from '../accounts/account.model.js';
import { CardModel } from '../cards/card.model.js';
import { GoalModel } from '../goals/goal.model.js';
import { DebtModel } from '../debts/debt.model.js';
import { MeetingModel } from '../meetings/meeting.model.js';

export type AdminPeriodKey = '1d' | '7d' | '30d' | '90d' | '180d' | '365d' | 'all' | 'custom';

interface DateWindow {
  period: AdminPeriodKey;
  from: Date;
  to: Date;
  days: number;
}

const DAY_MS = 24 * 60 * 60 * 1000;

function resolveDateWindow(query: {
  period?: string;
  from?: string;
  to?: string;
}): DateWindow {
  const now = new Date();
  const rawPeriod = (query.period ?? '30d') as AdminPeriodKey;

  if (rawPeriod === 'custom' && query.from && query.to) {
    const fromDate = new Date(`${query.from}T00:00:00.000Z`);
    const toDate = new Date(`${query.to}T23:59:59.999Z`);
    if (!Number.isNaN(fromDate.getTime()) && !Number.isNaN(toDate.getTime()) && fromDate <= toDate) {
      const days = Math.max(1, Math.ceil((toDate.getTime() - fromDate.getTime()) / DAY_MS));
      return { period: 'custom', from: fromDate, to: toDate, days };
    }
  }

  const periodDaysMap: Record<string, number> = {
    '1d': 1,
    '7d': 7,
    '30d': 30,
    '90d': 90,
    '180d': 180,
    '365d': 365,
  };

  if (rawPeriod === 'all') {
    const from = new Date('2024-01-01T00:00:00.000Z');
    const days = Math.max(1, Math.ceil((now.getTime() - from.getTime()) / DAY_MS));
    return { period: 'all', from, to: now, days };
  }

  const days = periodDaysMap[rawPeriod] ?? 30;
  const period: AdminPeriodKey = periodDaysMap[rawPeriod] ? rawPeriod : '30d';
  const from = new Date(now.getTime() - days * DAY_MS);
  return { period, from, to: now, days };
}

function toIsoDay(date: Date): string {
  return date.toISOString().slice(0, 10);
}

interface RawUser {
  _id: mongoose.Types.ObjectId;
  nome: string;
  email: string;
  createdAt: Date;
  ultimoLoginEm?: Date;
  deletadoEm?: Date;
}

interface RawCouple {
  _id: mongoose.Types.ObjectId;
  nome: string;
  plano?: 'free' | 'premium';
  planoExpiraEm?: Date;
  trialExpiraEm?: Date;
  planoVitalicio?: boolean;
  status?: 'ativo' | 'dissolvido';
  createdAt: Date;
}

interface RawCoupleUser {
  coupleId: mongoose.Types.ObjectId;
  userId: mongoose.Types.ObjectId;
  ativo: boolean;
}

interface RawAuditLogin {
  userId?: mongoose.Types.ObjectId;
  createdAt: Date;
}

type PlanStatus = 'vitalicio' | 'premium_pago' | 'trial_ativo' | 'free';

function classifyCouplePlan(couple: RawCouple, now: Date): PlanStatus {
  if (couple.planoVitalicio) return 'vitalicio';
  if (
    couple.plano === 'premium' &&
    (!couple.planoExpiraEm || new Date(couple.planoExpiraEm) > now)
  ) {
    return 'premium_pago';
  }
  if (couple.trialExpiraEm && new Date(couple.trialExpiraEm) > now) {
    return 'trial_ativo';
  }
  return 'free';
}

export async function getAdminOverview(query: {
  period?: string;
  from?: string;
  to?: string;
}) {
  const now = new Date();
  const window = resolveDateWindow(query);

  const dayAgo = new Date(now.getTime() - 1 * DAY_MS);
  const weekAgo = new Date(now.getTime() - 7 * DAY_MS);
  const monthAgo = new Date(now.getTime() - 30 * DAY_MS);
  const quarterAgo = new Date(now.getTime() - 90 * DAY_MS);
  const inactive14Ago = new Date(now.getTime() - 14 * DAY_MS);
  const in3Days = new Date(now.getTime() + 3 * DAY_MS);

  const [
    allUsers,
    activeCouples,
    activeLinks,
    loginAudits90d,
    loginAuditsWindow,
    txCountsByCouple,
    txPeriodCount,
    accountsCount,
    cardsCount,
    goalsCount,
    debtsCount,
    meetingsCount,
  ] = await Promise.all([
    UserModel.find({})
      .select('nome email createdAt ultimoLoginEm deletadoEm')
      .sort({ createdAt: -1 })
      .lean<RawUser[]>(),
    CoupleModel.find({ status: 'ativo' })
      .select('nome plano planoExpiraEm trialExpiraEm planoVitalicio status createdAt')
      .lean<RawCouple[]>(),
    CoupleUserModel.find({ ativo: true })
      .select('coupleId userId ativo')
      .lean<RawCoupleUser[]>(),
    AuditModel.find({ acao: 'login', createdAt: { $gte: quarterAgo } })
      .select('userId createdAt')
      .lean<RawAuditLogin[]>(),
    AuditModel.find({
      acao: 'login',
      createdAt: { $gte: window.from, $lte: window.to },
    })
      .select('userId createdAt')
      .lean<RawAuditLogin[]>(),
    TransactionModel.aggregate<{ _id: mongoose.Types.ObjectId; count: number }>([
      { $group: { _id: '$coupleId', count: { $sum: 1 } } },
    ]),
    TransactionModel.countDocuments({
      createdAt: { $gte: window.from, $lte: window.to },
    }),
    AccountModel.countDocuments({}),
    CardModel.countDocuments({}),
    GoalModel.countDocuments({}),
    DebtModel.countDocuments({}),
    MeetingModel.countDocuments({}),
  ]);

  // Map coupleId -> members & coupleId -> txCount
  const membersByCouple = new Map<string, Set<string>>();
  const couplesByUser = new Map<string, string[]>();
  for (const link of activeLinks) {
    const cId = link.coupleId.toString();
    const uId = link.userId.toString();
    if (!membersByCouple.has(cId)) membersByCouple.set(cId, new Set());
    membersByCouple.get(cId)!.add(uId);
    if (!couplesByUser.has(uId)) couplesByUser.set(uId, []);
    couplesByUser.get(uId)!.push(cId);
  }

  const coupleMap = new Map<string, RawCouple>();
  for (const c of activeCouples) {
    coupleMap.set(c._id.toString(), c);
  }

  const txCountMap = new Map<string, number>();
  for (const row of txCountsByCouple) {
    if (row._id) txCountMap.set(row._id.toString(), row.count);
  }

  // Last login from AuditModel fallback (for users created before ultimoLoginEm existed)
  const latestAuditLoginByUser = new Map<string, Date>();
  for (const ev of loginAudits90d) {
    if (!ev.userId) continue;
    const uId = ev.userId.toString();
    const current = latestAuditLoginByUser.get(uId);
    if (!current || ev.createdAt > current) {
      latestAuditLoginByUser.set(uId, ev.createdAt);
    }
  }

  const activeUsers = allUsers.filter((u) => !u.deletadoEm);
  const deletedUsers = allUsers.filter((u) => Boolean(u.deletadoEm));

  const getEffectiveLastLogin = (u: RawUser): Date | null => {
    const fromField = u.ultimoLoginEm ? new Date(u.ultimoLoginEm) : null;
    const fromAudit = latestAuditLoginByUser.get(u._id.toString()) ?? null;
    if (fromField && fromAudit) return fromField > fromAudit ? fromField : fromAudit;
    return fromField ?? fromAudit;
  };

  // DAU / WAU / MAU / QAU (unique active users via ultimoLoginEm OR login audit)
  const dauSet = new Set<string>();
  const wauSet = new Set<string>();
  const mauSet = new Set<string>();
  const qauSet = new Set<string>();
  const periodActiveUsersSet = new Set<string>();

  for (const ev of loginAudits90d) {
    if (!ev.userId) continue;
    const uId = ev.userId.toString();
    if (ev.createdAt >= dayAgo) dauSet.add(uId);
    if (ev.createdAt >= weekAgo) wauSet.add(uId);
    if (ev.createdAt >= monthAgo) mauSet.add(uId);
    if (ev.createdAt >= quarterAgo) qauSet.add(uId);
  }

  for (const ev of loginAuditsWindow) {
    if (ev.userId) periodActiveUsersSet.add(ev.userId.toString());
  }

  let newUsersInPeriod = 0;
  let inactive14dCount = 0;
  let inactive30dCount = 0;

  for (const u of activeUsers) {
    const uId = u._id.toString();
    if (u.createdAt >= window.from && u.createdAt <= window.to) {
      newUsersInPeriod += 1;
    }

    const lastLogin = getEffectiveLastLogin(u);
    if (lastLogin) {
      if (lastLogin >= dayAgo) dauSet.add(uId);
      if (lastLogin >= weekAgo) wauSet.add(uId);
      if (lastLogin >= monthAgo) mauSet.add(uId);
      if (lastLogin >= quarterAgo) qauSet.add(uId);
      if (lastLogin >= window.from && lastLogin <= window.to) {
        periodActiveUsersSet.add(uId);
      }
      if (lastLogin < inactive14Ago) inactive14dCount += 1;
      if (lastLogin < monthAgo) inactive30dCount += 1;
    } else {
      if (u.createdAt < inactive14Ago) inactive14dCount += 1;
      if (u.createdAt < monthAgo) inactive30dCount += 1;
    }
  }

  // Spaces & Plans KPIs
  let soloSpaces = 0;
  let linkedCouples = 0;
  const planCounts: Record<PlanStatus, number> = {
    vitalicio: 0,
    premium_pago: 0,
    trial_ativo: 0,
    free: 0,
  };
  const expiringTrials: Array<{
    coupleId: string;
    nome: string;
    membros: number;
    trialExpiraEm: string;
    diasRestantes: number;
  }> = [];

  for (const couple of activeCouples) {
    const cId = couple._id.toString();
    const membersCount = membersByCouple.get(cId)?.size ?? 0;
    if (membersCount === 0) continue; // ignore orphan spaces
    if (membersCount >= 2) linkedCouples += 1;
    else soloSpaces += 1;

    const status = classifyCouplePlan(couple, now);
    planCounts[status] += 1;

    if (
      status === 'trial_ativo' &&
      couple.trialExpiraEm &&
      new Date(couple.trialExpiraEm) <= in3Days
    ) {
      const diffDays = Math.max(
        0,
        Math.ceil((new Date(couple.trialExpiraEm).getTime() - now.getTime()) / DAY_MS),
      );
      expiringTrials.push({
        coupleId: cId,
        nome: couple.nome,
        membros: membersCount,
        trialExpiraEm: new Date(couple.trialExpiraEm).toISOString(),
        diasRestantes: diffDays,
      });
    }
  }

  const totalSpaces = soloSpaces + linkedCouples;
  const soloToCoupleRate =
    totalSpaces > 0 ? Math.round((linkedCouples / totalSpaces) * 100) : 0;
  const stickinessPct =
    mauSet.size > 0 ? Math.round((dauSet.size / mauSet.size) * 100) : 0;
  const nonLifetimeSpaces = Math.max(0, totalSpaces - planCounts.vitalicio);
  const trialToPaidRate =
    nonLifetimeSpaces > 0
      ? Math.round((planCounts.premium_pago / nonLifetimeSpaces) * 100)
      : 0;
  const mrrCentavos = planCounts.premium_pago * 1990;

  // Daily series (cap to last 90 days for chart readability if period > 90d)
  const chartDays = Math.min(window.days, 90);
  const chartStart = new Date(window.to.getTime() - (chartDays - 1) * DAY_MS);
  const seriesMap = new Map<string, { date: string; signups: number; loginUsers: Set<string>; loginEvents: number }>();

  for (let i = 0; i < chartDays; i += 1) {
    const d = new Date(chartStart.getTime() + i * DAY_MS);
    const key = toIsoDay(d);
    seriesMap.set(key, { date: key, signups: 0, loginUsers: new Set(), loginEvents: 0 });
  }

  for (const u of allUsers) {
    const key = toIsoDay(u.createdAt);
    const bucket = seriesMap.get(key);
    if (bucket) bucket.signups += 1;
  }

  for (const ev of loginAuditsWindow) {
    const key = toIsoDay(ev.createdAt);
    const bucket = seriesMap.get(key);
    if (bucket) {
      bucket.loginEvents += 1;
      if (ev.userId) bucket.loginUsers.add(ev.userId.toString());
    }
  }

  const series = Array.from(seriesMap.values()).map((b) => ({
    date: b.date,
    signups: b.signups,
    uniqueLogins: b.loginUsers.size,
    loginEvents: b.loginEvents,
  }));

  // Users directory (metadata only — ZERO financial values for LGPD compliance)
  const users = allUsers.map((u) => {
    const uId = u._id.toString();
    const userCoupleIds = couplesByUser.get(uId) ?? [];
    // Prioritize linked 2-member space first
    const sortedCoupleIds = [...userCoupleIds].sort(
      (a, b) => (membersByCouple.get(b)?.size ?? 0) - (membersByCouple.get(a)?.size ?? 0),
    );
    const primaryCoupleId = sortedCoupleIds[0];
    const primaryCouple = primaryCoupleId ? coupleMap.get(primaryCoupleId) : undefined;
    const membersCount = primaryCoupleId ? membersByCouple.get(primaryCoupleId)?.size ?? 0 : 0;
    const lastLogin = getEffectiveLastLogin(u);

    return {
      userId: uId,
      nome: u.nome,
      email: u.email,
      createdAt: u.createdAt.toISOString(),
      ultimoLoginEm: lastLogin ? lastLogin.toISOString() : null,
      excluidoLgpd: Boolean(u.deletadoEm),
      coupleId: primaryCoupleId ?? null,
      coupleNome: primaryCouple?.nome ?? null,
      modo: membersCount >= 2 ? 'casal' : 'solo',
      planoStatus: primaryCouple ? classifyCouplePlan(primaryCouple, now) : 'free',
      trialExpiraEm: primaryCouple?.trialExpiraEm
        ? new Date(primaryCouple.trialExpiraEm).toISOString()
        : null,
      planoExpiraEm: primaryCouple?.planoExpiraEm
        ? new Date(primaryCouple.planoExpiraEm).toISOString()
        : null,
      lancamentosCount: primaryCoupleId ? txCountMap.get(primaryCoupleId) ?? 0 : 0,
    };
  });

  return {
    window: {
      period: window.period,
      from: window.from.toISOString(),
      to: window.to.toISOString(),
      days: window.days,
    },
    kpis: {
      totalUsersActive: activeUsers.length,
      totalUsersDeletedLgpd: deletedUsers.length,
      newUsersInPeriod,
      totalSpaces,
      soloSpaces,
      linkedCouples,
      soloToCoupleRate,
      dau: dauSet.size,
      wau: wauSet.size,
      mau: mauSet.size,
      qau: qauSet.size,
      periodUniqueLogins: periodActiveUsersSet.size,
      periodLoginEvents: loginAuditsWindow.length,
      stickinessPct,
      inactive14dCount,
      inactive30dCount,
      plans: planCounts,
      mrrCentavos,
      trialToPaidRate,
    },
    adoption: {
      transactionsInPeriod: txPeriodCount,
      accountsTotal: accountsCount,
      cardsTotal: cardsCount,
      goalsTotal: goalsCount,
      debtsTotal: debtsCount,
      meetingsTotal: meetingsCount,
    },
    expiringTrials: expiringTrials.sort((a, b) => a.diasRestantes - b.diasRestantes),
    series,
    users,
  };
}

export async function updateCouplePlanAsAdmin(
  coupleId: string,
  action: 'grant_lifetime' | 'revoke_lifetime' | 'extend_trial_14d',
  adminUserId: string,
) {
  if (!mongoose.isValidObjectId(coupleId)) {
    throw new AppError('ID do espaço inválido', 400, 'INVALID_ID');
  }

  const couple = await CoupleModel.findById(coupleId);
  if (!couple) {
    throw new AppError('Espaço não encontrado', 404, 'COUPLE_NOT_FOUND');
  }

  if (action === 'grant_lifetime') {
    couple.plano = 'premium';
    couple.planoVitalicio = true;
    couple.planoExpiraEm = undefined;
  } else if (action === 'revoke_lifetime') {
    couple.planoVitalicio = false;
    if (!couple.planoExpiraEm || new Date(couple.planoExpiraEm) <= new Date()) {
      couple.plano = 'free';
    }
  } else if (action === 'extend_trial_14d') {
    const base =
      couple.trialExpiraEm && new Date(couple.trialExpiraEm) > new Date()
        ? new Date(couple.trialExpiraEm)
        : new Date();
    couple.trialExpiraEm = new Date(base.getTime() + 14 * DAY_MS);
  }

  await couple.save();

  await recordAudit({
    coupleId: couple._id,
    userId: adminUserId,
    entidade: 'Couple',
    entidadeId: couple._id,
    acao: 'update',
    diff: { adminAction: action, plano: couple.plano, planoVitalicio: couple.planoVitalicio },
  });

  return {
    coupleId: couple._id.toString(),
    nome: couple.nome,
    plano: couple.plano,
    planoVitalicio: Boolean(couple.planoVitalicio),
    trialExpiraEm: couple.trialExpiraEm ?? null,
  };
}
