'use client';

import { useState, type FormEvent } from 'react';
import { Loader2, X } from 'lucide-react';
import {
  TIPOS_CONTA,
  VISIBILIDADES,
  reaisParaCentavos,
  type TipoConta,
  type Visibilidade,
} from '@duozelo/shared';
import { apiFetch, ApiClientError, type AccountItem } from '@/lib/api';

interface AccountModalProps {
  coupleId: string;
  editingAccount?: AccountItem | null;
  onClose: () => void;
  onCreated: () => Promise<void>;
}

const LABELS_TIPO: Record<TipoConta, string> = {
  corrente: 'Conta Corrente',
  poupanca: 'Poupança',
  dinheiro: 'Dinheiro / Carteira',
  digital: 'Conta Digital',
  pj: 'Conta PJ / Negócio',
  investimento: 'Investimento',
};

const LABELS_VISIBILIDADE: Record<Visibilidade, string> = {
  compartilhada: 'Compartilhada (saldo e extrato visíveis)',
  agregada: 'Saldo agregado (parceiro vê total, não o extrato)',
  privada: 'Privada (somente você vê)',
};

export function AccountModal({
  coupleId,
  editingAccount,
  onClose,
  onCreated,
}: AccountModalProps) {
  const isEditing = Boolean(editingAccount);
  const [nome, setNome] = useState(editingAccount?.nome ?? '');
  const [tipo, setTipo] = useState<TipoConta>((editingAccount?.tipo as TipoConta) ?? 'corrente');
  const [saldoStr, setSaldoStr] = useState('0,00');
  const [visibilidade, setVisibilidade] = useState<Visibilidade>(
    editingAccount?.visibilidade ?? 'compartilhada',
  );
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setLoading(true);

    try {
      if (isEditing && editingAccount) {
        await apiFetch(`/api/v1/couples/${coupleId}/accounts/${editingAccount.id}`, {
          method: 'PATCH',
          body: JSON.stringify({ nome, tipo, visibilidade }),
        });
      } else {
        const normalized = Number(saldoStr.replace(/\./g, '').replace(',', '.'));
        if (!Number.isFinite(normalized)) {
          setErro('Informe um saldo inicial válido (ex.: 1500,00)');
          setLoading(false);
          return;
        }

        await apiFetch(`/api/v1/couples/${coupleId}/accounts`, {
          method: 'POST',
          body: JSON.stringify({
            nome,
            tipo,
            saldoInicial: reaisParaCentavos(normalized),
            visibilidade,
          }),
        });
      }

      await onCreated();
      onClose();
    } catch (err) {
      setErro(err instanceof ApiClientError ? err.message : 'Erro ao salvar conta.');
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs">
      <div className="w-full max-w-md rounded-2xl bg-white p-6 shadow-xl">
        <div className="flex items-center justify-between">
          <h2 className="text-base font-bold text-slate-900">
            {isEditing ? 'Editar Conta' : 'Nova Conta'}
          </h2>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="mt-4 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-slate-700">Nome da conta</label>
            <input
              type="text"
              required
              minLength={2}
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex.: Nubank Casal, Itaú Andrew..."
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
            />
          </div>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-xs font-semibold text-slate-700">Tipo</label>
              <select
                value={tipo}
                onChange={(e) => setTipo(e.target.value as TipoConta)}
                className="mt-1 w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm outline-none focus:border-brand-600"
              >
                {TIPOS_CONTA.map((t) => (
                  <option key={t} value={t}>
                    {LABELS_TIPO[t]}
                  </option>
                ))}
              </select>
            </div>

            {!isEditing && (
              <div>
                <label className="block text-xs font-semibold text-slate-700">
                  Saldo inicial (R$)
                </label>
                <input
                  type="text"
                  inputMode="decimal"
                  value={saldoStr}
                  onChange={(e) => setSaldoStr(e.target.value)}
                  placeholder="0,00"
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2.5 text-sm outline-none focus:border-brand-600"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-xs font-semibold text-slate-700">
              Privacidade (quem pode ver)
            </label>
            <div className="mt-1.5 space-y-1.5">
              {VISIBILIDADES.map((v) => (
                <label
                  key={v}
                  className={`flex cursor-pointer items-center gap-2.5 rounded-xl border px-3 py-2 text-xs transition ${
                    visibilidade === v
                      ? 'border-brand-600 bg-brand-50 font-semibold text-brand-900'
                      : 'border-slate-200 text-slate-700 hover:bg-sand-50'
                  }`}
                >
                  <input
                    type="radio"
                    name="visibilidade"
                    value={v}
                    checked={visibilidade === v}
                    onChange={() => setVisibilidade(v)}
                    className="accent-brand-700"
                  />
                  <span>{LABELS_VISIBILIDADE[v]}</span>
                </label>
              ))}
            </div>
          </div>

          {erro && (
            <p className="rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              {erro}
            </p>
          )}

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={onClose}
              className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              Cancelar
            </button>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
            >
              {loading && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Salvar conta
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
