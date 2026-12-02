import { listAccounts } from '../accounts/accounts.service.js';
import { listRecurrings } from '../recurrings/recurrings.service.js';
import { listTransactions, currentCompetencia } from '../transactions/transactions.service.js';
import { listGoals } from '../goals/goals.service.js';
import { listBudgets } from '../budgets/budgets.service.js';

/**
 * Fluxo de caixa projetado para 30, 60 e 90 dias (RF54).
 */
export async function getCashflowProjection(coupleId: string, userId: string) {
  const [accountsRes, recurrings] = await Promise.all([
    listAccounts(coupleId, userId),
    listRecurrings(coupleId),
  ]);

  const receitasFixasMes = recurrings
    .filter((r) => r.tipo === 'receita')
    .reduce((s, r) => s + r.valor, 0);
  const despesasFixasMes = recurrings
    .filter((r) => r.tipo === 'despesa')
    .reduce((s, r) => s + r.valor, 0);

  const saldoAtual = accountsRes.saldoConsolidado;
  const variacaoMensalFixa = receitasFixasMes - despesasFixasMes;

  const horizontes = [30, 60, 90].map((dias) => {
    const meses = dias / 30;
    const saldoProjetado = saldoAtual + variacaoMensalFixa * meses;
    return {
      dias,
      saldoProjetado,
      riscoNegativo: saldoProjetado < 0,
    };
  });

  return {
    saldoAtual,
    receitasFixasMes,
    despesasFixasMes,
    variacaoMensalFixa,
    riscoSaldoNegativo: horizontes.some((h) => h.riscoNegativo),
    horizontes,
  };
}

/**
 * Relatório Raio-X do Casal + Semáforo da Saúde Financeira 0–100 (RF56).
 */
export async function getCoupleXRay(
  coupleId: string,
  userId: string,
  competenciaParam?: string,
) {
  const competencia =
    competenciaParam && /^\d{4}-\d{2}$/.test(competenciaParam)
      ? competenciaParam
      : currentCompetencia();

  const [txs, recurrings, goals, budgets] = await Promise.all([
    listTransactions(coupleId, userId, { competencia }),
    listRecurrings(coupleId),
    listGoals(coupleId),
    listBudgets(coupleId, userId, competencia),
  ]);

  const receitas = txs.resumo.receitas;
  const despesas = txs.resumo.despesas;
  const balanco = txs.resumo.balanco;
  const despesasFixasMes = recurrings
    .filter((r) => r.tipo === 'despesa')
    .reduce((s, r) => s + r.valor, 0);

  const taxaPoupanca =
    receitas > 0 ? Math.round(((receitas - despesas) / receitas) * 1000) / 10 : 0;
  const cargaFixos =
    receitas > 0 ? Math.round((despesasFixasMes / receitas) * 1000) / 10 : 0;

  // Cálculo transparente da nota 0–100 de Saúde Financeira do Casal
  let nota = 50;
  if (balanco > 0) nota += 15;
  if (taxaPoupanca >= 20) nota += 15;
  else if (taxaPoupanca >= 10) nota += 8;
  if (cargaFixos > 0 && cargaFixos <= 55) nota += 10;
  if (goals.some((g) => g.totalAcumulado > 0)) nota += 10;
  if (budgets.orcamentos.some((b) => b.percentual >= 100)) nota -= 10;
  if (balanco < 0) nota -= 15;

  nota = Math.max(0, Math.min(100, nota));

  const statusSaude: 'excelente' | 'equilibrada' | 'atencao' =
    nota >= 75 ? 'excelente' : nota >= 50 ? 'equilibrada' : 'atencao';

  return {
    competencia,
    notaSaude: nota,
    statusSaude,
    receitas,
    despesas,
    balanco,
    taxaPoupanca,
    cargaFixos,
    despesasFixasMes,
    metasAtivas: goals.filter((g) => g.status === 'ativa').length,
    totalAcumuladoMetas: goals.reduce((s, g) => s + g.totalAcumulado, 0),
  };
}

function escapeCsvCell(value: string): string {
  const safe = value.replace(/"/g, '""');
  return `"${safe}"`;
}

export async function exportTransactionsCsv(
  coupleId: string,
  userId: string,
  competenciaParam?: string,
): Promise<{ filename: string; content: string }> {
  const competencia =
    competenciaParam && /^\d{4}-\d{2}$/.test(competenciaParam)
      ? competenciaParam
      : currentCompetencia();

  const data = await listTransactions(coupleId, userId, { competencia });

  const header = ['Data', 'Tipo', 'Escopo', 'Categoria', 'Conta', 'Descrição', 'Valor (BRL)', 'Autor'];
  const rows = data.transacoes.map((tx) => [
    new Date(tx.data).toISOString().slice(0, 10),
    tx.tipo,
    tx.escopo,
    tx.categoria?.nome ?? 'Sem categoria',
    tx.conta?.nome ?? '',
    tx.descricao ?? '',
    (tx.valor / 100).toFixed(2).replace('.', ','),
    tx.autor?.nome ?? '',
  ]);

  const lines = [header, ...rows].map((row) => row.map(escapeCsvCell).join(';')).join('\r\n');
  // BOM UTF-8 para abrir com acentuação correta no Excel PT-BR
  return {
    filename: `duozelo-extrato-${competencia}.csv`,
    content: `\uFEFF${lines}`,
  };
}
