'use client';

import { useState, type ChangeEvent, type FormEvent } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Flame,
  ListChecks,
  Loader2,
  Pencil,
  Plus,
  Snowflake,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  compararEstrategiasDividas,
  formatarBRL,
  reaisParaCentavos,
} from '@duozelo/shared';
import {
  apiFetch,
  ApiClientError,
  type AccountItem,
  type DebtItem,
  type DebtsResponse,
} from '@/lib/api';

interface DebtsAndImportTabProps {
  coupleId: string;
  debtsData: DebtsResponse | null;
  accounts: AccountItem[];
  onRefresh: () => Promise<void>;
}

interface ParsedCsvRow {
  data: string;
  descricao: string;
  valor: number;
  tipo: 'receita' | 'despesa';
}

function parseSimpleCsv(text: string): ParsedCsvRow[] {
  const lines = text
    .split(/\r?\n/)
    .map((l) => l.trim())
    .filter(Boolean);
  if (lines.length < 2) return [];

  const sep = lines[0].includes(';') ? ';' : ',';
  const rows: ParsedCsvRow[] = [];

  for (let i = 1; i < lines.length; i += 1) {
    const cols = lines[i].split(sep).map((c) => c.replace(/^"|"$/g, '').trim());
    if (cols.length < 3) continue;

    // Tenta detectar data (YYYY-MM-DD ou DD/MM/YYYY)
    let rawDate = cols[0];
    if (/^\d{2}\/\d{2}\/\d{4}$/.test(rawDate)) {
      const [d, m, y] = rawDate.split('/');
      rawDate = `${y}-${m}-${d}`;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(rawDate)) continue;

    const descricao = cols[1] || 'Lançamento CSV';
    const rawNum = cols[cols.length - 1]
      .replace(/[R$\s]/g, '')
      .replace(/\.(?=\d{3})/g, '')
      .replace(',', '.');
    const num = Number(rawNum);
    if (!Number.isFinite(num) || num === 0) continue;

    rows.push({
      data: rawDate,
      descricao: descricao.slice(0, 140),
      valor: reaisParaCentavos(Math.abs(num)),
      tipo: num > 0 ? 'receita' : 'despesa',
    });
  }

  return rows;
}

