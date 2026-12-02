'use client';

import { useState, type FormEvent } from 'react';
import { BarChart3, History, Plus } from 'lucide-react';
import { formatarBRL } from '@duozelo/shared';
import { apiFetch, ApiClientError, type AnalyticsResponse } from '@/lib/api';

interface AnalyticsSectionProps {
  coupleId: string;
  analytics: AnalyticsResponse | null;
  onCategoryCreated: () => Promise<void>;
}

const LABELS_ACAO: Record<string, string> = {
  create: 'criou',
  update: 'atualizou',
  delete: 'excluiu',
  login: 'acessou',
  invite_accept: 'entrou no espaço',
};

const LABELS_ENTIDADE: Record<string, string> = {
  Transaction: 'lançamento',
  Account: 'conta',
  Couple: 'configuração do casal',
  Settlement: 'acerto',
  Goal: 'meta',
  Contribution: 'aporte em meta',
  Invite: 'convite',
  User: 'conta de usuário',
};

export function AnalyticsSection({
  coupleId,
  analytics,
  onCategoryCreated,
}: AnalyticsSectionProps) {
  const [novaCat, setNovaCat] = useState('');
  const [saving, setSaving] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function handleCreateCategory(e: FormEvent) {
    e.preventDefault();
    if (!novaCat.trim()) return;
    setSaving(true);
    setErro(null);
    try {
      await apiFetch(`/api/v1/couples/${coupleId}/categories`, {
        method: 'POST',
        body: JSON.stringify({ nome: novaCat.trim(), tipo: 'despesa' }),
      });
      setNovaCat('');
      await onCategoryCreated();
    } catch (err) {
      setErro(err instanceof ApiClientError ? err.message : 'Erro ao criar categoria.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <div className="grid gap-6 lg:grid-cols-2">
      <section className="rounded-2xl border border-sand-200 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <BarChart3 className="h-4 w-4 text-brand-700" />
            <h2 className="text-sm font-bold text-slate-900">Despesas por Categoria</h2>
          </div>
          <span className="text-xs font-semibold text-slate-500">
            {analytics ? formatarBRL(analytics.totalDespesas) : 'R$ 0,00'}
          </span>
        </div>

        {!analytics || analytics.porCategoria.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-500">
            Sem despesas registradas nesta competência.
          </p>
        ) : (
          <div className="mt-4 space-y-3">
            {analytics.porCategoria.map((item) => (
              <div key={item.nome}>
                <div className="flex items-center justify-between text-xs">
                  <span className="font-semibold text-slate-800">{item.nome}</span>
                  <span className="text-slate-600">
                    {formatarBRL(item.total)} ({item.percentual}%)
                  </span>
                </div>
                <div className="mt-1 h-2 w-full overflow-hidden rounded-full bg-sand-100">
                  <div
                    className="h-full rounded-full bg-brand-600 transition-all"
                    style={{ width: `${Math.min(100, item.percentual)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        )}

        <form onSubmit={handleCreateCategory} className="mt-5 flex gap-2 border-t border-sand-100 pt-4">
          <input
            type="text"
            value={novaCat}
            onChange={(e) => setNovaCat(e.target.value)}
            placeholder="Nova categoria (ex.: Pet, Viagem)..."
            className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-brand-600"
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            <Plus className="h-3.5 w-3.5" />
            Criar
          </button>
        </form>
        {erro && <p className="mt-2 text-xs text-rose-600">{erro}</p>}
      </section>

      <section className="rounded-2xl border border-sand-200 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-2">
          <History className="h-4 w-4 text-brand-700" />
          <h2 className="text-sm font-bold text-slate-900">Linha do Tempo (Auditoria)</h2>
        </div>
        <p className="mt-0.5 text-xs text-slate-500">
          Registro transparente e imutável das movimentações do espaço (RF58).
        </p>

        {!analytics || analytics.auditoriaRecente.length === 0 ? (
          <p className="py-8 text-center text-xs text-slate-500">Sem atividades ainda.</p>
        ) : (
          <ul className="mt-4 divide-y divide-sand-100">
            {analytics.auditoriaRecente.map((a) => (
              <li key={a.id} className="flex items-center justify-between py-2 text-xs">
                <span className="text-slate-700">
                  <strong>{a.autorNome}</strong> {LABELS_ACAO[a.acao] ?? a.acao}{' '}
                  {LABELS_ENTIDADE[a.entidade] ?? a.entidade}
                </span>
                <span className="shrink-0 text-[11px] text-slate-400">
                  {new Date(a.createdAt).toLocaleDateString('pt-BR')}
                </span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
