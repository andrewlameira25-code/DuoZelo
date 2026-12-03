'use client';

import { useState, type FormEvent } from 'react';
import { BookHeart, Heart, Loader2, Plus, Trash2 } from 'lucide-react';
import { formatarBRL, reaisParaCentavos } from '@duozelo/shared';
import { apiFetch, ApiClientError, type GenerosityResponse } from '@/lib/api';

interface GenerosityTabProps {
  coupleId: string;
  data: GenerosityResponse | null;
  onRefresh: () => Promise<void>;
}

export function GenerosityTab({ coupleId, data, onRefresh }: GenerosityTabProps) {
  const [tipo, setTipo] = useState<'dizimo' | 'oferta' | 'doacao'>('dizimo');
  const [valorStr, setValorStr] = useState('');
  const [destino, setDestino] = useState('');
  const [observacao, setObservacao] = useState('');
  const [saving, setSaving] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    const val = Number(valorStr.replace(/\./g, '').replace(',', '.'));
    if (!Number.isFinite(val) || val <= 0) return;
    setSaving(true);
    setMsg(null);
    try {
      await apiFetch(`/api/v1/couples/${coupleId}/generosity`, {
        method: 'POST',
        body: JSON.stringify({
          tipo,
          valor: reaisParaCentavos(val),
          destino,
          observacao,
        }),
      });
      setValorStr('');
      setDestino('');
      setObservacao('');
      await onRefresh();
      setMsg('Registro de generosidade salvo com gratidão.');
    } catch (err) {
      setMsg(err instanceof ApiClientError ? err.message : 'Erro ao registrar.');
    } finally {
      setSaving(false);
    }
  }

  async function handleDelete(id: string) {
    await apiFetch(`/api/v1/couples/${coupleId}/generosity/${id}`, { method: 'DELETE' });
    await onRefresh();
  }

  return (
    <div className="space-y-6">
      {msg && (
        <div className="rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-xs font-medium text-brand-900">
          {msg}
        </div>
      )}

      {data?.principioDoMes && (
        <section className="rounded-2xl border border-brand-200 bg-brand-50/50 p-5">
          <div className="flex items-center gap-2 text-xs font-bold text-brand-800">
            <BookHeart className="h-4 w-4" />
            Princípio de Mordomia do Mês — {data.principioDoMes.referencia}
          </div>
          <p className="mt-2 text-sm italic text-slate-800">“{data.principioDoMes.texto}”</p>
        </section>
      )}

      <div className="grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-sand-200 bg-white p-4 shadow-xs">
          <p className="text-xs text-slate-500">Total entregue no mês ({data?.competencia})</p>
          <p className="mt-1 text-2xl font-extrabold text-brand-700">
            {formatarBRL(data?.totalMes ?? 0)}
          </p>
        </div>
        <div className="rounded-2xl border border-sand-200 bg-white p-4 shadow-xs">
          <p className="text-xs text-slate-500">Referência de 10% sobre receitas do mês</p>
          <div className="mt-1 flex items-center justify-between">
            <p className="text-2xl font-extrabold text-slate-900">
              {formatarBRL(data?.sugestaoDizimo10 ?? 0)}
            </p>
            {(data?.sugestaoDizimo10 ?? 0) > 0 && (
              <button
                type="button"
                onClick={() => {
                  setTipo('dizimo');
                  setValorStr(((data?.sugestaoDizimo10 ?? 0) / 100).toFixed(2).replace('.', ','));
                }}
                className="rounded-lg bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-800 hover:bg-brand-100"
              >
                Usar valor
              </button>
            )}
          </div>
        </div>
      </div>

      <section className="rounded-2xl border border-sand-200 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-2">
          <Heart className="h-4 w-4 text-brand-700" />
          <h2 className="text-sm font-bold text-slate-900">Registrar Generosidade</h2>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 grid gap-2 sm:grid-cols-5">
          <select
            value={tipo}
            onChange={(e) => setTipo(e.target.value as 'dizimo' | 'oferta' | 'doacao')}
            className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
          >
            <option value="dizimo">Dízimo</option>
            <option value="oferta">Oferta</option>
            <option value="doacao">Doação / Ação Social</option>
          </select>
          <input
            type="text"
            inputMode="decimal"
            required
            value={valorStr}
            onChange={(e) => setValorStr(e.target.value)}
            placeholder="Valor R$"
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-brand-600"
          />
          <input
            type="text"
            required
            value={destino}
            onChange={(e) => setDestino(e.target.value)}
            placeholder="Destino (Igreja, ONG...)"
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-brand-600"
          />
          <input
            type="text"
            value={observacao}
            onChange={(e) => setObservacao(e.target.value)}
            placeholder="Observação (opcional)"
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-brand-600"
          />
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center justify-center gap-1 rounded-xl bg-brand-700 px-3 py-2 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
          >
            {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plus className="h-3.5 w-3.5" />}
            Registrar
          </button>
        </form>

        {(data?.registros.length ?? 0) > 0 && (
          <ul className="mt-5 divide-y divide-sand-100">
            {data!.registros.map((r) => (
              <li key={r.id} className="flex items-center justify-between py-2.5 text-xs">
                <div>
                  <p className="font-bold capitalize text-slate-900">
                    {r.tipo} · {r.destino}
                  </p>
                  <p className="text-[11px] text-slate-500">
                    {r.data.split('-').reverse().join('/')} · por {r.autorNome}
                    {r.observacao ? ` · ${r.observacao}` : ''}
                  </p>
                </div>
                <div className="flex items-center gap-3">
                  <span className="font-extrabold text-brand-700">
                    {formatarBRL(r.valor)}
                  </span>
                  <button
                    type="button"
                    onClick={() => void handleDelete(r.id)}
                    className="text-slate-400 hover:text-rose-600"
                  >
                    <Trash2 className="h-4 w-4" />
                  </button>
                </div>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
