'use client';

import { useState } from 'react';
import {
  Activity,
  AlertTriangle,
  Download,
  Printer,
  TrendingUp,
} from 'lucide-react';
import { formatarBRL } from '@duozelo/shared';
import {
  API_URL,
  getAccessToken,
  type CashflowProjectionResponse,
  type CoupleXRayResponse,
} from '@/lib/api';

interface ReportsTabProps {
  coupleId: string;
  competencia: string;
  modoSolo?: boolean;
  cashflow: CashflowProjectionResponse | null;
  xray: CoupleXRayResponse | null;
}

export function ReportsTab({
  coupleId,
  competencia,
  modoSolo = false,
  cashflow,
  xray,
}: ReportsTabProps) {
  const [downloading, setDownloading] = useState(false);

  async function handleExportCsv() {
    setDownloading(true);
    try {
      const token = getAccessToken();
      const res = await fetch(
        `${API_URL}/api/v1/couples/${coupleId}/reports/export.csv?competencia=${competencia}`,
        {
          credentials: 'include',
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
        },
      );
      if (!res.ok) return;
      const blob = await res.blob();
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `duozelo-extrato-${competencia}.csv`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
    } finally {
      setDownloading(false);
    }
  }

  const nota = xray?.notaSaude ?? 50;
  const statusColor =
    xray?.statusSaude === 'excelente'
      ? 'text-brand-700 bg-brand-50 border-brand-200'
      : xray?.statusSaude === 'equilibrada'
        ? 'text-amber-700 bg-amber-50 border-amber-200'
        : 'text-rose-700 bg-rose-50 border-rose-200';

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-bold text-slate-900">
            Relatórios & Projeções ({competencia})
          </h2>
          <p className="text-xs text-slate-500">
            {modoSolo
              ? 'Seu Raio-X financeiro, semáforo de saúde e fluxo de caixa projetado.'
              : 'Raio-X do casal, semáforo de saúde financeira e fluxo de caixa projetado.'}
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={downloading}
            onClick={() => void handleExportCsv()}
            className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-3.5 py-2 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
          >
            <Download className="h-3.5 w-3.5" />
            {downloading ? 'Gerando CSV...' : 'Exportar CSV'}
          </button>
          <button
            type="button"
            onClick={() => window.print()}
            className="inline-flex items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
          >
            <Printer className="h-3.5 w-3.5" />
            Imprimir / PDF
          </button>
        </div>
      </div>

      <div className="grid gap-6 md:grid-cols-2">
        <section className="rounded-2xl border border-sand-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <Activity className="h-4 w-4 text-brand-700" />
              <h3 className="text-sm font-bold text-slate-900">
                {modoSolo ? 'Meu Raio-X Financeiro' : 'Raio-X do Casal'}
              </h3>
            </div>
            <span className={`rounded-full border px-3 py-0.5 text-xs font-bold ${statusColor}`}>
              Saúde: {nota}/100
            </span>
          </div>

          <div className="mt-4 grid grid-cols-2 gap-3">
            <div className="rounded-xl bg-sand-50 p-3">
              <p className="text-[11px] text-slate-500">Taxa de Poupança</p>
              <p className="mt-1 text-lg font-extrabold text-slate-900">
                {xray?.taxaPoupanca ?? 0}%
              </p>
            </div>
            <div className="rounded-xl bg-sand-50 p-3">
              <p className="text-[11px] text-slate-500">Carga de Gastos Fixos</p>
              <p className="mt-1 text-lg font-extrabold text-slate-900">
                {xray?.cargaFixos ?? 0}%
              </p>
            </div>
            <div className="rounded-xl bg-sand-50 p-3">
              <p className="text-[11px] text-slate-500">Total em Metas</p>
              <p className="mt-1 text-base font-extrabold text-brand-700">
                {formatarBRL(xray?.totalAcumuladoMetas ?? 0)}
              </p>
            </div>
            <div className="rounded-xl bg-sand-50 p-3">
              <p className="text-[11px] text-slate-500">Fixas Cadastradas/Mês</p>
              <p className="mt-1 text-base font-extrabold text-slate-900">
                {formatarBRL(xray?.despesasFixasMes ?? 0)}
              </p>
            </div>
          </div>
        </section>

        <section className="rounded-2xl border border-sand-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2">
            <TrendingUp className="h-4 w-4 text-brand-700" />
            <h3 className="text-sm font-bold text-slate-900">
              Fluxo de Caixa Projetado (30 / 60 / 90 dias)
            </h3>
          </div>
          <p className="mt-1 text-xs text-slate-500">
            Baseado no saldo atual ({formatarBRL(cashflow?.saldoAtual ?? 0)}) + variação
            mensal das contas fixas ({formatarBRL(cashflow?.variacaoMensalFixa ?? 0)}/mês).
          </p>

          {cashflow?.riscoSaldoNegativo && (
            <div className="mt-3 flex items-center gap-2 rounded-xl bg-rose-50 px-3 py-2 text-xs font-medium text-rose-700">
              <AlertTriangle className="h-4 w-4 shrink-0" />
              Atenção: projeção indica risco de saldo negativo nos próximos 90 dias.
            </div>
          )}

          <div className="mt-4 grid grid-cols-3 gap-2.5">
            {(cashflow?.horizontes ?? []).map((h) => (
              <div
                key={h.dias}
                className={`rounded-xl border p-3 text-center ${
                  h.riscoNegativo
                    ? 'border-rose-200 bg-rose-50/70'
                    : 'border-sand-200 bg-sand-50'
                }`}
              >
                <p className="text-[11px] font-semibold text-slate-500">Em {h.dias} dias</p>
                <p
                  className={`mt-1 text-sm font-extrabold ${
                    h.riscoNegativo ? 'text-rose-700' : 'text-brand-800'
                  }`}
                >
                  {formatarBRL(h.saldoProjetado)}
                </p>
              </div>
            ))}
          </div>
        </section>
      </div>
    </div>
  );
}
