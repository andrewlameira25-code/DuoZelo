export const API_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '') || 'https://duozelo.onrender.com';

let accessTokenMemory: string | null = null;

export function setAccessToken(token: string | null) {
  accessTokenMemory = token;
}

export function getAccessToken(): string | null {
  return accessTokenMemory;
}

export interface ApiErrorPayload {
  erro?: string;
  codigo?: string;
  detalhes?: Record<string, string[]>;
}

export class ApiClientError extends Error {
  status: number;
  code?: string;
  details?: Record<string, string[]>;

  constructor(message: string, status: number, code?: string, details?: Record<string, string[]>) {
    super(message);
    this.status = status;
    this.code = code;
    this.details = details;
  }
}

async function tryRefreshAccessToken(): Promise<string | null> {
  try {
    const res = await fetch(`${API_URL}/api/v1/auth/refresh`, {
      method: 'POST',
      credentials: 'include',
    });
    if (!res.ok) {
      setAccessToken(null);
      return null;
    }
    const data = (await res.json()) as { accessToken?: string };
    if (data.accessToken) {
      setAccessToken(data.accessToken);
      return data.accessToken;
    }
    return null;
  } catch {
    return null;
  }
}

export async function apiFetch<T>(
  path: string,
  options: RequestInit & { skipAuthRefresh?: boolean } = {},
): Promise<T> {
  const { skipAuthRefresh, headers, ...rest } = options;

  const makeRequest = (token: string | null) =>
    fetch(`${API_URL}${path}`, {
      ...rest,
      credentials: 'include',
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...(headers ?? {}),
      },
    });

  let res = await makeRequest(accessTokenMemory);

  if (res.status === 401 && !skipAuthRefresh) {
    const refreshed = await tryRefreshAccessToken();
    if (refreshed) {
      res = await makeRequest(refreshed);
    }
  }

  if (res.status === 204) {
    return undefined as T;
  }

  const body = (await res.json().catch(() => ({}))) as ApiErrorPayload & T;

  if (!res.ok) {
    throw new ApiClientError(
      body.erro || 'Erro ao comunicar com o servidor',
      res.status,
      body.codigo,
      body.detalhes,
    );
  }

  return body;
}

export interface UserSummary {
  id: string;
  nome: string;
  email: string;
  rendaMensal?: number;
  diaRecebimento?: number | null;
}

export interface CoupleSummary {
  coupleId: string;
  nome: string;
  modeloDivisao: string;
  plano: string;
  papel: string;
  cotaPercentual: number;
  membrosCount?: number;
}

export interface AuthResponse {
  user: UserSummary;
  couples: CoupleSummary[];
  accessToken: string;
}

export interface CoupleDetails {
  id: string;
  nome: string;
  modeloDivisao: string;
  plano: string;
  generosidadeAtiva?: boolean;
  status: string;
  modoSolo: boolean;
  acordo?: {
    tetoConsultaPrevia?: number;
    valorLivreIndividual?: number;
  };
  membros: Array<{
    userId: string;
    nome: string;
    email: string;
    papel: string;
    cotaPercentual: number;
    entrouEm: string;
  }>;
  convitesPendentes: Array<{
    token: string;
    email: string | null;
    expiraEm: string;
  }>;
}

export interface InvitePreview {
  coupleNome: string;
  modeloDivisao: string;
  tetoConsultaPrevia: number;
  convidadoPor: string;
  expiraEm: string;
  resumoPrivacidade: string[];
}

export interface AccountItem {
  id: string;
  nome: string;
  tipo: string;
  saldoInicial: number;
  saldoAtual: number;
  visibilidade: 'privada' | 'agregada' | 'compartilhada';
  cor: string;
  donoId: string;
  donoNome?: string;
  isOwner: boolean;
  podeVerExtrato: boolean;
}

export interface AccountsResponse {
  saldoConsolidado: number;
  contas: AccountItem[];
}

export interface CategoryItem {
  id: string;
  nome: string;
  icone: string;
  tipo: 'receita' | 'despesa' | 'ambos';
  sistema: boolean;
}

