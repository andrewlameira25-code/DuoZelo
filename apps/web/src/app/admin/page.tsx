'use client';

import { useCallback, useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  Activity,
  ArrowLeft,
  Calendar,
  Crown,
  Download,
  HeartHandshake,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  TrendingUp,
  UserCheck,
  Users,
  UserX,
} from 'lucide-react';
import { formatarBRL } from '@duozelo/shared';
import { apiFetch, getAccessToken, setAccessToken } from '@/lib/api';

type PeriodKey = '1d' | '7d' | '30d' | '90d' | '180d' | '365d' | 'all' | 'custom';
type PlanStatus = 'vitalicio' | 'premium_pago' | 'trial_ativo' | 'free';

interface AdminOverviewResponse {
  window: {
    period: PeriodKey;
    from: string;
    to: string;
    days: number;
  };
  kpis: {
    totalUsersActive: number;
    totalUsersDeletedLgpd: number;
    newUsersInPeriod: number;
    totalSpaces: number;
    soloSpaces: number;
    linkedCouples: number;
    soloToCoupleRate: number;
    dau: number;
    wau: number;
    mau: number;
    qau: number;
    periodUniqueLogins: number;
    periodLoginEvents: number;
    stickinessPct: number;
    inactive14dCount: number;
    inactive30dCount: number;
    plans: Record<PlanStatus, number>;
    mrrCentavos: number;
    trialToPaidRate: number;
  };
  adoption: {
    transactionsInPeriod: number;
    accountsTotal: number;
    cardsTotal: number;
    goalsTotal: number;
    debtsTotal: number;
    meetingsTotal: number;
  };
  expiringTrials: Array<{
    coupleId: string;
    nome: string;
    membros: number;
    trialExpiraEm: string;
    diasRestantes: number;
  }>;
  series: Array<{
    date: string;
    signups: number;
    uniqueLogins: number;
    loginEvents: number;
  }>;
  users: Array<{
    userId: string;
    nome: string;
    email: string;
    createdAt: string;
    ultimoLoginEm: string | null;
    excluidoLgpd: boolean;
    coupleId: string | null;
    coupleNome: string | null;
    modo: 'solo' | 'casal';
    planoStatus: PlanStatus;
    trialExpiraEm: string | null;
    planoExpiraEm: string | null;
    lancamentosCount: number;
  }>;
}

const PERIOD_OPTIONS: Array<{ key: PeriodKey; label: string }> = [
  { key: '1d', label: 'Hoje (24h)' },
  { key: '7d', label: 'Semana (7d)' },
  { key: '30d', label: 'Mês (30d)' },
  { key: '90d', label: 'Trimestre (90d)' },
  { key: '180d', label: 'Semestre (180d)' },
  { key: '365d', label: 'Ano (365d)' },
  { key: 'all', label: 'Todo período' },
];

const PLAN_BADGE: Record<PlanStatus, { label: string; className: string }> = {
  vitalicio: {
    label: 'Vitalício',
    className: 'bg-amber-100 text-amber-800 border-amber-200',
  },
  premium_pago: {
    label: 'Premium Pago',
    className: 'bg-brand-100 text-brand-800 border-brand-200',
  },
  trial_ativo: {
    label: 'Trial 14d',
    className: 'bg-sky-100 text-sky-800 border-sky-200',
  },
  free: {
    label: 'Free',
    className: 'bg-slate-100 text-slate-700 border-slate-200',
  },
};

function formatDateTimePt(iso: string | null): string {
  if (!iso) return 'Nunca';
  const d = new Date(iso);
  return d.toLocaleString('pt-BR', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  });
}

function formatDateShort(isoDate: string): string {
  const [, month, day] = isoDate.split('-');
  return `${day}/${month}`;
}

