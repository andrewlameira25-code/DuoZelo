'use client';

import { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  AlertTriangle,
  ArrowDownCircle,
  ArrowLeftRight,
  ArrowUpCircle,
  Check,
  Copy,
  HeartHandshake,
  HelpCircle,
  Link2,
  Loader2,
  LogOut,
  MessageCircle,
  Pencil,
  Plus,
  Scale,
  Send,
  Trash2,
  Users,
  Wallet,
} from 'lucide-react';
import { MODELOS_DIVISAO, formatarBRL, type ModeloDivisao } from '@duozelo/shared';
import {
  apiFetch,
  ApiClientError,
  setAccessToken,
  type AccountItem,
  type AgreementResponse,
  type AnalyticsResponse,
  type BillingStatusResponse,
  type BootstrapResponse,
  type BudgetsResponse,
  type CardsResponse,
  type CashflowProjectionResponse,
  type CategoryItem,
  type CoupleDetails,
  type CoupleSummary,
  type CoupleXRayResponse,
  type DebtsResponse,
  type GenerosityResponse,
  type GoalItem,
  type MeetingAgendaResponse,
  type MeetingMinuteItem,
  type NotificationsResponse,
  type RecurringItem,
  type SettlementSummaryResponse,
  type TransactionItem,
  type UserSummary,
} from '@/lib/api';
import { AccountModal } from '@/components/AccountModal';
import { TransactionModal } from '@/components/TransactionModal';
import { AnalyticsSection } from '@/components/AnalyticsSection';
import { SettlementsTab } from '@/components/SettlementsTab';
import { BudgetsAndRecurringsTab } from '@/components/BudgetsAndRecurringsTab';
import { GoalsTab } from '@/components/GoalsTab';
import { NotificationsBell } from '@/components/NotificationsBell';
import { ReportsTab } from '@/components/ReportsTab';
import { RelationshipTab } from '@/components/RelationshipTab';
import { CardsTab } from '@/components/CardsTab';
import { DebtsAndImportTab } from '@/components/DebtsAndImportTab';
import { BillingCard } from '@/components/BillingCard';
import { NaturalInputBar } from '@/components/NaturalInputBar';
import { GenerosityTab } from '@/components/GenerosityTab';
import { LearnAndBadgesTab } from '@/components/LearnAndBadgesTab';
import { CoupleFeatureGate } from '@/components/CoupleFeatureGate';
import { ProductTour, type TourStep } from '@/components/ProductTour';

const LABELS_MODELOS: Record<ModeloDivisao, string> = {
  junto: 'Tudo junto (100% comum)',
  '50-50': '50 / 50 (igual)',
  proporcional: 'Proporcional à renda',
  'por-categoria': 'Por categoria',
  mesada: 'Mesada / valor livre igual',
  hibrido: 'Híbrido (essenciais comuns)',
};

type TabKey =
  | 'extrato'
  | 'cartoes'
  | 'acertos'
  | 'orcamento'
  | 'metas'
  | 'dividas'
  | 'relatorios'
  | 'reuniao'
  | 'aprender'
  | 'generosidade'
  | 'config';

function getCurrentMonth(): string {
  const now = new Date();
  return `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`;
}

