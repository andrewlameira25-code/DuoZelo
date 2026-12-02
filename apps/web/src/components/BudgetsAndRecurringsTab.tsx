'use client';

import { useState, type FormEvent } from 'react';
import { CalendarClock, Loader2, Pencil, PieChart, Play, Plus, Trash2, X } from 'lucide-react';
import { formatarBRL, reaisParaCentavos } from '@duozelo/shared';
import {
  apiFetch,
  ApiClientError,
  type AccountItem,
  type BudgetsResponse,
  type CategoryItem,
  type RecurringItem,
} from '@/lib/api';

interface BudgetsAndRecurringsTabProps {
  coupleId: string;
  competencia: string;
  budgets: BudgetsResponse | null;
  recurrings: RecurringItem[];
  categories: CategoryItem[];
  accounts: AccountItem[];
  onRefresh: () => Promise<void>;
}

const SEMAFORO_BAR: Record<string, string> = {
  verde: 'bg-brand-600',
  amarelo: 'bg-amber-400',
  laranja: 'bg-orange-500',
  vermelho: 'bg-rose-600',
};

export function BudgetsAndRecurringsTab({
  coupleId,
  competencia,
  budgets,
  recurrings,
  categories,
  accounts,
  onRefresh,
}: BudgetsAndRecurringsTabProps) {
  const expenseCats = categories.filter((c) => c.tipo !== 'receita');
  const usableAccounts = accounts.filter((a) => a.podeVerExtrato);

  const [catId, setCatId] = useState(expenseCats[0]?.id ?? '');
  const [tetoStr, setTetoStr] = useState('');
  const [savingBudget, setSavingBudget] = useState(false);

  const [editingRecId, setEditingRecId] = useState<string | null>(null);
  const [recDesc, setRecDesc] = useState('');
  const [recTipo, setRecTipo] = useState<'despesa' | 'receita'>('despesa');
  const [recValorStr, setRecValorStr] = useState('');
  const [recDia, setRecDia] = useState('5');
  const [recContaId, setRecContaId] = useState(usableAccounts[0]?.id ?? '');
  const [recCatId, setRecCatId] = useState('');
  const [savingRec, setSavingRec] = useState(false);
  const [processingRec, setProcessingRec] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  function startEditRecurring(r: RecurringItem) {
    setEditingRecId(r.id);
    setRecDesc(r.descricao);
    setRecTipo(r.tipo);
    setRecValorStr((r.valor / 100).toFixed(2).replace('.', ','));
    setRecDia(String(r.dia));
    if (r.contaId) setRecContaId(r.contaId);
    setRecCatId(r.categoriaId ?? '');
    setMsg(null);
  }

  function cancelEditRecurring() {
    setEditingRecId(null);
    setRecDesc('');
    setRecTipo('despesa');
    setRecValorStr('');
    setRecDia('5');
    setRecCatId('');
  }

  async function handleSaveBudget(e: FormEvent) {
    e.preventDefault();
    const val = Number(tetoStr.replace(/\./g, '').replace(',', '.'));
    if (!Number.isFinite(val) || val <= 0 || !catId) return;
    setSavingBudget(true);
    setMsg(null);
    try {
      await apiFetch(`/api/v1/couples/${coupleId}/budgets`, {
        method: 'PUT',
        body: JSON.stringify({
          mes: competencia,
          categoriaId: catId,
          teto: reaisParaCentavos(val),
        }),
      });
      setTetoStr('');
      await onRefresh();
      setMsg('Orçamento mensal salvo.');
    } catch (err) {
      setMsg(err instanceof ApiClientError ? err.message : 'Erro ao salvar orçamento.');
    } finally {
      setSavingBudget(false);
    }
  }

  async function handleDeleteBudget(id: string) {
    await apiFetch(`/api/v1/couples/${coupleId}/budgets/${id}`, { method: 'DELETE' });
    await onRefresh();
  }

  async function handleSaveRecurring(e: FormEvent) {
    e.preventDefault();
    const val = Number(recValorStr.replace(/\./g, '').replace(',', '.'));
    if (!Number.isFinite(val) || val <= 0 || !recContaId) return;
    setSavingRec(true);
    setMsg(null);
    try {
      if (editingRecId) {
        await apiFetch(`/api/v1/couples/${coupleId}/recurrings/${editingRecId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            descricao: recDesc,
            tipo: recTipo,
            valor: reaisParaCentavos(val),
            contaId: recContaId,
            categoriaId: recCatId || null,
            dia: Number(recDia) || 5,
          }),
        });
        cancelEditRecurring();
        await onRefresh();
        setMsg('Conta fixa atualizada com sucesso.');
      } else {
        await apiFetch(`/api/v1/couples/${coupleId}/recurrings`, {
          method: 'POST',
          body: JSON.stringify({
            descricao: recDesc,
            tipo: recTipo,
            escopo: 'comum',
            valor: reaisParaCentavos(val),
            contaId: recContaId,
            ...(recCatId ? { categoriaId: recCatId } : {}),
            dia: Number(recDia) || 5,
          }),
        });
        cancelEditRecurring();
        await onRefresh();
        setMsg('Recorrência cadastrada com sucesso.');
      }
    } catch (err) {
      setMsg(err instanceof ApiClientError ? err.message : 'Erro ao salvar recorrência.');
    } finally {
      setSavingRec(false);
    }
  }

  async function handleProcessRecurrings() {
    setProcessingRec(true);
    setMsg(null);
    try {
      const res = await apiFetch<{ gerados: number }>(
        `/api/v1/couples/${coupleId}/recurrings/process`,
        {
          method: 'POST',
          body: JSON.stringify({ competencia }),
        },
      );
      await onRefresh();
      setMsg(
        res.gerados > 0
          ? `${res.gerados} lançamento(s) fixo(s) gerado(s) para ${competencia}.`
          : `Todas as contas fixas de ${competencia} já estavam lançadas.`,
      );
    } catch (err) {
      setMsg(err instanceof ApiClientError ? err.message : 'Erro ao processar recorrências.');
    } finally {
      setProcessingRec(false);
    }
  }

  async function handleDeleteRecurring(id: string) {
    await apiFetch(`/api/v1/couples/${coupleId}/recurrings/${id}`, { method: 'DELETE' });
    await onRefresh();
  }

  return (
    <div className="space-y-6">
      {msg && (
        <div className="rounded-xl border border-brand-100 bg-brand-50 px-4 py-3 text-xs font-medium text-brand-800">
          {msg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-sand-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <PieChart className="h-4 w-4 text-brand-700" />
              <h2 className="text-sm font-bold text-slate-900">
                Orçamento Mensal ({competencia})
              </h2>
            </div>
            <span className="text-xs text-slate-500">
              {budgets?.diasRestantes ?? 30} dias restantes
            </span>
          </div>

          <form onSubmit={handleSaveBudget} className="mt-4 flex flex-wrap gap-2">
            <select
              value={catId}
              onChange={(e) => setCatId(e.target.value)}
              className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-brand-600"
            >
              {expenseCats.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
            <input
              type="text"
              inputMode="decimal"
              required
              value={tetoStr}
              onChange={(e) => setTetoStr(e.target.value)}
              placeholder="Teto R$"
              className="w-28 rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-brand-600"
            />
            <button
              type="submit"
              disabled={savingBudget}
              className="inline-flex items-center gap-1 rounded-xl bg-brand-700 px-3 py-2 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
            >
              <Plus className="h-3.5 w-3.5" />
              Definir
            </button>
          </form>

          {!budgets || budgets.orcamentos.length === 0 ? (
            <p className="py-8 text-center text-xs text-slate-500">
              Defina tetos por categoria para acompanhar o semáforo e o valor diário
              disponível.
            </p>
          ) : (
            <div className="mt-5 space-y-4">
              {budgets.orcamentos.map((b) => (
                <div key={b.id} className="rounded-xl bg-sand-50 p-3.5">
                  <div className="flex items-center justify-between text-xs">
                    <span className="font-bold text-slate-900">{b.categoriaNome}</span>
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-slate-700">
                        {formatarBRL(b.gasto)} / {formatarBRL(b.teto)} ({b.percentual}%)
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setCatId(b.categoriaId);
                          setTetoStr((b.teto / 100).toFixed(2).replace('.', ','));
                        }}
                        className="text-slate-400 hover:text-brand-700"
                        title="Editar teto"
                      >
                        <Pencil className="h-3.5 w-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDeleteBudget(b.id)}
                        className="text-slate-400 hover:text-rose-600"
                        title="Excluir orçamento"
                      >
                        <Trash2 className="h-3.5 w-3.5" />
                      </button>
                    </div>
                  </div>
                  <div className="mt-2 h-2 w-full overflow-hidden rounded-full bg-white">
                    <div
                      className={`h-full rounded-full transition-all ${SEMAFORO_BAR[b.semaforo]}`}
                      style={{ width: `${Math.min(100, b.percentual)}%` }}
                    />
                  </div>
                  <p className="mt-1.5 text-[11px] text-slate-600">
                    {b.restante >= 0
                      ? `Disponível: ${formatarBRL(b.restante)} (~${formatarBRL(b.valorDiarioDisponivel)}/dia)`
                      : `Teto ultrapassado em ${formatarBRL(Math.abs(b.restante))}`}
                  </p>
                </div>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-2xl border border-sand-200 bg-white p-5 shadow-xs">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <CalendarClock className="h-4 w-4 text-brand-700" />
              <h2 className="text-sm font-bold text-slate-900">Contas Fixas & Recorrências</h2>
            </div>

            {recurrings.length > 0 && (
              <button
                type="button"
                disabled={processingRec}
                onClick={() => void handleProcessRecurrings()}
                className="inline-flex items-center gap-1 rounded-xl bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
              >
                {processingRec ? (
                  <Loader2 className="h-3.5 w-3.5 animate-spin" />
                ) : (
                  <Play className="h-3.5 w-3.5" />
                )}
                Lançar fixas de {competencia}
              </button>
            )}
          </div>

          {usableAccounts.length > 0 ? (
            <form onSubmit={handleSaveRecurring} className="mt-4 space-y-2.5">
              <div className="grid grid-cols-2 gap-2">
                <input
                  type="text"
                  required
                  value={recDesc}
                  onChange={(e) => setRecDesc(e.target.value)}
                  placeholder="Ex.: Aluguel, Internet, Salário"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-brand-600"
                />
                <select
                  value={recTipo}
                  onChange={(e) => setRecTipo(e.target.value as 'despesa' | 'receita')}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-brand-600"
                >
                  <option value="despesa">Despesa fixa</option>
                  <option value="receita">Receita fixa (Salário)</option>
                </select>
              </div>
              <div className="grid grid-cols-3 gap-2">
                <input
                  type="text"
                  inputMode="decimal"
                  required
                  value={recValorStr}
                  onChange={(e) => setRecValorStr(e.target.value)}
                  placeholder="Valor R$"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-brand-600"
                />
                <input
                  type="number"
                  min={1}
                  max={28}
                  value={recDia}
                  onChange={(e) => setRecDia(e.target.value)}
                  placeholder="Dia"
                  className="rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-brand-600"
                />
                <select
                  value={recContaId}
                  onChange={(e) => setRecContaId(e.target.value)}
                  className="rounded-xl border border-slate-200 bg-white px-2 py-2 text-xs outline-none focus:border-brand-600"
                >
                  {usableAccounts.map((a) => (
                    <option key={a.id} value={a.id}>
                      {a.nome}
                    </option>
                  ))}
                </select>
              </div>
              <div className="flex gap-2">
                <select
                  value={recCatId}
                  onChange={(e) => setRecCatId(e.target.value)}
                  className="flex-1 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs outline-none focus:border-brand-600"
                >
                  <option value="">Categoria (opcional)</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nome}
                    </option>
                  ))}
                </select>
                {editingRecId && (
                  <button
                    type="button"
                    onClick={cancelEditRecurring}
                    className="inline-flex items-center gap-1 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
                    title="Cancelar edição"
                  >
                    <X className="h-3.5 w-3.5" />
                  </button>
                )}
                <button
                  type="submit"
                  disabled={savingRec}
                  className="inline-flex items-center gap-1 rounded-xl bg-brand-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
                >
                  <Plus className="h-3.5 w-3.5" />
                  {editingRecId ? 'Atualizar fixa' : 'Salvar fixa'}
                </button>
              </div>
            </form>
          ) : (
            <p className="mt-4 text-xs text-slate-500">
              Crie uma conta primeiro para cadastrar recorrências.
            </p>
          )}

          {recurrings.length > 0 && (
            <ul className="mt-4 divide-y divide-sand-100">
              {recurrings.map((r) => (
                <li key={r.id} className="flex items-center justify-between py-2.5 text-xs">
                  <div>
                    <p className="font-semibold text-slate-900">
                      Dia {r.dia} · {r.descricao}
                    </p>
                    <p className="text-[11px] text-slate-500">
                      {r.contaNome}
                      {r.ultimaCompetenciaGerada === competencia ? ' · Já lançada neste mês' : ''}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <span
                      className={`font-bold ${
                        r.tipo === 'receita' ? 'text-brand-700' : 'text-rose-600'
                      }`}
                    >
                      {formatarBRL(r.valor)}
                    </span>
                    <button
                      type="button"
                      onClick={() => startEditRecurring(r)}
                      className="text-slate-400 hover:text-brand-700"
                      title="Editar conta fixa"
                    >
                      <Pencil className="h-3.5 w-3.5" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteRecurring(r.id)}
                      className="text-slate-400 hover:text-rose-600"
                      title="Excluir conta fixa"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </div>
  );
}