export function DebtsAndImportTab({
  coupleId,
  debtsData,
  accounts,
  onRefresh,
}: DebtsAndImportTabProps) {
  const usableAccounts = accounts.filter((a) => a.podeVerExtrato);

  const [editingDebtId, setEditingDebtId] = useState<string | null>(null);
  const [credor, setCredor] = useState('');
  const [saldoStr, setSaldoStr] = useState('');
  const [jurosStr, setJurosStr] = useState('');
  const [parcelaStr, setParcelaStr] = useState('');
  const [savingDebt, setSavingDebt] = useState(false);
  const [extraReais, setExtraReais] = useState(200);

  const [csvAccountId, setCsvAccountId] = useState(usableAccounts[0]?.id ?? '');
  const [csvRows, setCsvRows] = useState<ParsedCsvRow[]>([]);
  const [importing, setImporting] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  function startEditDebt(d: DebtItem) {
    setEditingDebtId(d.id);
    setCredor(d.credor);
    setSaldoStr((d.saldo / 100).toFixed(2).replace('.', ','));
    setJurosStr(String(d.jurosAm).replace('.', ','));
    setParcelaStr((d.parcelaMinima / 100).toFixed(2).replace('.', ','));
    setMsg(null);
  }

  function cancelEditDebt() {
    setEditingDebtId(null);
    setCredor('');
    setSaldoStr('');
    setJurosStr('');
    setParcelaStr('');
  }

  const dividas = debtsData?.dividas ?? [];
  const dividasEngineInput = dividas.map((d) => ({
    id: d.id,
    credor: d.credor,
    saldo: d.saldo,
    jurosAm: d.jurosAm,
    parcelaMinima: d.parcelaMinima,
  }));
  const simulacaoLocal = compararEstrategiasDividas(dividasEngineInput, extraReais * 100);
  const simulacaoSemExtra = compararEstrategiasDividas(dividasEngineInput, 0);

  const economiaJurosDoExtra = Math.max(
    0,
    simulacaoSemExtra.avalanche.totalJurosPagos - simulacaoLocal.avalanche.totalJurosPagos,
  );
  const mesesGanhosDoExtra = Math.max(
    0,
    simulacaoSemExtra.avalanche.mesesParaQuitar - simulacaoLocal.avalanche.mesesParaQuitar,
  );

  const totalMinimos = dividas.reduce((s, d) => s + d.parcelaMinima, 0);
  const prioritariaAvalanche = [...dividas].sort(
    (a, b) => b.jurosAm - a.jurosAm || a.saldo - b.saldo,
  )[0];
  const dividaMaiorJuro = [...dividas].sort((a, b) => b.jurosAm - a.jurosAm)[0];

  async function handleSaveDebt(e: FormEvent) {
    e.preventDefault();
    const saldo = Number(saldoStr.replace(/\./g, '').replace(',', '.'));
    const juros = Number((jurosStr || '0').replace(',', '.'));
    const parcela = Number(parcelaStr.replace(/\./g, '').replace(',', '.'));
    if (!Number.isFinite(saldo) || saldo <= 0 || !Number.isFinite(parcela) || parcela <= 0) {
      return;
    }

    setSavingDebt(true);
    setMsg(null);
    try {
      const payload = {
        credor,
        saldo: reaisParaCentavos(saldo),
        jurosAm: Math.max(0, juros),
        parcelaMinima: reaisParaCentavos(parcela),
      };

      if (editingDebtId) {
        await apiFetch(`/api/v1/couples/${coupleId}/debts/${editingDebtId}`, {
          method: 'PATCH',
          body: JSON.stringify(payload),
        });
        cancelEditDebt();
        await onRefresh();
        setMsg('Dívida atualizada e simulação recalculada.');
      } else {
        await apiFetch(`/api/v1/couples/${coupleId}/debts`, {
          method: 'POST',
          body: JSON.stringify(payload),
        });
        cancelEditDebt();
        await onRefresh();
        setMsg('Dívida adicionada ao plano de quitação.');
      }
    } catch (err) {
      setMsg(err instanceof ApiClientError ? err.message : 'Erro ao salvar dívida.');
    } finally {
      setSavingDebt(false);
    }
  }

  async function handleDeleteDebt(id: string) {
    await apiFetch(`/api/v1/couples/${coupleId}/debts/${id}`, { method: 'DELETE' });
    await onRefresh();
  }

  async function handleCsvFile(e: ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    const text = await file.text();
    const parsed = parseSimpleCsv(text);
    setCsvRows(parsed);
    setMsg(
      parsed.length > 0
        ? `${parsed.length} linha(s) pronta(s) para importar (duplicatas serão ignoradas automaticamente).`
        : 'Não foi possível ler lançamentos. Use colunas: Data (YYYY-MM-DD ou DD/MM/AAAA), Descrição, Valor.',
    );
  }

  async function handleImportCsv() {
    if (!csvAccountId || csvRows.length === 0) return;
    setImporting(true);
    setMsg(null);
    try {
      const res = await apiFetch<{ importados: number; duplicadosIgnorados: number }>(
        `/api/v1/couples/${coupleId}/transactions/import`,
        {
          method: 'POST',
          body: JSON.stringify({
            contaId: csvAccountId,
            escopoPadrao: 'comum',
            itens: csvRows,
          }),
        },
      );
      setCsvRows([]);
      await onRefresh();
      setMsg(
        `Importação concluída: ${res.importados} novo(s) lançamento(s) e ${res.duplicadosIgnorados} duplicata(s) ignorada(s).`,
      );
    } catch (err) {
      setMsg(err instanceof ApiClientError ? err.message : 'Erro ao importar CSV.');
    } finally {
      setImporting(false);
    }
  }

  return (
    <div className="space-y-6">
      {msg && (
        <div className="rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-xs font-medium text-brand-900">
          {msg}
        </div>
      )}

      <section className="rounded-2xl border border-sand-200 bg-white p-5 shadow-xs">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-bold text-slate-900">
              Plano de Saída das Dívidas (Bola de Neve × Avalanche)
            </h2>
            <p className="text-xs text-slate-500">
              Total atual: <strong>{formatarBRL(debtsData?.totalDividas ?? 0)}</strong>
            </p>
          </div>
          {debtsData?.alertaRotativo && (
            <span className="inline-flex items-center gap-1 rounded-full bg-rose-50 px-3 py-1 text-[11px] font-bold text-rose-700">
              <AlertTriangle className="h-3.5 w-3.5" />
              Juros altos detectados — nunca pague o mínimo do cartão!
            </span>
          )}
        </div>

        <form onSubmit={handleSaveDebt} className="mt-4 grid gap-2 sm:grid-cols-5">
          <input
            type="text"
            required
            value={credor}
            onChange={(e) => setCredor(e.target.value)}
            placeholder="Credor (ex.: Cartão X)"
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-brand-600"
          />
          <input
            type="text"
            inputMode="decimal"
            required
            value={saldoStr}
            onChange={(e) => setSaldoStr(e.target.value)}
            placeholder="Saldo total R$"
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-brand-600"
          />
          <input
            type="text"
            inputMode="decimal"
            value={jurosStr}
            onChange={(e) => setJurosStr(e.target.value)}
            placeholder="Juros % a.m."
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-brand-600"
          />
          <input
            type="text"
            inputMode="decimal"
            required
            value={parcelaStr}
            onChange={(e) => setParcelaStr(e.target.value)}
            placeholder="Parcela mín. R$"
            className="rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-brand-600"
          />
          <div className="flex gap-1.5">
            {editingDebtId && (
              <button
                type="button"
                onClick={cancelEditDebt}
                className="inline-flex items-center justify-center rounded-xl border border-slate-200 px-2.5 py-2 text-xs text-slate-600 hover:bg-slate-50"
                title="Cancelar edição"
              >
                <X className="h-3.5 w-3.5" />
              </button>
            )}
            <button
              type="submit"
              disabled={savingDebt}
              className="inline-flex flex-1 items-center justify-center gap-1 rounded-xl bg-brand-700 px-3 py-2 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
            >
              <Plus className="h-3.5 w-3.5" />
              {editingDebtId ? 'Atualizar' : 'Adicionar'}
            </button>
          </div>
        </form>

        {dividas.length > 0 && (
          <div className="mt-5 space-y-4">
            <ul className="divide-y divide-sand-100">
              {dividas.map((d) => (
                <li key={d.id} className="flex items-center justify-between py-2.5 text-xs">
                  <div>
                    <p className="font-bold text-slate-900">{d.credor}</p>
                    <p className="text-slate-500">
                      Juros: {d.jurosAm}% a.m. · Mínimo: {formatarBRL(d.parcelaMinima)}/mês
                    </p>
                  </div>
                  <div className="flex items-center gap-2.5">
                    <span className="font-extrabold text-rose-600">
                      {formatarBRL(d.saldo)}
                    </span>
                    <button
                      type="button"
                      onClick={() => startEditDebt(d)}
                      className="text-slate-400 hover:text-brand-700"
                      title="Editar dívida"
                    >
                      <Pencil className="h-4 w-4" />
                    </button>
                    <button
                      type="button"
                      onClick={() => void handleDeleteDebt(d.id)}
                      className="text-slate-400 hover:text-rose-600"
                      title="Excluir dívida"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                </li>
              ))}
            </ul>

            <div className="rounded-xl bg-sand-50 p-4">
              <div className="flex items-center justify-between text-xs">
                <span className="font-semibold text-slate-800">
                  Valor extra mensal para acelerar quitação:
                </span>
                <strong className="text-brand-800">{formatarBRL(extraReais * 100)}/mês</strong>
              </div>
              <input
                type="range"
                min={0}
                max={2000}
                step={50}
                value={extraReais}
                onChange={(e) => setExtraReais(Number(e.target.value))}
                className="mt-2 w-full accent-brand-700"
              />

              {extraReais > 0 && (economiaJurosDoExtra > 0 || mesesGanhosDoExtra > 0) && (
                <div className="mt-3 rounded-xl border border-brand-200 bg-brand-50 px-3.5 py-2.5 text-xs text-brand-900">
                  Pagando <strong>+{formatarBRL(extraReais * 100)}/mês</strong> extras, vocês
                  economizam <strong>{formatarBRL(economiaJurosDoExtra)} em juros</strong>
                  {mesesGanhosDoExtra > 0 && (
                    <>
                      {' '}
                      e quitam{' '}
                      <strong>
                        {mesesGanhosDoExtra}{' '}
                        {mesesGanhosDoExtra === 1 ? 'mês antes' : 'meses antes'}
                      </strong>
                    </>
                  )}{' '}
                  em comparação a pagar apenas o mínimo (
                  {formatarBRL(simulacaoSemExtra.avalanche.totalJurosPagos)} de juros em{' '}
                  {simulacaoSemExtra.avalanche.mesesParaQuitar}{' '}
                  {simulacaoSemExtra.avalanche.mesesParaQuitar === 1 ? 'mês' : 'meses'}).
                </div>
              )}

              <div className="mt-4 grid gap-3 sm:grid-cols-2">
                <div className="rounded-xl border border-sand-200 bg-white p-3.5 text-xs">
                  <p className="flex items-center gap-1.5 font-bold text-slate-900">
                    <Snowflake className="h-4 w-4 text-sky-600" /> Bola de Neve (menor saldo)
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Quita a menor dívida primeiro para dar alívio e motivação rápida.
                  </p>
                  <p className="mt-1.5 text-slate-700">
                    Prazo: <strong>{simulacaoLocal.bolaDeNeve.mesesParaQuitar} meses</strong> ·
                    Juros: <strong>{formatarBRL(simulacaoLocal.bolaDeNeve.totalJurosPagos)}</strong>
                  </p>
                  <p className="mt-1 text-[11px] text-slate-500">
                    Ordem: {simulacaoLocal.bolaDeNeve.ordemPrioridade.join(' → ')}
                  </p>
                </div>

                <div className="rounded-xl border border-brand-200 bg-brand-50/50 p-3.5 text-xs">
                  <p className="flex items-center gap-1.5 font-bold text-brand-900">
                    <Flame className="h-4 w-4 text-orange-600" /> Avalanche (maior juros)
                  </p>
                  <p className="mt-1 text-[11px] text-slate-600">
                    Ataca a taxa mais cara primeiro para pagar menos juros no total.
                  </p>
                  <p className="mt-1.5 text-slate-700">
                    Prazo: <strong>{simulacaoLocal.avalanche.mesesParaQuitar} meses</strong> ·
                    Juros: <strong>{formatarBRL(simulacaoLocal.avalanche.totalJurosPagos)}</strong>
                  </p>
                  <p className="mt-1 text-[11px] font-semibold text-brand-800">
                    {dividas.length === 1
                      ? 'Com 1 dívida, as estratégias são iguais — o ganho vem do valor extra ou renegociação.'
                      : `Economia de juros: ${formatarBRL(simulacaoLocal.jurosEconomizadosAvalanche)}`}
                  </p>
                </div>
              </div>

              {prioritariaAvalanche && (
                <div className="mt-4 rounded-xl border border-brand-200 bg-white p-4 text-xs">
                  <div className="flex items-center gap-2 font-bold text-brand-900">
                    <ListChecks className="h-4 w-4 text-brand-700" />
                    O que fazer este mês (Plano de Ação Passo a Passo)
                  </div>
                  <ol className="mt-2.5 space-y-2 text-slate-700">
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-700" />
                      <span>
                        <strong>Passo 1 — Evite multas:</strong> mantenha em dia o mínimo de
                        todas as dívidas (total de{' '}
                        <strong>{formatarBRL(totalMinimos)}/mês</strong>).
                      </span>
                    </li>
                    <li className="flex items-start gap-2">
                      <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-700" />
                      <span>
                        <strong>
                          Passo 2 — Ataque “{prioritariaAvalanche.credor}” primeiro:
                        </strong>{' '}
                        junte a parcela mínima ({formatarBRL(prioritariaAvalanche.parcelaMinima)})
                        + o extra de {formatarBRL(extraReais * 100)} e pague{' '}
                        <strong>
                          {formatarBRL(
                            prioritariaAvalanche.parcelaMinima + extraReais * 100,
                          )}
                        </strong>{' '}
                        nesta dívida este mês.
                      </span>
                    </li>
                    {dividaMaiorJuro && dividaMaiorJuro.jurosAm >= 8 && (
                      <li className="flex items-start gap-2">
                        <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" />
                        <span>
                          <strong>Passo 3 — Renegocie os juros altos:</strong>{' '}
                          {dividaMaiorJuro.credor} está cobrando{' '}
                          <strong>{dividaMaiorJuro.jurosAm}% a.m.</strong> Abra o app do credor
                          e tente trocar por um parcelamento fixo com taxa menor ou desconto à
                          vista, e pause novas compras nesse cartão até zerar.
                        </span>
                      </li>
                    )}
                    {dividas.length > 1 && (
                      <li className="flex items-start gap-2">
                        <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-700" />
                        <span>
                          <strong>Passo final — Efeito cascata:</strong> assim que quitar “
                          {prioritariaAvalanche.credor}”, pegue os{' '}
                          <strong>
                            {formatarBRL(
                              prioritariaAvalanche.parcelaMinima + extraReais * 100,
                            )}
                            /mês
                          </strong>{' '}
                          que vão sobrar e jogue inteiro na próxima dívida da fila!
                        </span>
                      </li>
                    )}
                  </ol>
                </div>
              )}
            </div>
          </div>
        )}
      </section>

      <section className="rounded-2xl border border-sand-200 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-2">
          <Upload className="h-4 w-4 text-brand-700" />
          <h2 className="text-sm font-bold text-slate-900">
            Importação de Extrato CSV (com detecção de duplicatas)
          </h2>
        </div>
        <p className="mt-1 text-xs text-slate-500">
          Formato esperado: cabeçalho + colunas <code>Data;Descrição;Valor</code> (valores
          negativos entram como despesa e positivos como receita).
        </p>

        {usableAccounts.length > 0 ? (
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <select
              value={csvAccountId}
              onChange={(e) => setCsvAccountId(e.target.value)}
              className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs"
            >
              {usableAccounts.map((a) => (
                <option key={a.id} value={a.id}>
                  Conta: {a.nome}
                </option>
              ))}
            </select>

            <input
              type="file"
              accept=".csv,text/csv"
              onChange={(e) => void handleCsvFile(e)}
              className="text-xs text-slate-600"
            />

            {csvRows.length > 0 && (
              <button
                type="button"
                disabled={importing}
                onClick={() => void handleImportCsv()}
                className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
              >
                {importing && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
                Importar {csvRows.length} lançamento(s)
              </button>
            )}
          </div>
        ) : (
          <p className="mt-3 text-xs text-slate-500">
            Crie uma conta primeiro para importar extratos CSV.
          </p>
        )}
      </section>
    </div>
  );
}
