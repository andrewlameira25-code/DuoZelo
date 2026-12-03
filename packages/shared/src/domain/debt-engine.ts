export interface DebtItemInput {
  id: string;
  credor: string;
  saldo: number; // centavos > 0
  jurosAm: number; // % ao mês (ex: 4.5)
  parcelaMinima: number; // centavos > 0
}

export interface DebtStrategyResult {
  estrategia: 'bola-de-neve' | 'avalanche';
  mesesParaQuitar: number;
  totalJurosPagos: number; // centavos
  totalPago: number; // centavos
  ordemPrioridade: string[]; // nomes dos credores na ordem de ataque
  quitavel: boolean;
}

export interface DebtComparisonResult {
  extraMensal: number;
  bolaDeNeve: DebtStrategyResult;
  avalanche: DebtStrategyResult;
  jurosEconomizadosAvalanche: number; // centavos (>= 0)
  mesesEconomizadosAvalanche: number;
}

const MAX_MONTHS = 360;

function simulateStrategy(
  debts: DebtItemInput[],
  extraMensal: number,
  estrategia: 'bola-de-neve' | 'avalanche',
): DebtStrategyResult {
  if (debts.length === 0) {
    return {
      estrategia,
      mesesParaQuitar: 0,
      totalJurosPagos: 0,
      totalPago: 0,
      ordemPrioridade: [],
      quitavel: true,
    };
  }

  const ordered = [...debts].sort((a, b) =>
    estrategia === 'bola-de-neve'
      ? a.saldo - b.saldo || b.jurosAm - a.jurosAm
      : b.jurosAm - a.jurosAm || a.saldo - b.saldo,
  );

  const state = ordered.map((d) => ({
    ...d,
    saldoAtual: d.saldo,
  }));

  let meses = 0;
  let totalJurosPagos = 0;
  let totalPago = 0;

  while (state.some((d) => d.saldoAtual > 0) && meses < MAX_MONTHS) {
    meses += 1;

    // 1. Aplica juros mensais nas dívidas ativas
    for (const d of state) {
      if (d.saldoAtual <= 0) continue;
      const juros = Math.round(d.saldoAtual * (d.jurosAm / 100));
      d.saldoAtual += juros;
      totalJurosPagos += juros;
    }

    // 2. Orçamento disponível no mês = soma das parcelas mínimas originais + extra mensal
    let disponivelExtra = extraMensal;
    for (const d of state) {
      if (d.saldoAtual <= 0) {
        // Parcela mínima de dívida já quitada vira bola de neve para a próxima!
        disponivelExtra += d.parcelaMinima;
        continue;
      }
      const pagMin = Math.min(d.saldoAtual, d.parcelaMinima);
      d.saldoAtual -= pagMin;
      totalPago += pagMin;
      if (pagMin < d.parcelaMinima) {
        disponivelExtra += d.parcelaMinima - pagMin;
      }
    }

    // 3. Aplica o excedente na ordem de prioridade da estratégia
    for (const d of state) {
      if (disponivelExtra <= 0) break;
      if (d.saldoAtual <= 0) continue;
      const pagExtra = Math.min(d.saldoAtual, disponivelExtra);
      d.saldoAtual -= pagExtra;
      disponivelExtra -= pagExtra;
      totalPago += pagExtra;
    }
  }

  const quitavel = state.every((d) => d.saldoAtual <= 0);

  return {
    estrategia,
    mesesParaQuitar: meses,
    totalJurosPagos,
    totalPago,
    ordemPrioridade: ordered.map((d) => d.credor),
    quitavel,
  };
}

export function compararEstrategiasDividas(
  debts: DebtItemInput[],
  extraMensal = 0,
): DebtComparisonResult {
  const safeExtra = Math.max(0, Math.round(extraMensal));
  const bolaDeNeve = simulateStrategy(debts, safeExtra, 'bola-de-neve');
  const avalanche = simulateStrategy(debts, safeExtra, 'avalanche');

  return {
    extraMensal: safeExtra,
    bolaDeNeve,
    avalanche,
    jurosEconomizadosAvalanche: Math.max(
      0,
      bolaDeNeve.totalJurosPagos - avalanche.totalJurosPagos,
    ),
    mesesEconomizadosAvalanche: Math.max(
      0,
      bolaDeNeve.mesesParaQuitar - avalanche.mesesParaQuitar,
    ),
  };
}
