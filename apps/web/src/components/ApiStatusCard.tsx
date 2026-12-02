'use client';

import { useCallback, useEffect, useState } from 'react';
import { Activity, CheckCircle2, Database, RefreshCw, AlertCircle } from 'lucide-react';

interface HealthResponse {
  service: string;
  status: 'ok' | 'degraded';
  database: {
    status: string;
    connected: boolean;
    dbName: string | null;
  };
  timestamp: string;
}

const API_URL =
  process.env.NEXT_PUBLIC_API_URL?.replace(/\/$/, '') || 'https://duozelo.onrender.com';

export function ApiStatusCard() {
  const [data, setData] = useState<HealthResponse | null>(null);
  const [latencyMs, setLatencyMs] = useState<number | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const checkHealth = useCallback(async () => {
    setLoading(true);
    setError(null);
    const start = performance.now();

    try {
      const res = await fetch(`${API_URL}/health`, {
        cache: 'no-store',
      });
      const elapsed = Math.round(performance.now() - start);
      setLatencyMs(elapsed);

      if (!res.ok) {
        throw new Error(`API retornou HTTP ${res.status}`);
      }

      const json = (await res.json()) as HealthResponse;
      setData(json);
    } catch (err) {
      setData(null);
      setError(
        err instanceof Error
          ? err.message
          : 'Não foi possível conectar à API no momento.',
      );
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    void checkHealth();
  }, [checkHealth]);

  const isHealthy = data?.status === 'ok' && data?.database?.connected;

  return (
    <div className="rounded-2xl border border-sand-200 bg-white p-5 shadow-sm">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-2.5">
          <span
            className={`inline-flex h-9 w-9 items-center justify-center rounded-xl ${
              loading
                ? 'bg-amber-50 text-amber-600'
                : isHealthy
                  ? 'bg-brand-50 text-brand-700'
                  : 'bg-rose-50 text-rose-600'
            }`}
          >
            {loading ? (
              <RefreshCw className="h-4 w-4 animate-spin" />
            ) : isHealthy ? (
              <CheckCircle2 className="h-5 w-5" />
            ) : (
              <AlertCircle className="h-5 w-5" />
            )}
          </span>
          <div>
            <p className="text-sm font-semibold text-slate-900">
              Conexão em Tempo Real — Infraestrutura DuoZelo
            </p>
            <p className="text-xs text-slate-500">
              Endpoint: <code className="font-mono text-slate-700">{API_URL}/health</code>
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => void checkHealth()}
          disabled={loading}
          className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition hover:bg-slate-100 disabled:opacity-50"
        >
          <RefreshCw className={`h-3.5 w-3.5 ${loading ? 'animate-spin' : ''}`} />
          Testar novamente
        </button>
      </div>

      <div className="mt-4 grid gap-3 sm:grid-cols-3">
        <div className="rounded-xl bg-sand-50 p-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Activity className="h-3.5 w-3.5" />
            API (Render)
          </div>
          <p className="mt-1 text-sm font-semibold text-slate-900">
            {loading ? 'Verificando...' : isHealthy ? 'Online (OK)' : 'Indisponível'}
          </p>
        </div>

        <div className="rounded-xl bg-sand-50 p-3">
          <div className="flex items-center gap-1.5 text-xs text-slate-500">
            <Database className="h-3.5 w-3.5" />
            MongoDB Atlas
          </div>
          <p className="mt-1 text-sm font-semibold text-slate-900">
            {loading
              ? 'Verificando...'
              : data?.database?.connected
                ? `Conectado (${data.database.dbName ?? 'duozelo'})`
                : 'Desconectado'}
          </p>
        </div>

        <div className="rounded-xl bg-sand-50 p-3">
          <div className="text-xs text-slate-500">Latência</div>
          <p className="mt-1 text-sm font-semibold text-slate-900">
            {loading ? '...' : latencyMs !== null ? `${latencyMs} ms` : '—'}
          </p>
        </div>
      </div>

      {error && (
        <p className="mt-3 rounded-lg bg-rose-50 px-3 py-2 text-xs text-rose-700">
          <strong>Atenção:</strong> {error}. No plano gratuito do Render, a primeira
          requisição após 15 min de inatividade pode levar ~30s para acordar — clique em{' '}
          <em>Testar novamente</em>.
        </p>
      )}
    </div>
  );
}
