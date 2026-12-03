'use client';

import { useState, type FormEvent } from 'react';
import { CheckCircle2, CreditCard, Loader2, Plus, ShoppingBag, Trash2 } from 'lucide-react';
import { formatarBRL, reaisParaCentavos } from '@duozelo/shared';
import {
  apiFetch,
  ApiClientError,
  type AccountItem,
  type CardsResponse,
  type CategoryItem,
} from '@/lib/api';

interface CardsTabProps {
  coupleId: string;
  competencia: string;
  cardsData: CardsResponse | null;
  accounts: AccountItem[];
  categories: CategoryItem[];
  onRefresh: () => Promise<void>;
}

export function CardsTab({
  coupleId,
  competencia,
  cardsData,
  accounts,
  categories,
  onRefresh,
}: CardsTabProps) {
  const usableAccounts = accounts.filter((a) => a.podeVerExtrato);
  const expenseCats = categories.filter((c) => c.tipo !== 'receita');

  const [nome, setNome] = useState('');
  const [limiteStr, setLimiteStr] = useState('');
  const [digitos, setDigitos] = useState('');
  const [diaFechamento, setDiaFechamento] = useState('8');
  const [diaVencimento, setDiaVencimento] = useState('15');
  const [savingCard, setSavingCard] = useState(false);

  const [buyCardId, setBuyCardId] = useState<string | null>(null);
  const [buyDesc, setBuyDesc] = useState('');
  const [buyValorStr, setBuyValorStr] = useState('');
  const [buyParcelas, setBuyParcelas] = useState('1');
  const [buyCatId, setBuyCatId] = useState('');
  const [buying, setBuying] = useState(false);
  const [buyError, setBuyError] = useState<string | null>(null);

  const [payAccountId, setPayAccountId] = useState(usableAccounts[0]?.id ?? '');
  const [payingInvoiceId, setPayingInvoiceId] = useState<string | null>(null);
  const [msg, setMsg] = useState<string | null>(null);

  async function handleCreateCard(e: FormEvent) {
    e.preventDefault();
    const limite = Number(limiteStr.replace(/\./g, '').replace(',', '.'));
    if (!Number.isFinite(limite) || limite <= 0) return;
    setSavingCard(true);
    setMsg(null);
    try {
      await apiFetch(`/api/v1/couples/${coupleId}/cards`, {
        method: 'POST',
        body: JSON.stringify({
          nome,
          limite: reaisParaCentavos(limite),
          ultimosDigitos: digitos || undefined,
          diaFechamento: Number(diaFechamento) || 8,
          diaVencimento: Number(diaVencimento) || 15,
          visibilidade: 'compartilhada',
        }),
      });
      setNome('');
      setLimiteStr('');
      setDigitos('');
      await onRefresh();
      setMsg('Cartão cadastrado com sucesso.');
    } catch (err) {
      setMsg(err instanceof ApiClientError ? err.message : 'Erro ao cadastrar cartão.');
    } finally {
      setSavingCard(false);
    }
  }

  async function handleCardPurchase(e: FormEvent, cardId: string) {
    e.preventDefault();
    const val = Number(buyValorStr.replace(/\./g, '').replace(',', '.'));
    if (!Number.isFinite(val) || val <= 0) {
      setBuyError('Informe um valor válido maior que zero.');
      return;
    }
    setBuying(true);
    setBuyError(null);
    setMsg(null);
    try {
      const res = await apiFetch<{ parcelasGeradas: number }>(
        `/api/v1/couples/${coupleId}/cards/${cardId}/purchases`,
        {
          method: 'POST',
          body: JSON.stringify({
            descricao: buyDesc,
            valorTotal: reaisParaCentavos(val),
            parcelas: Number(buyParcelas) || 1,
            escopo: 'comum',
            ...(buyCatId ? { categoriaId: buyCatId } : {}),
          }),
        },
      );
      setBuyCardId(null);
      setBuyDesc('');
      setBuyValorStr('');
      setBuyParcelas('1');
      await onRefresh();
      setMsg(
        `Compra registrada em ${res.parcelasGeradas}x! O saldo bancário só será debitado ao pagar a fatura (RN03).`,
      );
    } catch (err) {
      const texto =
        err instanceof ApiClientError ? err.message : 'Erro ao lançar compra no cartão.';
      setBuyError(texto);
      setMsg(texto);
    } finally {
      setBuying(false);
    }
  }

  async function handlePayInvoice(invoiceId: string) {
    if (!payAccountId) {
      setMsg('Crie ou selecione uma conta bancária para pagar a fatura.');
      return;
    }
    setPayingInvoiceId(invoiceId);
    setMsg(null);
    try {
      await apiFetch(`/api/v1/couples/${coupleId}/cards/invoices/${invoiceId}/pay`, {
        method: 'POST',
        body: JSON.stringify({ contaId: payAccountId }),
      });
      await onRefresh();
      setMsg('Fatura conciliada como paga e debitada da conta escolhida!');
    } catch (err) {
      setMsg(err instanceof ApiClientError ? err.message : 'Erro ao pagar fatura.');
    } finally {
      setPayingInvoiceId(null);
    }
  }

  async function handleDeleteCard(cardId: string) {
    await apiFetch(`/api/v1/couples/${coupleId}/cards/${cardId}`, { method: 'DELETE' });
    await onRefresh();
  }

  const cartoes = cardsData?.cartoes ?? [];

  return (
    <div className="space-y-6">
      {msg && (
        <div className="rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-xs font-medium text-brand-900">
          {msg}
        </div>
      )}

      <section className="rounded-2xl border border-sand-200 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-2">
          <CreditCard className="h-4 w-4 text-brand-700" />
          <h2 className="text-sm font-bold text-slate-900">Novo Cartão de Crédito</h2>
        </div>

        <form onSubmit={handleCreateCard} className="mt-4 grid gap-2 sm:grid-cols-6">
          <input
            type="text"
            required
            value={nome}
            onChange={(e) => setNome(e.target.value)}
            placeholder="Nome (ex.: Nubank)"
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-brand-600 sm:col-span-2"
          />
          <input
            type="text"
            inputMode="decimal"
            required
            value={limiteStr}
            onChange={(e) => setLimiteStr(e.target.value)}
            placeholder="Limite R$"
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-brand-600"
          />
          <input
            type="text"
            maxLength={4}
            value={digitos}
            onChange={(e) => setDigitos(e.target.value.replace(/\D/g, ''))}
            placeholder="4 dígitos"
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-brand-600"
          />
          <div className="flex gap-1.5">
            <input
              type="number"
              min={1}
              max={28}
              value={diaFechamento}
              onChange={(e) => setDiaFechamento(e.target.value)}
              title="Dia fechamento"
              placeholder="Fech."
              className="w-full rounded-xl border border-slate-200 px-2 py-2 text-xs outline-none focus:border-brand-600"
            />
            <input
              type="number"
              min={1}
              max={28}
              value={diaVencimento}
              onChange={(e) => setDiaVencimento(e.target.value)}
              title="Dia vencimento"
              placeholder="Venc."
              className="w-full rounded-xl border border-slate-200 px-2 py-2 text-xs outline-none focus:border-brand-600"
            />
          </div>
          <button
            type="submit"
            disabled={savingCard}
            className="inline-flex items-center justify-center gap-1 rounded-xl bg-brand-700 px-3 py-2 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
          >
            <Plus className="h-3.5 w-3.5" />
            Adicionar
          </button>
        </form>
      </section>

      {cartoes.length === 0 ? (
        <div className="rounded-2xl border border-dashed border-sand-200 bg-white p-8 text-center text-xs text-slate-500">
          Nenhum cartão cadastrado ainda. Adicione um cartão acima para controlar faturas e
          parcelamentos.
        </div>
      ) : (
        <div className="grid gap-4 md:grid-cols-2">
          {cartoes.map((c) => {
            const pctUsado = Math.min(100, Math.round((c.limiteUsado / c.limite) * 100));
            return (
              <article
                key={c.id}
                className="rounded-2xl border border-sand-200 bg-white p-5 shadow-xs"
              >
                <div className="flex items-start justify-between">
                  <div>
                    <h3 className="text-sm font-bold text-slate-900">
                      {c.nome} {c.ultimosDigitos ? `•••• ${c.ultimosDigitos}` : ''}
                    </h3>
                    <p className="text-xs text-slate-500">
                      Fecha dia {c.diaFechamento} · Vence dia {c.diaVencimento} · {c.donoNome}
                    </p>
                  </div>
                  {c.isOwner && (
                    <button
                      type="button"
                      onClick={() => void handleDeleteCard(c.id)}
                      className="text-slate-400 hover:text-rose-600"
                      title="Remover cartão"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  )}
                </div>

                <div className="mt-3">
                  <div className="flex justify-between text-xs">
                    <span className="text-slate-600">
                      Usado: <strong>{formatarBRL(c.limiteUsado)}</strong>
                    </span>
                    <span className="text-brand-700">
                      Disponível: <strong>{formatarBRL(c.limiteDisponivel)}</strong>
                    </span>
                  </div>
                  <div className="mt-1.5 h-2 w-full overflow-hidden rounded-full bg-sand-100">
                    <div
                      className="h-full rounded-full bg-slate-800"
                      style={{ width: `${pctUsado}%` }}
                    />
                  </div>
                </div>

                <div className="mt-4 rounded-xl bg-sand-50 p-3.5 text-xs">
                  <div className="flex items-center justify-between">
                    <span className="font-semibold text-slate-700">
                      Fatura ({competencia})
                    </span>
                    <span className="text-sm font-extrabold text-slate-900">
                      {formatarBRL(c.faturaMes?.valor ?? 0)}
                    </span>
                  </div>

                  {c.faturaMes && c.faturaMes.status === 'paga' ? (
                    <p className="mt-2 inline-flex items-center gap-1 text-[11px] font-semibold text-brand-700">
                      <CheckCircle2 className="h-3.5 w-3.5" /> Fatura paga
                    </p>
                  ) : c.faturaMes && c.faturaMes.valor > 0 ? (
                    <div className="mt-2.5 flex flex-wrap items-center gap-2">
                      <select
                        value={payAccountId}
                        onChange={(e) => setPayAccountId(e.target.value)}
                        className="flex-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
                      >
                        {usableAccounts.map((a) => (
                          <option key={a.id} value={a.id}>
                            Pagar com: {a.nome}
                          </option>
                        ))}
                      </select>
                      <button
                        type="button"
                        disabled={payingInvoiceId === c.faturaMes.id}
                        onClick={() => void handlePayInvoice(c.faturaMes!.id)}
                        className="inline-flex items-center gap-1 rounded-lg bg-brand-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
                      >
                        {payingInvoiceId === c.faturaMes.id && (
                          <Loader2 className="h-3 w-3 animate-spin" />
                        )}
                        Pagar fatura
                      </button>
                    </div>
                  ) : (
                    <p className="mt-1 text-[11px] text-slate-500">
                      Sem compras nesta competência.
                    </p>
                  )}

                  {(c.faturaMes?.itens?.length ?? 0) > 0 && (
                    <ul className="mt-3 space-y-1 border-t border-sand-200 pt-2.5 text-[11px] text-slate-600">
                      {c.faturaMes!.itens!.map((it) => (
                        <li key={it.id} className="flex items-center justify-between gap-2">
                          <span className="truncate">{it.descricao}</span>
                          <span className="shrink-0 font-semibold text-slate-800">
                            {formatarBRL(it.valor)}
                          </span>
                        </li>
                      ))}
                    </ul>
                  )}
                </div>

                <div className="mt-4">
                  {buyCardId === c.id ? (
                    <form
                      onSubmit={(e) => void handleCardPurchase(e, c.id)}
                      className="space-y-2 rounded-xl border border-brand-200 bg-brand-50/40 p-3"
                    >
                      <input
                        type="text"
                        required
                        value={buyDesc}
                        onChange={(e) => setBuyDesc(e.target.value)}
                        placeholder="Descrição da compra"
                        className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                      />
                      <div className="grid grid-cols-3 gap-2">
                        <input
                          type="text"
                          inputMode="decimal"
                          required
                          value={buyValorStr}
                          onChange={(e) => setBuyValorStr(e.target.value)}
                          placeholder="Valor total R$"
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                        />
                        <input
                          type="number"
                          min={1}
                          max={48}
                          value={buyParcelas}
                          onChange={(e) => setBuyParcelas(e.target.value)}
                          placeholder="Parcelas"
                          className="rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 text-xs"
                        />
                        <select
                          value={buyCatId}
                          onChange={(e) => setBuyCatId(e.target.value)}
                          className="rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-xs"
                        >
                          <option value="">Categoria</option>
                          {expenseCats.map((cat) => (
                            <option key={cat.id} value={cat.id}>
                              {cat.nome}
                            </option>
                          ))}
                        </select>
                      </div>
                      {buyError && (
                        <p className="rounded-lg bg-rose-50 px-2.5 py-1.5 text-[11px] font-medium text-rose-700">
                          {buyError}
                        </p>
                      )}
                      <div className="flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => {
                            setBuyCardId(null);
                            setBuyError(null);
                          }}
                          className="text-xs text-slate-500 hover:underline"
                        >
                          Cancelar
                        </button>
                        <button
                          type="submit"
                          disabled={buying}
                          className="rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                        >
                          {buying ? 'Lançando...' : 'Confirmar compra'}
                        </button>
                      </div>
                    </form>
                  ) : (
                    <button
                      type="button"
                      onClick={() => setBuyCardId(c.id)}
                      className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-sand-50"
                    >
                      <ShoppingBag className="h-3.5 w-3.5" />
                      Lançar compra / parcelar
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