export default function AppDashboardPage() {
  const router = useRouter();
  const [tab, setTab] = useState<TabKey>('extrato');
  const [user, setUser] = useState<UserSummary | null>(null);
  const [couples, setCouples] = useState<CoupleSummary[]>([]);
  const [activeCouple, setActiveCouple] = useState<CoupleDetails | null>(null);

  const [competencia, setCompetencia] = useState(getCurrentMonth);
  const [escopoFiltro, setEscopoFiltro] = useState<'todos' | 'comum' | 'individual'>('todos');
  const [saldoConsolidado, setSaldoConsolidado] = useState(0);
  const [accounts, setAccounts] = useState<AccountItem[]>([]);
  const [categories, setCategories] = useState<CategoryItem[]>([]);
  const [resumoMes, setResumoMes] = useState({ receitas: 0, despesas: 0, balanco: 0 });
  const [transactions, setTransactions] = useState<TransactionItem[]>([]);
  const [analytics, setAnalytics] = useState<AnalyticsResponse | null>(null);
  const [settlement, setSettlement] = useState<SettlementSummaryResponse | null>(null);
  const [budgets, setBudgets] = useState<BudgetsResponse | null>(null);
  const [recurrings, setRecurrings] = useState<RecurringItem[]>([]);
  const [goals, setGoals] = useState<GoalItem[]>([]);
  const [notifications, setNotifications] = useState<NotificationsResponse | null>(null);
  const [agreement, setAgreement] = useState<AgreementResponse | null>(null);
  const [agenda, setAgenda] = useState<MeetingAgendaResponse | null>(null);
  const [atas, setAtas] = useState<MeetingMinuteItem[]>([]);
  const [cashflow, setCashflow] = useState<CashflowProjectionResponse | null>(null);
  const [xray, setXray] = useState<CoupleXRayResponse | null>(null);
  const [cardsData, setCardsData] = useState<CardsResponse | null>(null);
  const [debtsData, setDebtsData] = useState<DebtsResponse | null>(null);
  const [billing, setBilling] = useState<BillingStatusResponse | null>(null);
  const [generosity, setGenerosity] = useState<GenerosityResponse | null>(null);
  const [commentTxId, setCommentTxId] = useState<string | null>(null);
  const [commentText, setCommentText] = useState('');
  const [commentEmoji, setCommentEmoji] = useState('😄');

  const [loading, setLoading] = useState(true);
  const [showAccountModal, setShowAccountModal] = useState(false);
  const [editingAccount, setEditingAccount] = useState<AccountItem | null>(null);
  const [showTxModal, setShowTxModal] = useState(false);
  const [savingModel, setSavingModel] = useState(false);
  const [creatingInvite, setCreatingInvite] = useState(false);
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [showTour, setShowTour] = useState(false);
  const [deleteModalOpen, setDeleteModalOpen] = useState(false);
  const [deleteConfirmText, setDeleteConfirmText] = useState('');
  const [deletingAccount, setDeletingAccount] = useState(false);
  const [deleteError, setDeleteError] = useState<string | null>(null);

  const loadFinanceData = useCallback(
    async (coupleId: string, month: string, escopo: 'todos' | 'comum' | 'individual') => {
      const qs = new URLSearchParams({ competencia: month });
      if (escopo !== 'todos') qs.set('escopo', escopo);

      const data = await apiFetch<BootstrapResponse>(
        `/api/v1/couples/${coupleId}/dashboard/bootstrap?${qs.toString()}`,
      );

      setActiveCouple(data.couple);
      setSaldoConsolidado(data.accounts.saldoConsolidado);
      setAccounts(data.accounts.contas);
      setCategories(data.categories);
      setResumoMes(data.transactions.resumo);
      setTransactions(data.transactions.transacoes);
      setAnalytics(data.analytics);
      setSettlement(data.settlement);
      setBudgets(data.budgets);
      setRecurrings(data.recurrings);
      setGoals(data.goals);
      setNotifications(data.notifications);
      setAgreement(data.agreement);
      setAgenda(data.agenda);
      setAtas(data.atas);
      setCashflow(data.cashflow);
      setXray(data.xray);
      setCardsData(data.cards);
      setDebtsData(data.debts);
      setBilling(data.billing);
      setGenerosity(data.generosity);
    },
    [],
  );

  const loadCoupleWorkspace = useCallback(
    async (coupleId: string, month = competencia, escopo = escopoFiltro) => {
      await loadFinanceData(coupleId, month, escopo);
    },
    [competencia, escopoFiltro, loadFinanceData],
  );

  useEffect(() => {
    async function bootstrap() {
      try {
        const me = await apiFetch<{ user: UserSummary; couples: CoupleSummary[] }>(
          '/api/v1/auth/me',
        );
        setUser(me.user);
        setCouples(me.couples);
        try {
          const seenKey = `duozelo_tour_v1_done_${me.user.id}`;
          if (!window.localStorage.getItem(seenKey)) {
            setShowTour(true);
          }
        } catch {
          // ignore storage access errors in private mode
        }
        if (me.couples[0]) {
          const cid = me.couples[0].coupleId;
          const params = new URLSearchParams(window.location.search);
          const orderNsu = params.get('order_nsu');
          if (params.get('pagamento') === 'retorno' && orderNsu) {
            try {
              const check = await apiFetch<{ paid: boolean }>(
                `/api/v1/couples/${cid}/billing/verify/${orderNsu}`,
                {
                  method: 'POST',
                  body: JSON.stringify({
                    transactionNsu: params.get('transaction_nsu') || undefined,
                    slug: params.get('slug') || undefined,
                  }),
                },
              );
              if (check.paid) {
                setFeedback('🎉 Pagamento confirmado pela InfinitePay! Plano Casal Premium ativado.');
              }
            } catch {
              // Ignora se ainda pendente
            }
          }
          await loadCoupleWorkspace(cid);
        }
      } catch {
        router.replace('/login');
      } finally {
        setLoading(false);
      }
    }
    void bootstrap();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function refreshAll() {
    if (!activeCouple) return;
    const me = await apiFetch<{ user: UserSummary; couples: CoupleSummary[] }>('/api/v1/auth/me');
    setUser(me.user);
    await loadFinanceData(activeCouple.id, competencia, escopoFiltro);
  }

  async function handleFilterChange(
    nextMonth: string,
    nextEscopo: 'todos' | 'comum' | 'individual',
  ) {
    setCompetencia(nextMonth);
    setEscopoFiltro(nextEscopo);
    if (activeCouple) {
      await loadFinanceData(activeCouple.id, nextMonth, nextEscopo);
    }
  }

  async function handleAddComment(txId: string) {
    if (!activeCouple || !commentText.trim()) return;
    await apiFetch(`/api/v1/couples/${activeCouple.id}/transactions/${txId}/comments`, {
      method: 'POST',
      body: JSON.stringify({ texto: commentText.trim(), emoji: commentEmoji }),
    });
    setCommentTxId(null);
    setCommentText('');
    await loadFinanceData(activeCouple.id, competencia, escopoFiltro);
  }

  async function handleToggleGenerosidade() {
    if (!activeCouple) return;
    const nextValue = !activeCouple.generosidadeAtiva;
    await apiFetch(`/api/v1/couples/${activeCouple.id}`, {
      method: 'PATCH',
      body: JSON.stringify({ generosidadeAtiva: nextValue }),
    });
    await loadFinanceData(activeCouple.id, competencia, escopoFiltro);
    if (!nextValue && tab === 'generosidade') setTab('config');
    setFeedback(
      nextValue
        ? 'Módulo Generosidade / Mordomia ativado no menu superior!'
        : 'Módulo Generosidade ocultado.',
    );
  }

  async function handleArchiveAccount(acc: AccountItem) {
    if (!activeCouple) return;
    if (
      !window.confirm(
        `Arquivar a conta "${acc.nome}"? Ela sairá da lista e do saldo consolidado, mantendo o histórico antigo.`,
      )
    ) {
      return;
    }
    setFeedback(null);
    try {
      await apiFetch(`/api/v1/couples/${activeCouple.id}/accounts/${acc.id}`, {
        method: 'DELETE',
      });
      await loadFinanceData(activeCouple.id, competencia, escopoFiltro);
      setFeedback(`Conta "${acc.nome}" arquivada com sucesso.`);
    } catch (err) {
      setFeedback(err instanceof ApiClientError ? err.message : 'Erro ao arquivar conta.');
    }
  }

  async function handleDeleteTx(txId: string) {
    if (!activeCouple) return;
    setFeedback(null);
    try {
      await apiFetch(`/api/v1/couples/${activeCouple.id}/transactions/${txId}`, {
        method: 'DELETE',
      });
      await loadFinanceData(activeCouple.id, competencia, escopoFiltro);
      setFeedback('Lançamento excluído e saldo estornado com segurança.');
    } catch (err) {
      setFeedback(err instanceof ApiClientError ? err.message : 'Erro ao excluir lançamento.');
    }
  }

  async function handleChangeModelo(modelo: ModeloDivisao) {
    if (!activeCouple) return;
    setSavingModel(true);
    setFeedback(null);
    try {
      const updated = await apiFetch<CoupleDetails>(`/api/v1/couples/${activeCouple.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ modeloDivisao: modelo }),
      });
      setActiveCouple(updated);
      await loadFinanceData(activeCouple.id, competencia, escopoFiltro);
      setFeedback('Modelo de divisão atualizado.');
    } catch (err) {
      setFeedback(err instanceof ApiClientError ? err.message : 'Erro ao atualizar modelo.');
    } finally {
      setSavingModel(false);
    }
  }

  async function handleGenerateInvite() {
    if (!activeCouple) return;
    setCreatingInvite(true);
    setFeedback(null);
    try {
      const invite = await apiFetch<{ token: string; expiraEm: string }>(
        `/api/v1/couples/${activeCouple.id}/invites`,
        { method: 'POST', body: JSON.stringify({}) },
      );
      setInviteLink(`${window.location.origin}/convite/${invite.token}`);
      await loadCoupleWorkspace(activeCouple.id);
    } catch (err) {
      setFeedback(err instanceof ApiClientError ? err.message : 'Erro ao gerar convite.');
    } finally {
      setCreatingInvite(false);
    }
  }

  async function handleCopyInvite() {
    if (!inviteLink) return;
    await navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  async function handleLogout() {
    await apiFetch('/api/v1/auth/logout', { method: 'POST', skipAuthRefresh: true });
    setAccessToken(null);
    router.replace('/login');
  }

  function handleCloseTour() {
    setShowTour(false);
    if (user?.id) {
      try {
        window.localStorage.setItem(`duozelo_tour_v1_done_${user.id}`, '1');
      } catch {
        // ignore storage errors
      }
    }
  }

  async function handleConfirmDeleteMyAccount() {
    if (deleteConfirmText.trim().toUpperCase() !== 'EXCLUIR') return;
    setDeletingAccount(true);
    setDeleteError(null);
    try {
      await apiFetch('/api/v1/auth/me', { method: 'DELETE' });
      setAccessToken(null);
      router.replace('/');
    } catch (err) {
      setDeleteError(
        err instanceof Error ? err.message : 'Não foi possível excluir sua conta agora.',
      );
      setDeletingAccount(false);
    }
  }

  const tourSteps: TourStep[] = [
    {
      id: 'welcome',
      badge: 'Passo 1 de 6 · Boas-vindas',
      title: 'Bem-vindo(a) ao DuoZelo!',
      description:
        'Aqui você organiza sua vida financeira em segundos — sem planilhas e sem perder sua privacidade. Você pode usar sozinho (Modo Solo) ou convidar seu par quando quiser.',
      tip: 'Este tour leva menos de 45 segundos e você pode revê-lo clicando no ícone "?" no topo.',
    },
    {
      id: 'create-account',
      selector: '[data-tour="primary-action"]',
      tab: 'extrato',
      badge: 'Passo 2 de 6 · 1ª Conta',
      title: '1. Crie sua 1ª Conta ou Carteira',
      description:
        'Comece cadastrando onde seu dinheiro fica (ex.: Nubank, Itaú, Carteira). Em cada conta você escolhe se ela é Privada (só você vê), Agregada ou Compartilhada.',
      tip: 'Sem conta cadastrada não é possível registrar lançamentos — leve 10 segundos para criar a primeira.',
    },
    {
      id: 'income',
      selector: '[data-tour="primary-action"]',
      tab: 'extrato',
      badge: 'Passo 3 de 6 · Recebimento',
      title: '2. Cadastre um Recebimento (Entrada)',
      description:
        'Use o botão "+ Lançar" para registrar seu salário, freela ou qualquer entrada de dinheiro. Assim seu saldo e o resumo do mês já começam no valor real.',
      tip: 'Você também pode escolher se a entrada é individual ou comum do casal.',
    },
    {
      id: 'quick-expense',
      selector: '[data-tour="quick-entry"]',
      tab: 'extrato',
      badge: 'Passo 4 de 6 · Gasto Rápido',
      title: '3. Registre Gastos em 5 segundos',
      description:
        'Na barra inteligente, basta digitar como você fala — por exemplo: "mercado 180" ou "uber 32". O DuoZelo identifica o valor, a categoria e atualiza seu saldo na hora.',
      tip: 'Funciona também para entradas: tente digitar "salário 4500"!',
    },
    {
      id: 'tabs',
      selector: '[data-tour="nav-tabs"]',
      tab: 'extrato',
      badge: 'Passo 5 de 6 · Módulos',
      title: '4. Cartões, Metas, Dívidas e Raio-X',
      description:
        'Navegue pelas abas para controlar faturas parceladas, metas de viagem/casa, simulador de saída das dívidas (Bola de Neve × Avalanche) e seu Raio-X financeiro.',
    },
    {
      id: 'invite',
      selector: '[data-tour="invite-partner"]',
      tab: 'config',
      badge: 'Passo 6 de 6 · Casal / Família',
      title: '5. Quer compartilhar com seu par ou família?',
      description:
        'Caso queira compartilhar sua vida financeira com seu parceiro(a), gere o link de convite aqui e envie pelo WhatsApp. Na hora vocês desbloqueiam Acertos do Mês, Metas do Casal e Acordo.',
      tip: 'Suas contas marcadas como "Privadas" continuam 100% invisíveis mesmo após vincular o casal.',
      ...(accounts.length === 0
        ? {
            ctaLabel: 'Fazer agora (criar minha 1ª conta)',
            onCta: () => {
              setTab('extrato');
              setShowAccountModal(true);
            },
          }
        : {}),
    },
  ];

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-2 text-sm text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        Carregando seu espaço DuoZelo...
      </div>
    );
  }

  const usableAccountsCount = accounts.filter((a) => a.podeVerExtrato).length;

  return (
    <div className="min-h-screen pb-16">
      <header className="border-b border-sand-200 bg-white">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-700 text-white">
              <HeartHandshake className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-slate-900">
                {activeCouple?.nome || 'DuoZelo'}
              </p>
              <p className="text-xs text-slate-500">
                Olá, {user?.nome} · {activeCouple?.modoSolo ? 'Modo Solo' : 'Casal Vinculado'}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {usableAccountsCount > 0 ? (
              <button
                type="button"
                data-tour="primary-action"
                onClick={() => setShowTxModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-brand-800"
              >
                <Plus className="h-4 w-4" />
                Lançar
              </button>
            ) : (
              <button
                type="button"
                data-tour="primary-action"
                onClick={() => setShowAccountModal(true)}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-brand-800"
              >
                <Plus className="h-4 w-4" />
                Criar 1ª conta
              </button>
            )}

            <button
              type="button"
              onClick={() => setShowTour(true)}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
              title="Rever Tour Guiado"
            >
              <HelpCircle className="h-4 w-4" />
            </button>

            {activeCouple && (
              <NotificationsBell
                coupleId={activeCouple.id}
                modoSolo={activeCouple.modoSolo}
                data={notifications}
                onRefresh={refreshAll}
              />
            )}

            <button
              type="button"
              onClick={() => void handleLogout()}
              className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-2.5 py-2 text-xs font-medium text-slate-600 hover:bg-slate-50"
              title="Sair"
            >
              <LogOut className="h-4 w-4" />
            </button>
          </div>
        </div>

        <nav
          data-tour="nav-tabs"
          className="mx-auto flex max-w-5xl gap-1 overflow-x-auto px-4 sm:px-6"
        >
          {[
            { key: 'extrato' as const, label: 'Visão Geral' },
            { key: 'cartoes' as const, label: `Cartões (${cardsData?.cartoes.length ?? 0})` },
            { key: 'acertos' as const, label: 'Acertos' },
            { key: 'orcamento' as const, label: 'Orçamento & Fixas' },
            { key: 'metas' as const, label: `Metas (${goals.length})` },
            { key: 'dividas' as const, label: 'Dívidas & CSV' },
            { key: 'relatorios' as const, label: 'Relatórios' },
            { key: 'reuniao' as const, label: 'Reunião & Acordo' },
            { key: 'aprender' as const, label: 'Conquistas' },
            ...(activeCouple?.generosidadeAtiva
              ? [{ key: 'generosidade' as const, label: 'Generosidade' }]
              : []),
            {
              key: 'config' as const,
              label: `${activeCouple?.modoSolo ? 'Contas & Perfil' : 'Contas & Casal'} (${accounts.length})`,
            },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => setTab(item.key)}
              className={`shrink-0 border-b-2 px-3 py-2.5 text-xs font-semibold transition ${
                tab === item.key
                  ? 'border-brand-700 text-brand-800'
                  : 'border-transparent text-slate-500 hover:text-slate-800'
              }`}
            >
              {item.label}
            </button>
          ))}
        </nav>
      </header>

      <main className="mx-auto max-w-5xl space-y-6 px-4 py-6 sm:px-6">
        {couples.length > 1 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500">Espaço ativo:</span>
            {couples.map((c) => (
              <button
                key={c.coupleId}
                type="button"
                onClick={() => void loadCoupleWorkspace(c.coupleId)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  activeCouple?.id === c.coupleId
                    ? 'bg-brand-700 text-white'
                    : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50'
                }`}
              >
                {c.nome}{' '}
                <span className="opacity-75">
                  ({(c.membrosCount ?? 1) >= 2 ? 'Casal' : 'Solo'})
                </span>
              </button>
            ))}
          </div>
        )}

        {billing?.statusEfetivo === 'trial' && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-sky-200 bg-sky-50 px-4 py-2.5 text-xs text-sky-900">
            <span>
              <strong>Trial Casal Premium ativo:</strong> faltam{' '}
              <strong>
                {billing.diasRestantesTrial}{' '}
                {billing.diasRestantesTrial === 1 ? 'dia' : 'dias'}
              </strong>{' '}
              de acesso completo liberado para vocês dois.
            </span>
            <button
              type="button"
              onClick={() => setTab('config')}
              className="rounded-lg bg-sky-800 px-3 py-1 font-semibold text-white hover:bg-sky-900"
            >
              Ver planos
            </button>
          </div>
        )}

        {billing?.statusEfetivo === 'free' && (
          <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-amber-200 bg-amber-50 px-4 py-2.5 text-xs text-amber-900">
            <span>
              <strong>Plano Free:</strong> até 2 contas, 1 cartão, 3 orçamentos e 1 meta.
              Ative o Casal Premium para liberar tudo para os dois titulares.
            </span>
            <button
              type="button"
              onClick={() => setTab('config')}
              className="rounded-lg bg-brand-700 px-3 py-1 font-semibold text-white hover:bg-brand-800"
            >
              Assinar Premium
            </button>
          </div>
        )}

        {feedback && (
          <div className="rounded-xl border border-brand-100 bg-brand-50 px-4 py-3 text-xs font-medium text-brand-800">
            {feedback}
          </div>
        )}

        {tab === 'extrato' && activeCouple && (
          <div className="space-y-6">
            <div data-tour="quick-entry">
              <NaturalInputBar
                coupleId={activeCouple.id}
                accounts={accounts}
                categories={categories}
                onCreated={async () => {
                  await loadFinanceData(activeCouple.id, competencia, escopoFiltro);
                  setFeedback('Lançamento inteligente registrado!');
                }}
              />
            </div>

            <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
              <div className="rounded-2xl border border-sand-200 bg-white p-4 shadow-xs">
                <p className="text-xs font-medium text-slate-500">Saldo Consolidado</p>
                <p className="mt-1 text-xl font-extrabold text-slate-900">
                  {formatarBRL(saldoConsolidado)}
                </p>
              </div>
              <div className="rounded-2xl border border-sand-200 bg-white p-4 shadow-xs">
                <p className="text-xs font-medium text-slate-500">Receitas ({competencia})</p>
                <p className="mt-1 text-xl font-extrabold text-brand-700">
                  {formatarBRL(resumoMes.receitas)}
                </p>
              </div>
              <div className="rounded-2xl border border-sand-200 bg-white p-4 shadow-xs">
                <p className="text-xs font-medium text-slate-500">Despesas ({competencia})</p>
                <p className="mt-1 text-xl font-extrabold text-rose-600">
                  {formatarBRL(resumoMes.despesas)}
                </p>
              </div>
              <div className="rounded-2xl border border-sand-200 bg-white p-4 shadow-xs">
                <p className="text-xs font-medium text-slate-500">Balanço do Mês</p>
                <p
                  className={`mt-1 text-xl font-extrabold ${
                    resumoMes.balanco >= 0 ? 'text-brand-700' : 'text-rose-600'
                  }`}
                >
                  {formatarBRL(resumoMes.balanco)}
                </p>
              </div>
            </section>

            {accounts.length === 0 ? (
              <div className="rounded-2xl border border-dashed border-brand-200 bg-white p-8 text-center">
                <Wallet className="mx-auto h-9 w-9 text-brand-700" />
                <h2 className="mt-3 text-base font-bold text-slate-900">
                  Comece criando sua primeira conta
                </h2>
                <p className="mx-auto mt-1 max-w-md text-xs text-slate-600">
                  Você escolhe se ela é compartilhada, saldo agregado ou privada — e já
                  libera o lançamento em até 3 toques.
                </p>
                <button
                  type="button"
                  onClick={() => setShowAccountModal(true)}
                  className="mt-4 inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2.5 text-xs font-semibold text-white hover:bg-brand-800"
                >
                  <Plus className="h-4 w-4" />
                  Criar 1ª conta agora
                </button>
              </div>
            ) : (
              <section className="rounded-2xl border border-sand-200 bg-white p-5 shadow-xs">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <h2 className="text-sm font-bold text-slate-900">Extrato do Mês</h2>
                  <div className="flex flex-wrap items-center gap-2">
                    <input
                      type="month"
                      value={competencia}
                      onChange={(e) => void handleFilterChange(e.target.value, escopoFiltro)}
                      className="rounded-lg border border-slate-200 px-2.5 py-1.5 text-xs font-medium text-slate-700"
                    />
                    <div className="flex rounded-lg bg-sand-100 p-0.5 text-xs">
                      {(['todos', 'comum', 'individual'] as const).map((esc) => (
                        <button
                          key={esc}
                          type="button"
                          onClick={() => void handleFilterChange(competencia, esc)}
                          className={`rounded-md px-2.5 py-1 font-medium capitalize ${
                            escopoFiltro === esc
                              ? 'bg-white text-slate-900 shadow-2xs'
                              : 'text-slate-600'
                          }`}
                        >
                          {esc}
                        </button>
                      ))}
                    </div>
                  </div>
                </div>

                {transactions.length === 0 ? (
                  <p className="py-10 text-center text-xs text-slate-500">
                    Nenhum lançamento encontrado em {competencia}. Clique em{' '}
                    <strong>+ Lançar</strong> para registrar o primeiro.
                  </p>
                ) : (
                  <ul className="mt-4 divide-y divide-sand-100">
                    {transactions.map((tx) => (
                      <li key={tx.id} className="py-3">
                        <div className="flex items-center justify-between gap-3">
                          <div className="flex items-center gap-3">
                            {tx.tipo === 'receita' ? (
                              <ArrowUpCircle className="h-5 w-5 shrink-0 text-brand-600" />
                            ) : tx.tipo === 'despesa' ? (
                              <ArrowDownCircle className="h-5 w-5 shrink-0 text-rose-500" />
                            ) : (
                              <ArrowLeftRight className="h-5 w-5 shrink-0 text-slate-500" />
                            )}
                            <div>
                              <p className="text-sm font-semibold text-slate-900">
                                {tx.descricao || tx.categoria?.nome || tx.tipo}
                              </p>
                              <p className="text-xs text-slate-500">
                                {new Date(tx.data).toLocaleDateString('pt-BR', {
                                  timeZone: 'UTC',
                                })}
                                {tx.conta ? ` · ${tx.conta.nome}` : ''}
                                {tx.contaDestino ? ` → ${tx.contaDestino.nome}` : ''}
                                {tx.categoria ? ` · ${tx.categoria.nome}` : ''}
                                {tx.autor ? ` · por ${tx.autor.nome}` : ''}
                              </p>
                            </div>
                          </div>

                          <div className="flex items-center gap-2">
                            <div className="text-right">
                              <p
                                className={`text-sm font-bold ${
                                  tx.tipo === 'receita'
                                    ? 'text-brand-700'
                                    : tx.tipo === 'despesa'
                                      ? 'text-rose-600'
                                      : 'text-slate-700'
                                }`}
                              >
                                {tx.tipo === 'despesa' ? '- ' : tx.tipo === 'receita' ? '+ ' : ''}
                                {formatarBRL(tx.valor)}
                              </p>
                              <span className="text-[10px] font-semibold uppercase text-slate-400">
                                {tx.escopo}
                              </span>
                            </div>

                            <button
                              type="button"
                              onClick={() =>
                                setCommentTxId(commentTxId === tx.id ? null : tx.id)
                              }
                              className="rounded-lg p-1.5 text-slate-400 hover:bg-sand-100 hover:text-brand-700"
                              title="Comentar lançamento"
                            >
                              <MessageCircle className="h-4 w-4" />
                            </button>

                            {tx.podeExcluir && (
                              <button
                                type="button"
                                onClick={() => void handleDeleteTx(tx.id)}
                                className="rounded-lg p-1.5 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                                title="Excluir e estornar saldo"
                              >
                                <Trash2 className="h-4 w-4" />
                              </button>
                            )}
                          </div>
                        </div>

                        {(tx.comentarios?.length ?? 0) > 0 && (
                          <div className="mt-2 ml-8 space-y-1">
                            {tx.comentarios!.map((c) => (
                              <p
                                key={c.id}
                                className="inline-flex items-center gap-1.5 rounded-lg bg-sand-50 px-2.5 py-1 text-[11px] text-slate-700"
                              >
                                {c.emoji && <span>{c.emoji}</span>}
                                <strong>{c.autorNome}:</strong> {c.texto}
                              </p>
                            ))}
                          </div>
                        )}

                        {commentTxId === tx.id && (
                          <div className="mt-2 ml-8 flex items-center gap-1.5">
                            <select
                              value={commentEmoji}
                              onChange={(e) => setCommentEmoji(e.target.value)}
                              className="rounded-lg border border-slate-200 bg-white px-1.5 py-1 text-xs"
                            >
                              {['😄', '❤️', '🙏', '🛒', '🎁', '✅'].map((em) => (
                                <option key={em} value={em}>
                                  {em}
                                </option>
                              ))}
                            </select>
                            <input
                              type="text"
                              value={commentText}
                              onChange={(e) => setCommentText(e.target.value)}
                              placeholder="Adicionar nota ao parceiro..."
                              className="flex-1 rounded-lg border border-slate-200 px-2.5 py-1 text-xs outline-none focus:border-brand-600"
                            />
                            <button
                              type="button"
                              onClick={() => void handleAddComment(tx.id)}
                              className="inline-flex items-center gap-1 rounded-lg bg-brand-700 px-2.5 py-1 text-xs font-semibold text-white hover:bg-brand-800"
                            >
                              <Send className="h-3 w-3" />
                            </button>
                          </div>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            )}

            <AnalyticsSection
              coupleId={activeCouple.id}
              analytics={analytics}
              onCategoryCreated={refreshAll}
            />
          </div>
        )}

        {tab === 'cartoes' && activeCouple && (
          <CardsTab
            coupleId={activeCouple.id}
            competencia={competencia}
            cardsData={cardsData}
            accounts={accounts}
            categories={categories}
            onRefresh={refreshAll}
          />
        )}

        {tab === 'acertos' && activeCouple && (
          <CoupleFeatureGate
            coupleId={activeCouple.id}
            locked={activeCouple.modoSolo}
            titulo="Divisão justa e Acertos automáticos"
            descricao="No modo casal, o DuoZelo calcula automaticamente quem pagou o quê e quanto cada um deve transferir no fim do mês — sem planilhas e sem climão."
          >
            <SettlementsTab
              coupleId={activeCouple.id}
              competencia={competencia}
              user={user}
              summary={settlement}
              onRefresh={refreshAll}
            />
          </CoupleFeatureGate>
        )}

        {tab === 'orcamento' && activeCouple && (
          <BudgetsAndRecurringsTab
            coupleId={activeCouple.id}
            competencia={competencia}
            budgets={budgets}
            recurrings={recurrings}
            categories={categories}
            accounts={accounts}
            onRefresh={refreshAll}
          />
        )}

        {tab === 'metas' && activeCouple && (
          <GoalsTab
            coupleId={activeCouple.id}
            goals={goals}
            modoSolo={activeCouple.modoSolo}
            onRefresh={refreshAll}
          />
        )}

        {tab === 'dividas' && activeCouple && (
          <DebtsAndImportTab
            coupleId={activeCouple.id}
            debtsData={debtsData}
            accounts={accounts}
            onRefresh={refreshAll}
          />
        )}

        {tab === 'relatorios' && activeCouple && (
          <ReportsTab
            coupleId={activeCouple.id}
            competencia={competencia}
            modoSolo={activeCouple.modoSolo}
            cashflow={cashflow}
            xray={xray}
          />
        )}

        {tab === 'reuniao' && activeCouple && (
          <CoupleFeatureGate
            coupleId={activeCouple.id}
            locked={activeCouple.modoSolo}
            titulo="Acordo do Casal e Reunião Mensal"
            descricao="Combine o teto de consulta prévia, assine o Acordo do Casal e receba todo mês a pauta automática (3 vitórias, 2 alertas, 1 decisão) para alinharem o futuro juntos."
          >
            <RelationshipTab
              coupleId={activeCouple.id}
              competencia={competencia}
              currentUserId={user?.id}
              agreement={agreement}
              agenda={agenda}
              atas={atas}
              onRefresh={refreshAll}
            />
          </CoupleFeatureGate>
        )}

        {tab === 'aprender' && activeCouple && (
          <LearnAndBadgesTab
            couple={activeCouple}
            transactions={transactions}
            goals={goals}
            agreement={agreement}
            balancoMes={resumoMes.balanco}
          />
        )}

        {tab === 'generosidade' && activeCouple && activeCouple.generosidadeAtiva && (
          <GenerosityTab
            coupleId={activeCouple.id}
            data={generosity}
            onRefresh={refreshAll}
          />
        )}

        {tab === 'config' && activeCouple && (
          <div className="space-y-6">
            <BillingCard coupleId={activeCouple.id} billing={billing} />

            <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sand-200 bg-white p-5 shadow-xs">
              <div>
                <h2 className="text-sm font-bold text-slate-900">
                  Módulo Generosidade & Mordomia (Opcional — RF65)
                </h2>
                <p className="text-xs text-slate-600">
                  Ative para acompanhar dízimos (sugestão de 10%), ofertas, doações e
                  princípios de mordomia em uma aba dedicada.
                </p>
              </div>
              <button
                type="button"
                onClick={() => void handleToggleGenerosidade()}
                className={`rounded-xl px-4 py-2 text-xs font-semibold transition ${
                  activeCouple.generosidadeAtiva
                    ? 'bg-brand-100 text-brand-900 hover:bg-brand-200'
                    : 'bg-slate-900 text-white hover:bg-slate-800'
                }`}
              >
                {activeCouple.generosidadeAtiva ? 'Ativado (clique para ocultar)' : 'Ativar módulo'}
              </button>
            </section>

            <section className="space-y-4">
              <div className="flex items-center justify-between">
                <h2 className="text-sm font-bold text-slate-900">Contas do Espaço</h2>
                <button
                  type="button"
                  onClick={() => setShowAccountModal(true)}
                  className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-800"
                >
                  <Plus className="h-4 w-4" />
                  Nova conta
                </button>
              </div>

              {accounts.length === 0 ? (
                <p className="rounded-2xl border border-sand-200 bg-white p-6 text-center text-xs text-slate-500">
                  Nenhuma conta cadastrada ainda.
                </p>
              ) : (
                <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                  {accounts.map((acc) => (
                    <div
                      key={acc.id}
                      className="rounded-2xl border border-sand-200 bg-white p-4 shadow-xs"
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <p className="text-sm font-bold text-slate-900">{acc.nome}</p>
                          <p className="text-xs capitalize text-slate-500">
                            {acc.tipo} · {acc.donoNome}
                          </p>
                        </div>
                        <div className="flex items-center gap-1.5">
                          <span className="rounded-full bg-sand-100 px-2 py-0.5 text-[10px] font-semibold uppercase text-slate-600">
                            {acc.visibilidade}
                          </span>
                          {(acc.isOwner || acc.visibilidade === 'compartilhada') && (
                            <button
                              type="button"
                              onClick={() => {
                                setEditingAccount(acc);
                                setShowAccountModal(true);
                              }}
                              className="rounded-lg p-1 text-slate-400 hover:bg-sand-100 hover:text-brand-700"
                              title="Editar conta"
                            >
                              <Pencil className="h-3.5 w-3.5" />
                            </button>
                          )}
                          {acc.isOwner && (
                            <button
                              type="button"
                              onClick={() => void handleArchiveAccount(acc)}
                              className="rounded-lg p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600"
                              title="Arquivar / excluir conta"
                            >
                              <Trash2 className="h-3.5 w-3.5" />
                            </button>
                          )}
                        </div>
                      </div>
                      <p className="mt-4 text-lg font-extrabold text-slate-900">
                        {formatarBRL(acc.saldoAtual)}
                      </p>
                    </div>
                  ))}
                </div>
              )}
            </section>

            <div className="grid gap-6 md:grid-cols-2">
              <section
                data-tour="invite-partner"
                className="rounded-2xl border border-sand-200 bg-white p-5 shadow-xs"
              >
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <Users className="h-4 w-4 text-brand-700" />
                    <h2 className="text-sm font-bold text-slate-900">Titulares do Espaço</h2>
                  </div>
                  <span className="rounded-full bg-sand-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                    {activeCouple.modoSolo ? 'Modo Solo' : 'Casal Vinculado'}
                  </span>
                </div>

                <ul className="mt-4 space-y-2.5">
                  {activeCouple.membros.map((m) => (
                    <li
                      key={m.userId}
                      className="flex items-center justify-between rounded-xl bg-sand-50 px-3.5 py-2.5"
                    >
                      <div>
                        <p className="text-sm font-semibold text-slate-900">{m.nome}</p>
                        <p className="text-xs text-slate-500">{m.email}</p>
                      </div>
                      <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700">
                        {m.papel} ({m.cotaPercentual}%)
                      </span>
                    </li>
                  ))}
                </ul>

                {activeCouple.modoSolo && (
                  <div className="mt-5 border-t border-sand-200 pt-4">
                    <p className="text-xs text-slate-600">
                      Convide seu parceiro por link único (validade de 7 dias). Ele verá
                      exatamente o que será compartilhado antes de aceitar.
                    </p>
                    <button
                      type="button"
                      onClick={() => void handleGenerateInvite()}
                      disabled={creatingInvite}
                      className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-700 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-brand-800 disabled:opacity-60"
                    >
                      {creatingInvite ? (
                        <Loader2 className="h-4 w-4 animate-spin" />
                      ) : (
                        <Link2 className="h-4 w-4" />
                      )}
                      Gerar link de convite
                    </button>

                    {inviteLink && (
                      <div className="mt-3 flex items-center gap-2 rounded-xl border border-brand-200 bg-brand-50 p-2.5">
                        <input
                          type="text"
                          readOnly
                          value={inviteLink}
                          className="w-full bg-transparent font-mono text-xs text-slate-800 outline-none"
                        />
                        <button
                          type="button"
                          onClick={() => void handleCopyInvite()}
                          className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-brand-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-800"
                        >
                          {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                          {copied ? 'Copiado' : 'Copiar'}
                        </button>
                      </div>
                    )}
                  </div>
                )}
              </section>

              <CoupleFeatureGate
                coupleId={activeCouple.id}
                locked={activeCouple.modoSolo}
                titulo="Modelos de Divisão do Casal"
                descricao="Convide seu parceiro(a) para escolher entre Tudo junto, 50/50, Proporcional à renda, Por categoria, Mesada ou Híbrido."
              >
                <section className="rounded-2xl border border-sand-200 bg-white p-5 shadow-xs">
                  <div className="flex items-center gap-2">
                    <Scale className="h-4 w-4 text-brand-700" />
                    <h2 className="text-sm font-bold text-slate-900">Modelo de Divisão</h2>
                  </div>
                  <p className="mt-1 text-xs text-slate-600">
                    Alterar o modelo vale para lançamentos futuros (RN05).
                  </p>

                  <div className="mt-4 space-y-2">
                    {MODELOS_DIVISAO.map((m) => {
                      const selected = activeCouple.modeloDivisao === m;
                      return (
                        <button
                          key={m}
                          type="button"
                          disabled={savingModel}
                          onClick={() => void handleChangeModelo(m)}
                          className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition ${
                            selected
                              ? 'border-brand-600 bg-brand-50 text-brand-900'
                              : 'border-slate-200 bg-white text-slate-700 hover:bg-sand-50'
                          }`}
                        >
                          <span>{LABELS_MODELOS[m]}</span>
                          {selected && <Check className="h-4 w-4 text-brand-700" />}
                        </button>
                      );
                    })}
                  </div>
                </section>
              </CoupleFeatureGate>
            </div>

            <section className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-sand-200 bg-white p-5 text-xs shadow-xs">
              <div>
                <p className="font-bold text-slate-900">Privacidade & LGPD</p>
                <p className="mt-0.5 text-slate-600">
                  Consulte nossos{' '}
                  <Link href="/termos" className="font-semibold text-brand-700 hover:underline">
                    Termos de Uso
                  </Link>{' '}
                  e{' '}
                  <Link
                    href="/privacidade"
                    className="font-semibold text-brand-700 hover:underline"
                  >
                    Política de Privacidade
                  </Link>
                  .
                </p>
              </div>
              <button
                type="button"
                onClick={() => {
                  setDeleteConfirmText('');
                  setDeleteError(null);
                  setDeleteModalOpen(true);
                }}
                className="rounded-xl border border-rose-200 bg-rose-50 px-3.5 py-2 font-semibold text-rose-700 hover:bg-rose-100"
              >
                Excluir minha conta (LGPD)
              </button>
            </section>
          </div>
        )}
      </main>

      {showAccountModal && activeCouple && (
        <AccountModal
          coupleId={activeCouple.id}
          editingAccount={editingAccount}
          onClose={() => {
            setShowAccountModal(false);
            setEditingAccount(null);
          }}
          onCreated={async () => {
            await loadFinanceData(activeCouple.id, competencia, escopoFiltro);
            setFeedback(
              editingAccount ? 'Conta atualizada com sucesso.' : 'Conta criada com sucesso.',
            );
            setEditingAccount(null);
          }}
        />
      )}

      {showTxModal && activeCouple && (
        <TransactionModal
          coupleId={activeCouple.id}
          accounts={accounts}
          categories={categories}
          members={activeCouple.membros}
          currentUserId={user?.id}
          onClose={() => setShowTxModal(false)}
          onCreated={async () => {
            await loadFinanceData(activeCouple.id, competencia, escopoFiltro);
            setFeedback('Lançamento registrado e saldo atualizado.');
          }}
        />
      )}

      <ProductTour
        open={showTour}
        steps={tourSteps}
        onEnsureTab={(targetTab) => setTab(targetTab as TabKey)}
        onClose={handleCloseTour}
      />

      {deleteModalOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/60 p-4 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Confirmar exclusão definitiva de conta"
        >
          <div className="w-full max-w-md rounded-2xl border border-rose-200 bg-white p-6 shadow-2xl">
            <div className="flex items-center gap-3">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-rose-100 text-rose-700">
                <AlertTriangle className="h-5 w-5" />
              </span>
              <div>
                <h2 className="text-base font-extrabold text-slate-900">
                  Excluir sua conta permanentemente?
                </h2>
                <p className="text-xs text-slate-500">Ação irreversível (LGPD)</p>
              </div>
            </div>

            <ul className="mt-4 space-y-1.5 rounded-xl bg-rose-50/70 p-3.5 text-xs text-rose-900">
              <li>• Seu nome e e-mail serão anonimizados imediatamente;</li>
              <li>• Seu vínculo com o espaço do casal será desativado;</li>
              <li>• Todas as sessões ativas serão encerradas e não será possível desfazer.</li>
            </ul>

            <div className="mt-4">
              <label
                htmlFor="confirm-delete-lgpd"
                className="block text-xs font-semibold text-slate-700"
              >
                Digite <span className="font-mono font-bold text-rose-700">EXCLUIR</span> para
                confirmar:
              </label>
              <input
                id="confirm-delete-lgpd"
                type="text"
                value={deleteConfirmText}
                onChange={(e) => setDeleteConfirmText(e.target.value)}
                placeholder="EXCLUIR"
                autoComplete="off"
                className="mt-1.5 w-full rounded-xl border border-slate-300 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-rose-500 focus:outline-none"
              />
            </div>

            {deleteError && (
              <p className="mt-2 rounded-lg bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
                {deleteError}
              </p>
            )}

            <div className="mt-5 flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={deletingAccount}
                onClick={() => {
                  setDeleteModalOpen(false);
                  setDeleteConfirmText('');
                  setDeleteError(null);
                }}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
              >
                Cancelar
              </button>
              <button
                type="button"
                disabled={
                  deletingAccount || deleteConfirmText.trim().toUpperCase() !== 'EXCLUIR'
                }
                onClick={() => void handleConfirmDeleteMyAccount()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {deletingAccount && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Confirmar exclusão definitiva
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
