'use client';

import { useState, type FormEvent } from 'react';
import { CheckCircle2, Handshake, Loader2, Scale } from 'lucide-react';
import { formatarBRL, reaisParaCentavos } from '@duozelo/shared';
import {
  apiFetch,
  ApiClientError,
  type SettlementSummaryResponse,
  type UserSummary,
} from '@/lib/api';

interface SettlementsTabProps {
  coupleId: string;
  competencia: string;
  user: UserSummary | null;
  summary: SettlementSummaryResponse | null;
  onRefresh: () => Promise<void>;
}

export function SettlementsTab({
  coupleId,
  competencia,
  user,
  summary,
  onRefresh,
}: SettlementsTabProps) {
  const [rendaStr, setRendaStr] = useState(() =>
    user?.rendaMensal ? (user.rendaMensal / 100).toFixed(2).replace('.', ',') : '',
  );
  const [savingRenda, setSavingRenda] = useState(false);
  const [settling, setSettling] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function handleSaveRenda(e: FormEvent) {
    e.preventDefault();
    const val = Number(rendaStr.replace(/\./g, '').replace(',', '.'));
    if (!Number.isFinite(val) || val < 0) return;
    setSavingRenda(true);
    setMsg(null);
    try {
      await apiFetch('/api/v1/auth/me', {
        method: 'PATCH',
        body: JSON.stringify({ rendaMensal: reaisParaCentavos(val) }),
      });
      await onRefresh();
      setMsg('Sua renda mensal foi atualizada para o cálculo proporcional.');
    } catch (err) {
      setMsg(err instanceof ApiClientError ? err.message : 'Erro ao salvar renda.');
    } finally {
      setSavingRenda(false);
    }
  }

  async function handleSettle() {
    if (!summary?.acertoSugerido) return;
    setSettling(true);
    setMsg(null);
    try {
      await apiFetch(`/api/v1/couples/${coupleId}/settlements/settle`, {
        method: 'POST',
        body: JSON.stringify({
          deUserId: summary.acertoSugerido.deUserId,
          paraUserId: summary.acertoSugerido.paraUserId,
          valor: summary.acertoSugerido.valor,
          competencia,
          observacao: `Acerto mensal ${competencia}`,
        }),
      });
      await onRefresh();
      setMsg('Acerto registrado no histórico imutável do casal!');
    } catch (err) {
      setMsg(err instanceof ApiClientError ? err.message : 'Erro ao registrar acerto.');
    } finally {
      setSettling(false);
    }
  }

  return (
    <div className="space-y-6">
      {msg && (
        <div className="rounded-xl border border-brand-100 bg-brand-50 px-4 py-3 text-xs font-medium text-brand-800">
          {msg}
        </div>
      )}

      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-sand-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Handshake className="h-4 w-4 text-brand-700" />
              <h2 className="text-sm font-bold text-slate-900">
                Acerto do Mês ({competencia})
              </h2>
            </div>
            <span className="rounded-full bg-sand-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
              Modelo: {summary?.modeloDivisao ?? '50-50'}
            </span>
          </div>

          <p className="mt-2 text-xs text-slate-500">
            Total de despesas comuns compartilhadas:{' '}
            <strong className="text-slate-900">
              {formatarBRL(summary?.totalDespesasComuns ?? 0)}
            </strong>
          </p>

          {summary?.acertoSugerido ? (
            <div className="mt-4 rounded-xl border border-brand-200 bg-brand-50/70 p-4">
              <p className="text-xs font-medium text-brand-900">Equilíbrio sugerido:</p>
              <p className="mt-1 text-base font-extrabold text-slate-900">
                {summary.acertoSugerido.deNome} transfere{' '}
                <span className="text-brand-700">
                  {formatarBRL(summary.acertoSugerido.valor)}
                </span>{' '}
                para {summary.acertoSugerido.paraNome}
              </p>
              <button
                type="button"
                disabled={settling}
                onClick={() => void handleSettle()}
                className="mt-3 inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
              >
                {settling ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                )}
                Acertar contas agora
              </button>
            </div>
          ) : (
            <div className="mt-4 rounded-xl bg-sand-50 p-4 text-xs text-slate-600">
              <strong className="text-brand-800">Tudo equilibrado!</strong> Não há saldo
              pendente de acerto entre os titulares nesta competência.
            </div>
          )}

          {summary && summary.membros.length > 0 && (
            <div className="mt-4 space-y-2">
              {summary.membros.map((m) => (
                <div
                  key={m.userId}
                  className="flex items-center justify-between rounded-xl bg-sand-50 px-3.5 py-2.5 text-xs"
                >
                  <div>
                    <p className="font-semibold text-slate-900">
                      {m.nome} ({m.percentualAplicado}%)
                    </p>
                    <p className="text-slate-500">
                      Pagou {formatarBRL(m.totalPago)} · Cota {formatarBRL(m.cotaDevida)}
                    </p>
                  </div>
                  <span
                    className={`font-bold ${
                      m.saldoLiquido >= 0 ? 'text-brand-700' : 'text-rose-600'
                    }`}
                  >
                    {m.saldoLiquido >= 0 ? '+' : ''}
                    {formatarBRL(m.saldoLiquido)}
                  </span>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="space-y-5 rounded-2xl border border-sand-200 bg-white p-5 shadow-xs">
          <div>
            <div className="flex items-center gap-2">
              <Scale className="h-4 w-4 text-brand-700" />
              <h2 className="text-sm font-bold text-slate-900">Sua Renda Mensal</h2>
            </div>
            <p className="mt-1 text-xs text-slate-500">
              Usada automaticamente quando o modelo do casal for{' '}
              <strong>Proporcional à renda</strong>.
            </p>
            <form onSubmit={handleSaveRenda} className="mt-3 flex gap-2">
              <input
                type="text"
                inputMode="decimal"
                value={rendaStr}
                onChange={(e) => setRendaStr(e.target.value)}
                placeholder="Ex.: 4500,00"
                className="w-full rounded-xl border border-slate-200 px-3 py-2 text-sm outline-none focus:border-brand-600"
              />
              <button
                type="submit"
                disabled={savingRenda}
                className="shrink-0 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {savingRenda ? 'Salvando...' : 'Salvar'}
              </button>
            </form>
          </div>

          <div className="border-t border-sand-100 pt-4">
            <h3 className="text-xs font-bold uppercase tracking-wide text-slate-500">
              Histórico Imutável de Acertos ({competencia})
            </h3>
            {!summary || summary.historicoAcertos.length === 0 ? (
              <p className="mt-3 text-xs text-slate-500">
                Nenhum acerto registrado neste mês ainda.
              </p>
            ) : (
              <ul className="mt-3 space-y-2">
                {summary.historicoAcertos.map((h) => (
                  <li
                    key={h.id}
                    className="flex items-center justify-between rounded-xl bg-sand-50 px-3 py-2 text-xs"
                  >
                    <span>
                      <strong>{h.deNome}</strong> → <strong>{h.paraNome}</strong>
                    </span>
                    <span className="font-bold text-brand-700">
                      {formatarBRL(h.valor)}
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </section>
      </div>
    </div>
  );
}
