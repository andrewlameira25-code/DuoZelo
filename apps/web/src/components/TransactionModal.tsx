'use client';

import { useState, type FormEvent } from 'react';
import { Loader2, X } from 'lucide-react';
import {
  reaisParaCentavos,
  type EscopoTransacao,
  type TipoTransacao,
} from '@duozelo/shared';
import {
  apiFetch,
  ApiClientError,
  type AccountItem,
  type CategoryItem,
} from '@/lib/api';

interface TransactionModalProps {
  coupleId: string;
  accounts: AccountItem[];
  categories: CategoryItem[];
  members?: Array<{ userId: string; nome: string }>;
  currentUserId?: string;
  onClose: () => void;
  onCreated: () => Promise<void>;
}

export function TransactionModal({
  coupleId,
  accounts,
  categories,
  members = [],
  currentUserId,
  onClose,
  onCreated,
}: TransactionModalProps) {
  const usableAccounts = accounts.filter((a) => a.podeVerExtrato);
  const [tipo, setTipo] = useState<TipoTransacao>('despesa');
  const [valorStr, setValorStr] = useState('');
  const [contaId, setContaId] = useState(usableAccounts[0]?.id ?? '');
  const [contaDestinoId, setContaDestinoId] = useState(usableAccounts[1]?.id ?? '');
  const [categoriaId, setCategoriaId] = useState('');
  const [escopo, setEscopo] = useState<EscopoTransacao>('comum');
  const [pagadorId, setPagadorId] = useState(currentUserId ?? members[0]?.userId ?? '');
  const [descricao, setDescricao] = useState('');
  const [data, setData] = useState(() => new Date().toISOString().slice(0, 10));
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const filteredCategories = categories.filter(
    (c) => c.tipo === 'ambos' || c.tipo === tipo,
  );

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErro(null);

    const parsedValue = Number(valorStr.replace(/\./g, '').replace(',', '.'));
    if (!Number.isFinite(parsedValue) || parsedValue <= 0) {
      setErro('Informe um valor maior que zero (ex.: 87,50)');
      return;
    }

    setLoading(true);
    try {
      await apiFetch(`/api/v1/couples/${coupleId}/transactions`, {
        method: 'POST',
        body: JSON.stringify({
          tipo,
          contaId,
          ...(tipo === 'transferencia' ? { contaDestinoId } : {}),
          ...(tipo !== 'transferencia' && categoriaId ? { categoriaId } : {}),
          escopo: tipo === 'transferencia' ? 'comum' : escopo,
          valor: reaisParaCentavos(parsedValue),
          data,
          descricao,
          ...(pagadorId ? { pagadorId } : {}),
        }),
      });

      await onCreated();
      onClose();
    } catch (err) {
      setErro(err instanceof ApiClientError ? err.message : 'Erro ao registrar lançamento.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-slate-900/50 p-0 sm:items-center sm:p-4">
      <div className="w-full max-w-md rounded-t-2xl bg-white p-6 shadow-xl sm:rounded-2xl">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">Novo Lançamento</h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div className="grid grid-cols-3 gap-1.5 rounded-xl bg-sand-100 p-1">
            {(['despesa', 'receita', 'transferencia'] as const).map((t) => (
              <button
                key={t}
                type="button"
                onClick={() => {
                  setTipo(t);
                  setCategoriaId('');
                }}
                className={`rounded-lg py-2 text-xs font-semibold capitalize transition ${
                  tipo === t
                    ? t === 'despesa'
                      ? 'bg-rose-600 text-white shadow-xs'
                      : t === 'receita'
                        ? 'bg-brand-700 text-white shadow-xs'
                        : 'bg-slate-800 text-white shadow-xs'
                    : 'text-slate-600 hover:text-slate-900'
                }`}
              >
                {t === 'transferencia' ? 'Transferência' : t}
              </button>
            ))}
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Valor (R$)</label>
              <input
                type="text"
                inputMode="decimal"
                required
                autoFocus
                value={valorStr}
                onChange={(e) => setValorStr(e.target.value)}
                placeholder="0,00"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-base font-bold text-slate-900 outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-slate-700">Data</label>
              <input
                type="date"
                required
                value={data}
                onChange={(e) => setData(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-brand-600"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              {tipo === 'transferencia' ? 'Conta de origem' : 'Conta'}
            </label>
            <select
              required
              value={contaId}
              onChange={(e) => setContaId(e.target.value)}
              className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-600"
            >
              {usableAccounts.map((acc) => (
                <option key={acc.id} value={acc.id}>
                  {acc.nome} ({acc.visibilidade})
                </option>
              ))}
            </select>
          </div>

          {tipo === 'transferencia' ? (
            <div>
              <label className="block text-xs font-semibold text-slate-700">
                Conta de destino
              </label>
              <select
                required
                value={contaDestinoId}
                onChange={(e) => setContaDestinoId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-600"
              >
                <option value="">Selecione a conta destino</option>
                {accounts
                  .filter((a) => a.id !== contaId)
                  .map((acc) => (
                    <option key={acc.id} value={acc.id}>
                      {acc.nome}
                    </option>
                  ))}
              </select>
            </div>
          ) : (
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-xs font-semibold text-slate-700">Categoria</label>
                <select
                  value={categoriaId}
                  onChange={(e) => setCategoriaId(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-600"
                >
                  <option value="">Sem categoria</option>
                  {filteredCategories.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.nome}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-700">Escopo</label>
                <select
                  value={escopo}
                  onChange={(e) => setEscopo(e.target.value as EscopoTransacao)}
                  className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-600"
                >
                  <option value="comum">Comum (Casal)</option>
                  <option value="individual">Individual</option>
                  <option value="reembolso">Reembolso</option>
                </select>
              </div>
            </div>
          )}

          {members.length > 1 && tipo === 'despesa' && (
            <div>
              <label className="block text-xs font-semibold text-slate-700">Quem pagou?</label>
              <select
                value={pagadorId}
                onChange={(e) => setPagadorId(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-600"
              >
                {members.map((m) => (
                  <option key={m.userId} value={m.userId}>
                    {m.nome}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Descrição (opcional)
            </label>
            <input
              type="text"
              maxLength={140}
              value={descricao}
              onChange={(e) => setDescricao(e.target.value)}
              placeholder="Ex.: Mercado da semana, Salário, Aluguel..."
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-brand-600"
            />
          </div>

          {erro && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {erro}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-700 px-4 py-3 text-sm font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? 'Salvando...' : 'Confirmar lançamento'}
          </button>
        </form>
      </div>
    </div>
  );
}