export interface TransactionItem {
  id: string;
  tipo: 'receita' | 'despesa' | 'transferencia';
  escopo: 'comum' | 'individual' | 'reembolso';
  valor: number;
  data: string;
  competencia: string;
  descricao: string;
  visibilidade: string;
  conta: { id: string; nome: string } | null;
  contaDestino: { id: string; nome: string } | null;
  categoria: { id: string; nome: string; icone: string } | null;
  autor: { id: string; nome: string } | null;
  comentarios?: Array<{
    id: string;
    autorNome: string;
    texto: string;
    emoji: string | null;
    createdAt: string;
  }>;
  podeExcluir: boolean;
}

export interface TransactionsResponse {
  competencia: string;
  resumo: {
    receitas: number;
    despesas: number;
    balanco: number;
  };
  transacoes: TransactionItem[];
}

export interface AnalyticsResponse {
  competencia: string;
  totalDespesas: number;
  porCategoria: Array<{
    categoriaId: string | null;
    nome: string;
    total: number;
    percentual: number;
  }>;
  auditoriaRecente: Array<{
    id: string;
    entidade: string;
    acao: string;
    autorNome: string;
    createdAt: string;
  }>;
}

export interface SettlementSummaryResponse {
  competencia: string;
  modeloDivisao: string;
  totalDespesasComuns: number;
  membros: Array<{
    userId: string;
    nome: string;
    totalPago: number;
    cotaDevida: number;
    saldoLiquido: number;
    percentualAplicado: number;
  }>;
  acertoSugerido: {
    deUserId: string;
    deNome: string;
    paraUserId: string;
    paraNome: string;
    valor: number;
  } | null;
  historicoAcertos: Array<{
    id: string;
    deNome: string;
    paraNome: string;
    valor: number;
    competencia: string;
    observacao: string;
    pagoEm: string;
  }>;
}

export interface BudgetsResponse {
  mes: string;
  diasRestantes: number;
  totalTeto: number;
  totalGasto: number;
  orcamentos: Array<{
    id: string;
    mes: string;
    categoriaId: string;
    categoriaNome: string;
    teto: number;
    gasto: number;
    restante: number;
    percentual: number;
    semaforo: 'verde' | 'amarelo' | 'laranja' | 'vermelho';
    valorDiarioDisponivel: number;
  }>;
}

export interface RecurringItem {
  id: string;
  descricao: string;
  tipo: 'receita' | 'despesa';
  escopo: string;
  valor: number;
  dia: number;
  ultimaCompetenciaGerada: string | null;
  contaId: string | null;
  contaNome: string | null;
  categoriaId: string | null;
  categoriaNome: string | null;
}

export interface GoalItem {
  id: string;
  nome: string;
  valorAlvo: number;
  totalAcumulado: number;
  falta: number;
  percentual: number;
  prazo: string | null;
  mesesRestantes: number | null;
  aporteMensalSugerido: number | null;
  prioridade: number;
  status: string;
  aportesPorPessoa: Array<{ nome: string; total: number }>;
  ultimosAportes: Array<{
    id: string;
    valor: number;
    autorNome: string;
    data: string;
    observacao: string;
  }>;
}

export interface NotificationsResponse {
  naoLidas: number;
  notificacoes: Array<{
    id: string;
    tipo: string;
    severidade: 'info' | 'positiva' | 'atencao' | 'critica';
    titulo: string;
    corpo: string;
    lida: boolean;
    createdAt: string;
  }>;
}

export interface AgreementResponse {
  tetoConsultaPrevia: number;
  valorLivreIndividual: number;
  diaReuniaoMensal: number;
  regraDividas: string;
  compromissoTexto: string;
  assinaturas: Array<{
    userId: string;
    nome: string;
    assinado: boolean;
  }>;
}

export interface MeetingAgendaResponse {
  competencia: string;
  vitorias: string[];
  alertas: string[];
  decisaoSugerida: string;
}

export interface MeetingMinuteItem {
  id: string;
  competencia: string;
  vitorias: string[];
  alertas: string[];
  decisaoPrincipal: string;
  notas: string;
  updatedAt: string;
}

