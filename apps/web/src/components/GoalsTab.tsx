'use client';

import { useState, type FormEvent } from 'react';
import { PartyPopper, Pencil, PiggyBank, Plus, Sparkles, Target, Trash2, X } from 'lucide-react';
import { formatarBRL, reaisParaCentavos } from '@duozelo/shared';
import { apiFetch, ApiClientError, type GoalItem } from '@/lib/api';

interface GoalsTabProps {
  coupleId: string;
  goals: GoalItem[];
  modoSolo?: boolean;
  onRefresh: () => Promise<void>;
}

const TEMPLATES = [
  { nome: 'Reserva de Emergência (6 meses)', valor: '18000,00' },
  { nome: 'Viagem do Casal', valor: '8000,00' },
  { nome: 'Entrada da Casa Própria', valor: '60000,00' },
  { nome: 'Casamento', valor: '35000,00' },
];

function formatarDataBR(isoDate: string): string {
  const [y, m, d] = isoDate.split('-');
  if (!y || !m || !d) return isoDate;
  return `${d}/${m}/${y}`;
}

function formatarMeses(n: number): string {
  return n === 1 ? '1 mês' : `${n} meses`;
}

export function GoalsTab({ coupleId, goals, modoSolo = false, onRefresh }: GoalsTabProps) {
  const [editingGoalId, setEditingGoalId] = useState<string | null>(null);
  const [nome, setNome] = useState('');
  const [alvoStr, setAlvoStr] = useState('');
  const [prazo, setPrazo] = useState('');
  const [creating, setCreating] = useState(false);

  const [aporteGoalId, setAporteGoalId] = useState<string | null>(null);
  const [aporteValStr, setAporteValStr] = useState('');
  const [simExtras, setSimExtras] = useState<Record<string, number>>({});
  const [msg, setMsg] = useState<string | null>(null);

  function startEditGoal(g: GoalItem) {
    setEditingGoalId(g.id);
    setNome(g.nome);
    setAlvoStr((g.valorAlvo / 100).toFixed(2).replace('.', ','));
    setPrazo(g.prazo ?? '');
    setMsg(null);
  }

  function cancelEditGoal() {
    setEditingGoalId(null);
    setNome('');
    setAlvoStr('');
    setPrazo('');
  }

  async function handleSaveGoal(e: FormEvent) {
    e.preventDefault();
    const val = Number(alvoStr.replace(/\./g, '').replace(',', '.'));
    if (!Number.isFinite(val) || val <= 0) return;
    setCreating(true);
    setMsg(null);
    try {
      if (editingGoalId) {
        await apiFetch(`/api/v1/couples/${coupleId}/goals/${editingGoalId}`, {
          method: 'PATCH',
          body: JSON.stringify({
            nome,
            valorAlvo: reaisParaCentavos(val),
            prazo: prazo || null,
          }),
        });
        cancelEditGoal();
        await onRefresh();
        setMsg('Meta atualizada com sucesso (aportes preservados).');
      } else {
        await apiFetch(`/api/v1/couples/${coupleId}/goals`, {
          method: 'POST',
          body: JSON.stringify({
            nome,
            valorAlvo: reaisParaCentavos(val),
            prazo: prazo || undefined,
          }),
        });
        cancelEditGoal();
        await onRefresh();
        setMsg('Meta criada! Comecem a registrar os aportes juntos.');
      }
    } catch (err) {
      setMsg(err instanceof ApiClientError ? err.message : 'Erro ao salvar meta.');
    } finally {
      setCreating(false);
    }
  }

  async function handleAddContribution(goalId: string) {
    const val = Number(aporteValStr.replace(/\./g, '').replace(',', '.'));
    if (!Number.isFinite(val) || val <= 0) return;
    setMsg(null);
    try {
      const res = await apiFetch<{ bateuMetaAgora: boolean }>(
        `/api/v1/couples/${coupleId}/goals/${goalId}/contributions`,
        {
          method: 'POST',
          body: JSON.stringify({ valor: reaisParaCentavos(val) }),
        },
      );
      setAporteGoalId(null);
      setAporteValStr('');
      await onRefresh();
      setMsg(
        res.bateuMetaAgora
          ? '🎉 Parabéns ao casal! Vocês atingiram 100% desta meta juntos!'
          : 'Aporte registrado com sucesso!',
      );
    } catch (err) {
      setMsg(err instanceof ApiClientError ? err.message : 'Erro ao registrar aporte.');
    }
  }

  async function handleDeleteGoal(goalId: string) {
    await apiFetch(`/api/v1/couples/${coupleId}/goals/${goalId}`, { method: 'DELETE' });
    await onRefresh();
  }

  return (
    <div className="space-y-6">
      {msg && (
        <div className="rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-xs font-semibold text-brand-900">
          {msg}
        </div>
      )}

      <section className="rounded-2xl border border-sand-200 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-2">
          <Target className="h-4 w-4 text-brand-700" />
          <h2 className="text-sm font-bold text-slate-900">
            {modoSolo ? 'Minhas Metas' : 'Nova Meta do Casal'}
          </h2>
        </div>

        <div className="mt-3 flex flex-wrap gap-1.5">
          {TEMPLATES.map((t) => (
            <button
              key={t.nome}
              type="button"
              onClick={() => {
                setNome(t.nome);
                setAlvoStr(t.valor);
              }}
              className="rounded-full bg-sand-100 px-3 py-1 text-[11px] font-medium text-slate-700 hover:bg-brand-50 hover:text-brand-800"
            >
              + {t.nome}
            </button>
          ))}
        </div>

        <form onSubmit={handleSaveGoal} className="mt-4 grid gap-2 sm:grid-cols-4">
          <input
            type="text"
            required
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder="Nome do sonho/meta"
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-brand-600 sm:col-span-2"
          />
          <input
            type="text"
            inputMode="decimal"
            required
            value={alvoStr}
            onChange={(e) => setAlvoStr(e.target.value)}
            placeholder="Valor alvo (R$)"
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-brand-600"
          />
          <div className="flex gap-2">
            <input
              type="date"
              value={prazo}
              onChange={(e) => setPrazo(e.target.value)}
              className="w-full rounded-xl border border-slate-200 px-2.5 py-2 text-xs outline-none focus:border-brand-600"
            />
            {editingGoalId && (
              <button
                type="button"
                onClick={cancelEditGoal}
                className="inline-flex shrink-0 items-center rounded-xl border border-slate-200 px-2.5 py-2 text-xs text-slate-600 hover:bg-slate-50"
                title="Cancelar edição"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="submit"
              disabled={creating}
              className="inline-flex shrink-0 items-center gap-1 rounded-xl bg-brand-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
            >
              <Plus className="h-3.5 w-3.5" />
              {editingGoalId ? 'Salvar' : 'Criar'}
            </button>
          </div>
        </form>
      </section>

      {goals.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-sand-200 bg-white p-8 text-center text-xs text-slate-500">
          Nenhuma meta cadastrada ainda. Escolha um template acima para começar!
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {goals.map((g) => {
            const extraReais = simExtras[g.id] ?? 200;
            const extraCentavos = extraReais * 100;
            const mensalBase = g.aporteMensalSugerido ?? 50000;
            const mesesComExtra =
              g.falta > 0 ? Math.ceil(g.falta / (mensalBase + extraCentavos)) : 0;
            const mesesEconomizados =
              g.mesesRestantes && mesesComExtra > 0
                ? Math.max(0, g.mesesRestantes - mesesComExtra)
                : 0;

            return (
              <article
                key={g.id}
                className={`rounded-2xl border bg-white p-5 shadow-xs ${
                  g.status === 'concluida' ? 'border-brand-400 bg-brand-50/30' : 'border-sand-200'
                }`}
              >
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <div className="flex items-center gap-1.5">
                      {g.status === 'concluida' && (
                        <PartyPopper className="h-4 w-4 text-brand-700" />
                      )}
                      <h3 className="text-sm font-bold text-slate-900">{g.nome}</h3>
                    </div>
                    <p className="mt-0.5 text-xs text-slate-500">
                      {formatarBRL(g.totalAcumulado)} de {formatarBRL(g.valorAlvo)} ({g.percentual}%)
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={() => startEditGoal(g)}
                      className="text-slate-400 hover:text-brand-700"
                      title="Editar meta"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteGoal(g.id)}
                      className="text-slate-400 hover:text-rose-600"
                      title="Excluir meta"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </div>

                <div className="mt-3 h-2.5 w-full overflow-hidden rounded-full bg-sand-100">
                  <div
                    className="h-full rounded-full bg-brand-600 transition-all"
                    style={{ width: `${Math.min(100, g.percentual)}%` }}
                  />
                </div>

                {g.aporteMensalSugerido && g.prazo && g.status !== 'concluida' && (
                  <p className="mt-2.5 text-xs font-medium text-brand-800">
                    Guardem <strong>{formatarBRL(g.aporteMensalSugerido)}/mês</strong> para
                    chegar em <strong>{formatarDataBR(g.prazo)}</strong>.
                  </p>
                )}

                {g.aportesPorPessoa.length > 0 && (
                  <div className="mt-3 flex flex-wrap gap-1.5">
                    {g.aportesPorPessoa.map((p) => (
                      <span
                        key={p.nome}
                        className="rounded-full bg-sand-100 px-2.5 py-0.5 text-[11px] font-medium text-slate-700"
                      >
                        {p.nome}: {formatarBRL(p.total)}
                      </span>
                    ))}
                  </div>
                )}

                {g.falta > 0 && (
                  <div className="mt-3 rounded-xl bg-sand-50 p-3 text-[11px] text-slate-600">
                    <div className="flex items-center gap-1 font-semibold text-slate-800">
                      <Sparkles className="h-3.5 w-3.5 text-brand-700" />
                      Simulador: e se guardarmos +{formatarBRL(extraCentavos)}/mês?
                    </div>
                    <input
                      type="range"
                      min={50}
                      max={2000}
                      step={50}
                      value={extraReais}
                      onChange={(e) =>
                        setSimExtras((prev) => ({
                          ...prev,
                          [g.id]: Number(e.target.value),
                        }))
                      }
                      className="mt-1.5 w-full accent-brand-700"
                    />
                    <p>
                      Com <strong>{formatarBRL(mensalBase + extraCentavos)}/mês</strong>, vocês
                      alcançam a meta em <strong>{formatarMeses(mesesComExtra)}</strong>
                      {mesesEconomizados > 0
                        ? ` (${formatarMeses(mesesEconomizados)} antes do prazo!)`
                        : '.'}
                    </p>
                  </div>
                )}

                <div className="mt-4">
                  {aporteGoalId === g.id ? (
                    <div className="flex gap-2">
                      <input
                        type="text"
                        inputMode="decimal"
                        value={aporteValStr}
                        onChange={(e) => setAporteValStr(e.target.value)}
                        placeholder="Valor do aporte (R$)"
                        className="w-full rounded-xl border border-slate-200 px-3 py-1.5 text-xs outline-none focus:border-brand-600"
                      />
                      <button
                        type="button"
                        onClick={() => void handleAddContribution(g.id)}
                        className="rounded-xl bg-brand-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-800"
                      >
                        Confirmar
                      </button>
                    </div>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setAporteGoalId(g.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-brand-200 bg-brand-50 px-3 py-1.5 text-xs font-semibold text-brand-800 hover:bg-brand-100"
                    >
                      <PiggyBank className="h-3.5 w-3.5" />
                      Registrar aporte
                    </button>
                  )}
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
}
