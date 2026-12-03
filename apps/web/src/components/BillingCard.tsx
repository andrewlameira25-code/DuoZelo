'use client';

import { useState } from 'react';
import { Crown, ExternalLink, Loader2, ShieldCheck } from 'lucide-react';
import { formatarBRL } from '@duozelo/shared';
import { apiFetch, ApiClientError, type BillingStatusResponse } from '@/lib/api';

interface BillingCardProps {
  coupleId: string;
  billing: BillingStatusResponse | null;
}

export function BillingCard({ coupleId, billing }: BillingCardProps) {
  const [loadingPlan, setLoadingPlan] = useState<'mensal' | 'anual' | null>(null);
  const [erro, setErro] = useState<string | null>(null);

  async function handleCheckout(planoTipo: 'mensal' | 'anual') {
    setLoadingPlan(planoTipo);
    setErro(null);
    try {
      const res = await apiFetch<{ checkoutUrl: string }>(
        `/api/v1/couples/${coupleId}/billing/checkout`,
        {
          method: 'POST',
          body: JSON.stringify({ planoTipo }),
        },
      );
      window.location.href = res.checkoutUrl;
    } catch (err) {
      setErro(
        err instanceof ApiClientError
          ? err.message
          : 'Não foi possível iniciar o checkout InfinitePay.',
      );
    } finally {
      setLoadingPlan(null);
    }
  }

  return (
    <section className="rounded-2xl border border-brand-200 bg-white p-5 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <Crown className="h-4 w-4 text-amber-500" />
          <h2 className="text-sm font-bold text-slate-900">
            Plano DuoZelo — Assinatura Única para o Casal (InfinitePay)
          </h2>
        </div>
        <span
          className={`rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
            billing?.plano === 'premium'
              ? 'bg-brand-100 text-brand-800'
              : 'bg-sand-100 text-slate-700'
          }`}
        >
          {billing?.plano === 'premium' ? 'Casal Premium Ativo' : 'Plano Free'}
        </span>
      </div>

      <p className="mt-1.5 text-xs text-slate-600">
        Uma única cobrança libera acesso completo para os dois titulares (PIX taxa zero ou
        Cartão em até 12x pela InfinitePay).
      </p>

      {billing?.planoExpiraEm && billing.plano === 'premium' && (
        <p className="mt-2 inline-flex items-center gap-1 text-xs font-semibold text-brand-800">
          <ShieldCheck className="h-3.5 w-3.5" />
          Ativo até {new Date(billing.planoExpiraEm).toLocaleDateString('pt-BR')}
        </p>
      )}

      {!billing?.gatewayConfigurado && (
        <p className="mt-3 rounded-xl bg-amber-50 px-3 py-2 text-[11px] text-amber-800">
          Integração InfinitePay pronta no código. Para ativar links reais, adicione{' '}
          <code className="font-mono font-bold">INFINITEPAY_API_KEY</code> nas variáveis de
          ambiente do Render.
        </p>
      )}

      <div className="mt-4 grid gap-3 sm:grid-cols-2">
        <div className="rounded-xl border border-sand-200 bg-sand-50 p-4">
          <p className="text-xs font-bold text-slate-900">Passe Mensal (30 dias)</p>
          <p className="mt-1 text-xl font-extrabold text-slate-900">
            {formatarBRL(billing?.ofertas.mensal.valorCentavos ?? 1990)}
          </p>
          <button
            type="button"
            disabled={loadingPlan !== null}
            onClick={() => void handleCheckout('mensal')}
            className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
          >
            {loadingPlan === 'mensal' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <ExternalLink className="h-3.5 w-3.5" />
            )}
            Pagar via InfinitePay
          </button>
        </div>

        <div className="rounded-xl border border-brand-200 bg-brand-50/50 p-4">
          <p className="text-xs font-bold text-brand-900">Passe Anual (365 dias · 25% OFF)</p>
          <p className="mt-1 text-xl font-extrabold text-brand-800">
            {formatarBRL(billing?.ofertas.anual.valorCentavos ?? 17900)}
          </p>
          <button
            type="button"
            disabled={loadingPlan !== null}
            onClick={() => void handleCheckout('anual')}
            className="mt-3 inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-brand-700 px-3 py-2 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
          >
            {loadingPlan === 'anual' ? (
              <Loader2 className="h-3.5 w-3.5 animate-spin" />
            ) : (
              <ExternalLink className="h-3.5 w-3.5" />
            )}
            Assinar Anual (PIX ou 12x)
          </button>
        </div>
      </div>

      {erro && (
        <p className="mt-3 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
          {erro}
        </p>
      )}
    </section>
  );
}
