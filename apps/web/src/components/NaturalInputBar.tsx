'use client';

import { useMemo, useState, type FormEvent } from 'react';
import { Loader2, Sparkles, Wand2 } from 'lucide-react';
import {
  formatarBRL,
  parseNaturalLanguageTransaction,
} from '@duozelo/shared';
import {
  apiFetch,
  ApiClientError,
  type AccountItem,
  type CategoryItem,
} from '@/lib/api';

interface NaturalInputBarProps {
  coupleId: string;
  accounts: AccountItem[];
  categories: CategoryItem[];
  onCreated: () => Promise<void>;
}

export function NaturalInputBar({
  coupleId,
  accounts,
  categories,
  onCreated,
}: NaturalInputBarProps) {
  const usableAccounts = accounts.filter((a) => a.podeVerExtrato);
  const [text, setText] = useState('');
  const [contaId, setContaId] = useState(usableAccounts[0]?.id ?? '');
  const [tipoOverride, setTipoOverride] = useState<'despesa' | 'receita' | null>(null);
  const [categoriaIdOverride, setCategoriaIdOverride] = useState<string | null>(null);
  const [escopo, setEscopo] = useState<'comum' | 'individual'>('comum');
  const [saving, setSaving] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  const parsed = useMemo(() => parseNaturalLanguageTransaction(text), [text]);

  const effectiveTipo: 'despesa' | 'receita' = tipoOverride ?? parsed?.tipo ?? 'despesa';

  const availableCategories = useMemo(() => {
    const byType = categories.filter(
      (c) => c.tipo === effectiveTipo || c.tipo === 'ambos',
    );
    return byType.length > 0 ? byType : categories;
  }, [categories, effectiveTipo]);

  const suggestedCategoryId = useMemo(() => {
    if (!parsed) return '';
    const exact = availableCategories.find(
      (c) => c.nome.toLowerCase() === parsed.categoriaSugerida.toLowerCase(),
    );
    if (exact) return exact.id;
    const outros = availableCategories.find((c) => c.nome.toLowerCase() === 'outros');
    return outros?.id ?? availableCategories[0]?.id ?? '';
  }, [availableCategories, parsed]);

  const effectiveCategoryId =
    categoriaIdOverride && availableCategories.some((c) => c.id === categoriaIdOverride)
      ? categoriaIdOverride
      : suggestedCategoryId;

  if (usableAccounts.length === 0) return null;

  async function handleConfirm(e: FormEvent) {
    e.preventDefault();
    if (!parsed) return;
    const targetAccount = contaId || usableAccounts[0]?.id;
    if (!targetAccount) return;

    setSaving(true);
    setErro(null);
    try {
      await apiFetch(`/api/v1/couples/${coupleId}/transactions`, {
        method: 'POST',
        body: JSON.stringify({
          tipo: effectiveTipo,
          contaId: targetAccount,
          ...(effectiveCategoryId ? { categoriaId: effectiveCategoryId } : {}),
          escopo,
          valor: parsed.valorCentavos,
          data: parsed.dataIso,
          descricao: parsed.descricao,
        }),
      });
      setText('');
      setTipoOverride(null);
      setCategoriaIdOverride(null);
      await onCreated();
    } catch (err) {
      setErro(err instanceof ApiClientError ? err.message : 'Erro ao registrar lançamento.');
    } finally {
      setSaving(false);
    }
  }

  return (
    <form
      onSubmit={handleConfirm}
      className="rounded-2xl border border-brand-200 bg-white p-4 shadow-xs"
    >
      <div className="flex items-center gap-2 text-xs font-bold text-brand-800">
        <Wand2 className="h-4 w-4" />
        Lançamento Inteligente (digite como você fala)
      </div>

      <div className="mt-2.5 flex flex-wrap gap-2">
        <input
          type="text"
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            if (!e.target.value.trim()) {
              setTipoOverride(null);
              setCategoriaIdOverride(null);
            }
          }}
          placeholder='Ex.: "gastei 87,50 no mercado ontem" ou "recebi 3500 salario hoje"'
          className="flex-1 rounded-xl border border-slate-200 px-3.5 py-2 text-xs outline-none focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
        />
        <select
          value={contaId || usableAccounts[0]?.id || ''}
          onChange={(e) => setContaId(e.target.value)}
          className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
        >
          {usableAccounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.nome}
            </option>
          ))}
        </select>
        <button
          type="submit"
          disabled={!parsed || saving}
          className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-40"
        >
          {saving ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Sparkles className="h-3.5 w-3.5" />}
          Lançar
        </button>
      </div>

      {parsed && (
        <div className="mt-2.5 flex flex-wrap items-center gap-2 rounded-xl bg-brand-50 px-3 py-2 text-[11px] text-brand-900">
          <select
            aria-label="Tipo do lançamento"
            value={effectiveTipo}
            onChange={(e) => {
              setTipoOverride(e.target.value as 'despesa' | 'receita');
              setCategoriaIdOverride(null);
            }}
            className="rounded-lg border border-brand-200 bg-white px-2 py-0.5 text-[11px] font-bold uppercase text-brand-900 outline-none focus:border-brand-600"
          >
            <option value="despesa">DESPESA</option>
            <option value="receita">RECEITA</option>
          </select>

          <span>·</span>
          <strong>{formatarBRL(parsed.valorCentavos)}</strong>
          <span>·</span>

          <label className="inline-flex items-center gap-1">
            <span>Categoria:</span>
            <select
              aria-label="Categoria do lançamento"
              value={effectiveCategoryId}
              onChange={(e) => setCategoriaIdOverride(e.target.value)}
              className="rounded-lg border border-brand-200 bg-white px-2 py-0.5 text-[11px] font-bold text-brand-900 outline-none focus:border-brand-600"
            >
              {availableCategories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.nome}
                </option>
              ))}
            </select>
          </label>

          <span>·</span>

          <select
            aria-label="Escopo do lançamento"
            value={escopo}
            onChange={(e) => setEscopo(e.target.value as 'comum' | 'individual')}
            className="rounded-lg border border-brand-200 bg-white px-2 py-0.5 text-[11px] font-semibold text-brand-900 outline-none focus:border-brand-600"
          >
            <option value="comum">Comum</option>
            <option value="individual">Individual</option>
          </select>

          <span>·</span>
          <span>Descrição: <strong>{parsed.descricao}</strong></span>
          <span>·</span>
          <span>Data: {parsed.dataIso.split('-').reverse().join('/')}</span>
        </div>
      )}

      {erro && <p className="mt-2 text-xs text-rose-600">{erro}</p>}
    </form>
  );
}