export interface CashflowProjectionResponse {
  saldoAtual: number;
  receitasFixasMes: number;
  despesasFixasMes: number;
  variacaoMensalFixa: number;
  riscoSaldoNegativo: boolean;
  horizontes: Array<{
    dias: number;
    saldoProjetado: number;
    riscoNegativo: boolean;
  }>;
}

export interface CoupleXRayResponse {
  competencia: string;
  notaSaude: number;
  statusSaude: 'excelente' | 'equilibrada' | 'atencao';
  receitas: number;
  despesas: number;
  balanco: number;
  taxaPoupanca: number;
  cargaFixos: number;
  despesasFixasMes: number;
  metasAtivas: number;
  totalAcumuladoMetas: number;
}

export interface CardItem {
  id: string;
  nome: string;
  bandeira: string;
  ultimosDigitos: string | null;
  limite: number;
  limiteUsado: number;
  limiteDisponivel: number;
  diaFechamento: number;
  diaVencimento: number;
  visibilidade: string;
  donoNome: string;
  isOwner: boolean;
  faturaMes: {
    id: string;
    competencia: string;
    valor: number;
    status: string;
    vencimento: string;
    pagaEm: string | null;
    itens?: Array<{
      id: string;
      descricao: string;
      valor: number;
      data: string;
      parcelaN: number;
      parcelaTotal: number;
    }>;
  } | null;
}

export interface CardsResponse {
  competencia: string;
  cartoes: CardItem[];
}

export interface DebtItem {
  id: string;
  credor: string;
  saldo: number;
  jurosAm: number;
  parcelaMinima: number;
  parcelasRestantes: number | null;
  estrategia: string;
}

export interface DebtsResponse {
  totalDividas: number;
  alertaRotativo: boolean;
  dividas: DebtItem[];
  simulacao: {
    extraMensal: number;
    bolaDeNeve: {
      mesesParaQuitar: number;
      totalJurosPagos: number;
      ordemPrioridade: string[];
      quitavel: boolean;
    };
    avalanche: {
      mesesParaQuitar: number;
      totalJurosPagos: number;
      ordemPrioridade: string[];
      quitavel: boolean;
    };
    jurosEconomizadosAvalanche: number;
    mesesEconomizadosAvalanche: number;
  };
}

export interface BillingStatusResponse {
  provider: 'infinitepay';
  gatewayConfigurado: boolean;
  plano: 'free' | 'premium';
  statusEfetivo?: 'premium' | 'trial' | 'free';
  isPremiumAccess?: boolean;
  vitalicio?: boolean;
  diasRestantesTrial?: number;
  planoExpiraEm: string | null;
  trialExpiraEm?: string | null;
  ofertas: {
    mensal: { titulo: string; valorCentavos: number; dias: number };
    anual: { titulo: string; valorCentavos: number; dias: number };
  };
  pedidosRecentes: Array<{
    orderNsu: string;
    planoTipo: string;
    valorCentavos: number;
    status: string;
    checkoutUrl: string | null;
    pagoEm: string | null;
  }>;
}

export interface BootstrapResponse {
  competencia: string;
  couple: CoupleDetails;
  accounts: AccountsResponse;
  categories: CategoryItem[];
  transactions: TransactionsResponse;
  analytics: AnalyticsResponse;
  settlement: SettlementSummaryResponse;
  budgets: BudgetsResponse;
  recurrings: RecurringItem[];
  goals: GoalItem[];
  notifications: NotificationsResponse;
  agreement: AgreementResponse;
  agenda: MeetingAgendaResponse;
  atas: MeetingMinuteItem[];
  cashflow: CashflowProjectionResponse;
  xray: CoupleXRayResponse;
  cards: CardsResponse;
  debts: DebtsResponse;
  billing: BillingStatusResponse;
  generosity: GenerosityResponse;
}

export interface GenerosityResponse {
  competencia: string;
  totalMes: number;
  receitasMes: number;
  sugestaoDizimo10: number;
  principioDoMes: {
    referencia: string;
    texto: string;
  };
  registros: Array<{
    id: string;
    tipo: 'dizimo' | 'oferta' | 'doacao';
    valor: number;
    destino: string;
    data: string;
    observacao: string;
    autorNome: string;
  }>;
}