export default function AdminDashboardPage() {
  const router = useRouter();
  const [period, setPeriod] = useState<PeriodKey>('30d');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');
  const [data, setData] = useState<AdminOverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [actionBusy, setActionBusy] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [userFilter, setUserFilter] = useState<
    'all' | 'active' | 'inactive14d' | 'solo' | 'casal' | 'trial' | 'premium' | 'vitalicio' | 'deleted'
  >('all');

  const loadOverview = useCallback(
    async (opts?: { silent?: boolean }) => {
      if (opts?.silent) setRefreshing(true);
      else setLoading(true);
      setError(null);

      try {
        // Ensure access token via refresh cookie if needed
        if (!getAccessToken()) {
          const refreshed = await apiFetch<{ accessToken: string }>('/api/v1/auth/refresh', {
            method: 'POST',
          });
          setAccessToken(refreshed.accessToken);
        }

        const params = new URLSearchParams();
        params.set('period', period);
        if (period === 'custom' && customFrom && customTo) {
          params.set('from', customFrom);
          params.set('to', customTo);
        }

        const overview = await apiFetch<AdminOverviewResponse>(
          `/api/v1/admin/overview?${params.toString()}`,
        );
        setData(overview);
      } catch (err) {
        const message = err instanceof Error ? err.message : 'Erro ao carregar painel admin';
        if (message.includes('Autenticação') || message.includes('Token') || message.includes('Refresh')) {
          router.replace('/login');
          return;
        }
        setError(message);
      } finally {
        setLoading(false);
        setRefreshing(false);
      }
    },
    [period, customFrom, customTo, router],
  );

  useEffect(() => {
    void loadOverview();
  }, [loadOverview]);

  async function handlePlanAction(
    coupleId: string,
    coupleNome: string,
    action: 'grant_lifetime' | 'revoke_lifetime' | 'extend_trial_14d',
  ) {
    const labels: Record<typeof action, string> = {
      grant_lifetime: `conceder PREMIUM VITALÍCIO para "${coupleNome}"`,
      revoke_lifetime: `revogar o Premium Vitalício de "${coupleNome}"`,
      extend_trial_14d: `estender o Trial (+14 dias) de "${coupleNome}"`,
    };
    if (!window.confirm(`Confirmar ação administrativa: ${labels[action]}?`)) {
      return;
    }

    setActionBusy(`${coupleId}:${action}`);
    try {
      await apiFetch(`/api/v1/admin/couples/${coupleId}/plan`, {
        method: 'PATCH',
        body: JSON.stringify({ action }),
      });
      await loadOverview({ silent: true });
    } catch (err) {
      alert(err instanceof Error ? err.message : 'Falha ao atualizar plano');
    } finally {
      setActionBusy(null);
    }
  }

  const filteredUsers = useMemo(() => {
    if (!data) return [];
    const q = search.trim().toLowerCase();
    const cutoff14d = Date.now() - 14 * 24 * 60 * 60 * 1000;

    return data.users.filter((u) => {
      if (q && !u.nome.toLowerCase().includes(q) && !u.email.toLowerCase().includes(q)) {
        return false;
      }
      if (userFilter === 'active') return !u.excluidoLgpd;
      if (userFilter === 'deleted') return u.excluidoLgpd;
      if (userFilter === 'solo') return !u.excluidoLgpd && u.modo === 'solo';
      if (userFilter === 'casal') return !u.excluidoLgpd && u.modo === 'casal';
      if (userFilter === 'trial') return !u.excluidoLgpd && u.planoStatus === 'trial_ativo';
      if (userFilter === 'premium') return !u.excluidoLgpd && u.planoStatus === 'premium_pago';
      if (userFilter === 'vitalicio') return !u.excluidoLgpd && u.planoStatus === 'vitalicio';
      if (userFilter === 'inactive14d') {
        if (u.excluidoLgpd) return false;
        const refTime = u.ultimoLoginEm
          ? new Date(u.ultimoLoginEm).getTime()
          : new Date(u.createdAt).getTime();
        return refTime < cutoff14d;
      }
      return true;
    });
  }, [data, search, userFilter]);

  function handleExportCsv() {
    if (!filteredUsers.length) return;
    const header = [
      'Nome',
      'Email',
      'Cadastro',
      'UltimoLogin',
      'Modo',
      'Plano',
      'Lancamentos',
      'ExcluidoLGPD',
    ];
    const rows = filteredUsers.map((u) => [
      `"${u.nome.replace(/"/g, '""')}"`,
      `"${u.email}"`,
      u.createdAt,
      u.ultimoLoginEm ?? '',
      u.modo,
      u.planoStatus,
      String(u.lancamentosCount),
      u.excluidoLgpd ? 'Sim' : 'Nao',
    ]);
    const csv = [header.join(','), ...rows.map((r) => r.join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `duozelo-admin-usuarios-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
  }

  const maxChartValue = useMemo(() => {
    if (!data?.series.length) return 1;
    return Math.max(
      1,
      ...data.series.map((s) => Math.max(s.signups, s.uniqueLogins)),
    );
  }, [data]);

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-2 bg-sand-50 text-sm text-slate-600">
        <Loader2 className="h-4 w-4 animate-spin text-brand-700" />
        Carregando Painel Administrativo DuoZelo...
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="flex min-h-screen flex-col items-center justify-center bg-sand-50 px-4 text-center">
        <div className="max-w-md rounded-2xl border border-rose-200 bg-white p-6 shadow-sm">
          <ShieldCheck className="mx-auto h-8 w-8 text-rose-600" />
          <h1 className="mt-3 text-lg font-bold text-slate-900">Acesso Administrativo</h1>
          <p className="mt-2 text-sm text-slate-600">
            {error || 'Não foi possível carregar os indicadores.'}
          </p>
          <Link
            href="/app"
            className="mt-5 inline-flex items-center gap-2 rounded-xl bg-brand-700 px-4 py-2 text-sm font-semibold text-white hover:bg-brand-800"
          >
            <ArrowLeft className="h-4 w-4" />
            Voltar para o DuoZelo
          </Link>
        </div>
      </div>
    );
  }

  const { kpis, adoption, expiringTrials, series } = data;

  return (
    <div className="min-h-screen bg-sand-50 pb-16">
      {/* Header */}
      <header className="border-b border-sand-200 bg-white">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-3 px-4 py-4 sm:px-6">
          <div className="flex items-center gap-3">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-700 text-white">
              <HeartHandshake className="h-5 w-5" />
            </span>
            <div>
              <div className="flex items-center gap-2">
                <h1 className="text-base font-bold text-slate-900">
                  Painel Administrativo — DuoZelo
                </h1>
                <span className="rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-800">
                  LGPD Zero-Extrato
                </span>
              </div>
              <p className="text-xs text-slate-500">
                Métricas de cadastros, logins, engajamento, planos e operação
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => void loadOverview({ silent: true })}
              disabled={refreshing}
              className="inline-flex items-center gap-1.5 rounded-xl border border-sand-200 bg-white px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-sand-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-3.5 w-3.5 ${refreshing ? 'animate-spin' : ''}`} />
              Atualizar
            </button>
            <Link
              href="/app"
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-800"
            >
              <ArrowLeft className="h-3.5 w-3.5" />
              Voltar ao App
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-6xl space-y-6 px-4 pt-6 sm:px-6">
        {/* Period Filter Bar */}
        <section className="rounded-2xl border border-sand-200 bg-white p-4 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              <span className="mr-1 inline-flex items-center gap-1 text-xs font-semibold text-slate-500">
                <Calendar className="h-3.5 w-3.5" />
                Período:
              </span>
              {PERIOD_OPTIONS.map((opt) => (
                <button
                  key={opt.key}
                  type="button"
                  onClick={() => setPeriod(opt.key)}
                  className={`rounded-lg px-2.5 py-1.5 text-xs font-semibold transition ${
                    period === opt.key
                      ? 'bg-brand-700 text-white'
                      : 'bg-sand-50 text-slate-700 hover:bg-sand-100'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs">
              <input
                type="date"
                value={customFrom}
                onChange={(e) => {
                  setCustomFrom(e.target.value);
                  if (e.target.value && customTo) setPeriod('custom');
                }}
                className="rounded-lg border border-sand-200 px-2 py-1 text-xs text-slate-700"
              />
              <span className="text-slate-400">até</span>
              <input
                type="date"
                value={customTo}
                onChange={(e) => {
                  setCustomTo(e.target.value);
                  if (customFrom && e.target.value) setPeriod('custom');
                }}
                className="rounded-lg border border-sand-200 px-2 py-1 text-xs text-slate-700"
              />
            </div>
          </div>
        </section>

        {/* Row 1: Growth & Revenue KPIs */}
        <section className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-sand-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Usuários Cadastrados</span>
              <Users className="h-4 w-4 text-brand-700" />
            </div>
            <p className="mt-2 text-3xl font-extrabold text-slate-900">
              {kpis.totalUsersActive}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              <span className="font-semibold text-brand-700">+{kpis.newUsersInPeriod}</span> no
              período · {kpis.totalUsersDeletedLgpd} excluídos LGPD
            </p>
          </div>

          <div className="rounded-2xl border border-sand-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Espaços (Solo × Casal)</span>
              <HeartHandshake className="h-4 w-4 text-brand-700" />
            </div>
            <p className="mt-2 text-3xl font-extrabold text-slate-900">{kpis.totalSpaces}</p>
            <p className="mt-1 text-xs text-slate-500">
              {kpis.linkedCouples} casais · {kpis.soloSpaces} solo ({kpis.soloToCoupleRate}% casal)
            </p>
          </div>

          <div className="rounded-2xl border border-sand-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>Logins no Período</span>
              <Activity className="h-4 w-4 text-brand-700" />
            </div>
            <p className="mt-2 text-3xl font-extrabold text-slate-900">
              {kpis.periodUniqueLogins}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              usuários únicos · {kpis.periodLoginEvents} eventos de login
            </p>
          </div>

          <div className="rounded-2xl border border-sand-200 bg-white p-5 shadow-sm">
            <div className="flex items-center justify-between text-xs font-semibold text-slate-500">
              <span>MRR Estimado</span>
              <Crown className="h-4 w-4 text-amber-600" />
            </div>
            <p className="mt-2 text-3xl font-extrabold text-slate-900">
              {formatarBRL(kpis.mrrCentavos)}
            </p>
            <p className="mt-1 text-xs text-slate-500">
              {kpis.plans.premium_pago} pagos · {kpis.plans.vitalicio} vitalício ·{' '}
              {kpis.trialToPaidRate}% conv.
            </p>
          </div>
        </section>

        {/* Row 2: Login Cadence (Dia / Semana / Mês / Trimestre + Stickiness + Churn Risk) */}
        <section className="grid grid-cols-2 gap-4 sm:grid-cols-3 lg:grid-cols-6">
          <div className="rounded-2xl border border-sand-200 bg-white p-4 shadow-sm">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Logins Hoje (DAU)
            </p>
            <p className="mt-1 text-2xl font-extrabold text-brand-700">{kpis.dau}</p>
            <p className="text-[11px] text-slate-400">últimas 24h</p>
          </div>

          <div className="rounded-2xl border border-sand-200 bg-white p-4 shadow-sm">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Semana (WAU)
            </p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{kpis.wau}</p>
            <p className="text-[11px] text-slate-400">últimos 7 dias</p>
          </div>

          <div className="rounded-2xl border border-sand-200 bg-white p-4 shadow-sm">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Mês (MAU)
            </p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{kpis.mau}</p>
            <p className="text-[11px] text-slate-400">últimos 30 dias</p>
          </div>

          <div className="rounded-2xl border border-sand-200 bg-white p-4 shadow-sm">
            <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
              Trimestre (QAU)
            </p>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">{kpis.qau}</p>
            <p className="text-[11px] text-slate-400">últimos 90 dias</p>
          </div>

          <div className="rounded-2xl border border-sand-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Stickiness
              </p>
              <TrendingUp className="h-3.5 w-3.5 text-brand-600" />
            </div>
            <p className="mt-1 text-2xl font-extrabold text-slate-900">
              {kpis.stickinessPct}%
            </p>
            <p className="text-[11px] text-slate-400">DAU / MAU</p>
          </div>

          <div className="rounded-2xl border border-sand-200 bg-white p-4 shadow-sm">
            <div className="flex items-center justify-between">
              <p className="text-[11px] font-semibold uppercase tracking-wide text-slate-500">
                Inativos &gt;14d
              </p>
              <UserX className="h-3.5 w-3.5 text-rose-500" />
            </div>
            <p className="mt-1 text-2xl font-extrabold text-rose-600">
              {kpis.inactive14dCount}
            </p>
            <p className="text-[11px] text-slate-400">{kpis.inactive30dCount} há &gt;30d</p>
          </div>
        </section>

        {/* Row 3: Daily Chart + Plans & Adoption */}
        <section className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          {/* Evolution Chart */}
          <div className="rounded-2xl border border-sand-200 bg-white p-5 shadow-sm lg:col-span-2">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Evolução Diária — Cadastros × Logins Únicos
                </h2>
                <p className="text-xs text-slate-500">
                  Últimos {series.length} dias do período selecionado
                </p>
              </div>
              <div className="flex items-center gap-3 text-xs">
                <span className="inline-flex items-center gap-1.5 text-slate-600">
                  <span className="h-2.5 w-2.5 rounded-sm bg-brand-600" />
                  Logins únicos
                </span>
                <span className="inline-flex items-center gap-1.5 text-slate-600">
                  <span className="h-2.5 w-2.5 rounded-sm bg-amber-400" />
                  Novos cadastros
                </span>
              </div>
            </div>

            <div className="mt-5 flex h-44 items-end gap-1 overflow-x-auto pb-1">
              {series.map((point) => {
                const loginPct = Math.round((point.uniqueLogins / maxChartValue) * 100);
                const signupPct = Math.round((point.signups / maxChartValue) * 100);
                return (
                  <div
                    key={point.date}
                    title={`${formatDateShort(point.date)} · ${point.uniqueLogins} logins únicos (${point.loginEvents} eventos) · ${point.signups} novos cadastros`}
                    className="group flex min-w-[10px] flex-1 flex-col items-center gap-1"
                  >
                    <div className="flex h-36 w-full items-end justify-center gap-0.5">
                      <div
                        className="w-1/2 rounded-t bg-brand-600 transition-all group-hover:bg-brand-700"
                        style={{ height: `${Math.max(point.uniqueLogins > 0 ? 6 : 2, loginPct)}%` }}
                      />
                      <div
                        className="w-1/2 rounded-t bg-amber-400 transition-all group-hover:bg-amber-500"
                        style={{ height: `${Math.max(point.signups > 0 ? 6 : 2, signupPct)}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
            <div className="mt-2 flex justify-between text-[11px] text-slate-400">
              <span>{series[0] ? formatDateShort(series[0].date) : ''}</span>
              <span>
                {series[Math.floor(series.length / 2)]
                  ? formatDateShort(series[Math.floor(series.length / 2)].date)
                  : ''}
              </span>
              <span>{series[series.length - 1] ? formatDateShort(series[series.length - 1].date) : ''}</span>
            </div>
          </div>

          {/* Plans & Product Adoption */}
          <div className="space-y-4">
            <div className="rounded-2xl border border-sand-200 bg-white p-5 shadow-sm">
              <h2 className="text-sm font-bold text-slate-900">Distribuição de Planos</h2>
              <div className="mt-3 space-y-2 text-xs">
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Trial 14 dias ativo</span>
                  <span className="font-bold text-sky-700">{kpis.plans.trial_ativo}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Free (Trial expirado)</span>
                  <span className="font-bold text-slate-700">{kpis.plans.free}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Casal Premium Pago</span>
                  <span className="font-bold text-brand-700">{kpis.plans.premium_pago}</span>
                </div>
                <div className="flex items-center justify-between">
                  <span className="text-slate-600">Premium Vitalício</span>
                  <span className="font-bold text-amber-700">{kpis.plans.vitalicio}</span>
                </div>
              </div>
            </div>

            <div className="rounded-2xl border border-sand-200 bg-white p-5 shadow-sm">
              <h2 className="text-sm font-bold text-slate-900">
                Adoção por Módulo (Sem Valores)
              </h2>
              <div className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <div className="rounded-xl bg-sand-50 p-2.5">
                  <p className="text-slate-500">Lançamentos (período)</p>
                  <p className="text-lg font-extrabold text-slate-900">
                    {adoption.transactionsInPeriod}
                  </p>
                </div>
                <div className="rounded-xl bg-sand-50 p-2.5">
                  <p className="text-slate-500">Contas</p>
                  <p className="text-lg font-extrabold text-slate-900">
                    {adoption.accountsTotal}
                  </p>
                </div>
                <div className="rounded-xl bg-sand-50 p-2.5">
                  <p className="text-slate-500">Cartões</p>
                  <p className="text-lg font-extrabold text-slate-900">{adoption.cardsTotal}</p>
                </div>
                <div className="rounded-xl bg-sand-50 p-2.5">
                  <p className="text-slate-500">Metas / Dívidas</p>
                  <p className="text-lg font-extrabold text-slate-900">
                    {adoption.goalsTotal} / {adoption.debtsTotal}
                  </p>
                </div>
              </div>
            </div>
          </div>
        </section>

        {/* Expiring Trials Alert */}
        {expiringTrials.length > 0 && (
          <section className="rounded-2xl border border-amber-200 bg-amber-50 p-4">
            <h2 className="text-sm font-bold text-amber-900">
              Trials expirando nos próximos 3 dias ({expiringTrials.length})
            </h2>
            <div className="mt-2 flex flex-wrap gap-2">
              {expiringTrials.map((t) => (
                <div
                  key={t.coupleId}
                  className="flex items-center gap-2 rounded-xl border border-amber-200 bg-white px-3 py-1.5 text-xs"
                >
                  <span className="font-semibold text-slate-800">{t.nome}</span>
                  <span className="text-amber-700">
                    ({t.diasRestantes === 0 ? 'expira hoje' : `em ${t.diasRestantes}d`})
                  </span>
                </div>
              ))}
            </div>
          </section>
        )}

        {/* Users Directory Table */}
        <section className="rounded-2xl border border-sand-200 bg-white p-5 shadow-sm">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <h2 className="text-sm font-bold text-slate-900">
                Usuários & Espaços ({filteredUsers.length})
              </h2>
              <p className="text-xs text-slate-500">
                Apenas metadados cadastrais e de acesso (em conformidade LGPD)
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search className="pointer-events-none absolute left-2.5 top-2 h-3.5 w-3.5 text-slate-400" />
                <input
                  type="text"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                  placeholder="Buscar nome ou e-mail..."
                  className="rounded-xl border border-sand-200 py-1.5 pl-8 pr-3 text-xs text-slate-800 focus:border-brand-600 focus:outline-none"
                />
              </div>

              <select
                value={userFilter}
                onChange={(e) => setUserFilter(e.target.value as typeof userFilter)}
                className="rounded-xl border border-sand-200 bg-white px-2.5 py-1.5 text-xs text-slate-700"
              >
                <option value="all">Todos</option>
                <option value="active">Ativos</option>
                <option value="inactive14d">Inativos &gt;14d</option>
                <option value="casal">Casal Vinculado</option>
                <option value="solo">Modo Solo</option>
                <option value="trial">Trial Ativo</option>
                <option value="premium">Premium Pago</option>
                <option value="vitalicio">Vitalício</option>
                <option value="deleted">Excluídos LGPD</option>
              </select>

              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 rounded-xl border border-sand-200 bg-sand-50 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-sand-100"
              >
                <Download className="h-3.5 w-3.5" />
                Exportar CSV
              </button>
            </div>
          </div>

          <div className="mt-4 overflow-x-auto">
            <table className="w-full min-w-[760px] text-left text-xs">
              <thead>
                <tr className="border-b border-sand-200 text-[11px] uppercase tracking-wide text-slate-500">
                  <th className="py-2 pr-3">Usuário</th>
                  <th className="py-2 pr-3">Cadastro</th>
                  <th className="py-2 pr-3">Último Login</th>
                  <th className="py-2 pr-3">Espaço</th>
                  <th className="py-2 pr-3">Plano</th>
                  <th className="py-2 pr-3 text-right">Lançamentos</th>
                  <th className="py-2 text-right">Ações Admin</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-sand-100">
                {filteredUsers.map((u) => {
                  const badge = PLAN_BADGE[u.planoStatus];
                  return (
                    <tr key={u.userId} className="hover:bg-sand-50/70">
                      <td className="py-2.5 pr-3">
                        <p className="font-semibold text-slate-900">
                          {u.nome}
                          {u.excluidoLgpd && (
                            <span className="ml-1.5 rounded bg-rose-100 px-1.5 py-0.5 text-[10px] font-semibold text-rose-700">
                              LGPD Excluído
                            </span>
                          )}
                        </p>
                        <p className="text-[11px] text-slate-500">{u.email}</p>
                      </td>
                      <td className="py-2.5 pr-3 text-slate-600">
                        {formatDateTimePt(u.createdAt)}
                      </td>
                      <td className="py-2.5 pr-3 font-medium text-slate-700">
                        {formatDateTimePt(u.ultimoLoginEm)}
                      </td>
                      <td className="py-2.5 pr-3">
                        <span className="font-medium text-slate-800">
                          {u.coupleNome ?? '—'}
                        </span>
                        <span className="ml-1.5 rounded bg-sand-100 px-1.5 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                          {u.modo}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3">
                        <span
                          className={`inline-flex rounded-full border px-2 py-0.5 text-[11px] font-semibold ${badge.className}`}
                        >
                          {badge.label}
                        </span>
                      </td>
                      <td className="py-2.5 pr-3 text-right font-semibold text-slate-700">
                        {u.lancamentosCount}
                      </td>
                      <td className="py-2.5 text-right">
                        {u.coupleId && !u.excluidoLgpd ? (
                          <div className="inline-flex items-center gap-1.5">
                            {u.planoStatus === 'vitalicio' ? (
                              <button
                                type="button"
                                disabled={actionBusy === `${u.coupleId}:revoke_lifetime`}
                                onClick={() =>
                                  void handlePlanAction(
                                    u.coupleId!,
                                    u.coupleNome ?? u.nome,
                                    'revoke_lifetime',
                                  )
                                }
                                className="rounded-lg border border-rose-200 bg-rose-50 px-2 py-1 text-[11px] font-semibold text-rose-700 hover:bg-rose-100 disabled:opacity-50"
                              >
                                Revogar Vitalício
                              </button>
                            ) : (
                              <button
                                type="button"
                                disabled={actionBusy === `${u.coupleId}:grant_lifetime`}
                                onClick={() =>
                                  void handlePlanAction(
                                    u.coupleId!,
                                    u.coupleNome ?? u.nome,
                                    'grant_lifetime',
                                  )
                                }
                                className="rounded-lg border border-amber-200 bg-amber-50 px-2 py-1 text-[11px] font-semibold text-amber-800 hover:bg-amber-100 disabled:opacity-50"
                              >
                                Dar Vitalício
                              </button>
                            )}
                            <button
                              type="button"
                              disabled={actionBusy === `${u.coupleId}:extend_trial_14d`}
                              onClick={() =>
                                void handlePlanAction(
                                  u.coupleId!,
                                  u.coupleNome ?? u.nome,
                                  'extend_trial_14d',
                                )
                              }
                              className="rounded-lg border border-sky-200 bg-sky-50 px-2 py-1 text-[11px] font-semibold text-sky-800 hover:bg-sky-100 disabled:opacity-50"
                            >
                              +14d Trial
                            </button>
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })}
                {filteredUsers.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-slate-400">
                      <UserCheck className="mx-auto mb-1 h-5 w-5 text-slate-300" />
                      Nenhum usuário encontrado para esse filtro.
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          </div>
        </section>
      </main>
    </div>
  );
}
