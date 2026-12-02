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
}

export interface CoupleSummary {
  coupleId: string;
  nome: string;
  modeloDivisao: string;
  plano: string;
  papel: string;
  cotaPercentual: number;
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
