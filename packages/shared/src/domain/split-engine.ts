import type { ModeloDivisao } from '../constants/domain.js';

export interface SplitMember {
  userId: string;
  nome: string;
  rendaMensal: number; // em centavos
  cotaPercentual?: number; // 0..100
}

export interface SplitExpense {
  valor: number; // centavos > 0
  pagadorId: string;
  categoriaNome?: string;
}

export interface SplitTransfer {
  deUserId: string;
  deNome: string;
  paraUserId: string;
  paraNome: string;
  valor: number; // centavos > 0
}

export interface MemberSettlementSummary {
  userId: string;
  nome: string;
  totalPago: number;
  cotaDevida: number;
  saldoLiquido: number; // positivo = tem a receber; negativo = deve pagar
  percentualAplicado: number;
}

export interface MonthlySettlementResult {
  modeloDivisao: ModeloDivisao;
  totalDespesasComuns: number;
  membros: MemberSettlementSummary[];
  acertoSugerido: SplitTransfer | null;
}

/**
 * Calcula a divisão de despesas comuns entre os titulares do espaço.
 * Opera 100% em centavos inteiros (RN08), distribuindo sobras de arredondamento
 * de 1 centavo de forma determinística para que a soma das cotas == total exato.
 */
export function calcularAcertoMensal(params: {
  modeloDivisao: ModeloDivisao;
  membros: SplitMember[];
  despesasComuns: SplitExpense[];
  acertosJaPagos?: Array<{ deUserId: string; paraUserId: string; valor: number }>;
}): MonthlySettlementResult {
  const { modeloDivisao, membros, despesasComuns, acertosJaPagos = [] } = params;
  const totalDespesasComuns = despesasComuns.reduce((sum, d) => sum + d.valor, 0);

  if (membros.length === 0) {
    return {
      modeloDivisao,
      totalDespesasComuns,
      membros: [],
      acertoSugerido: null,
    };
  }

  // Modo solo (1 titular): não existe acerto entre pessoas
  if (membros.length === 1) {
    const unico = membros[0];
    return {
      modeloDivisao,
      totalDespesasComuns,
      membros: [
        {
          userId: unico.userId,
          nome: unico.nome,
          totalPago: totalDespesasComuns,
          cotaDevida: totalDespesasComuns,
          saldoLiquido: 0,
          percentualAplicado: 100,
        },
      ],
      acertoSugerido: null,
    };
  }

  const [mA, mB] = membros;

  // Define o percentual de cada titular conforme o modelo de divisão
  let ratioA = 0.5;
  if (modeloDivisao === 'proporcional') {
    const somaRendas = Math.max(0, mA.rendaMensal) + Math.max(0, mB.rendaMensal);
    ratioA = somaRendas > 0 ? Math.max(0, mA.rendaMensal) / somaRendas : 0.5;
  } else if (modeloDivisao === 'junto') {
    // Tudo junto: bolo comum unificado, sem dívida entre os dois
    const pagoA = despesasComuns
      .filter((d) => d.pagadorId === mA.userId)
      .reduce((s, d) => s + d.valor, 0);
    const pagoB = totalDespesasComuns - pagoA;
    return {
      modeloDivisao,
      totalDespesasComuns,
      membros: [
        {
          userId: mA.userId,
          nome: mA.nome,
          totalPago: pagoA,
          cotaDevida: pagoA,
          saldoLiquido: 0,
          percentualAplicado: 50,
        },
        {
          userId: mB.userId,
          nome: mB.nome,
          totalPago: pagoB,
          cotaDevida: pagoB,
          saldoLiquido: 0,
          percentualAplicado: 50,
        },
      ],
      acertoSugerido: null,
    };
  } else if (
    (modeloDivisao === 'por-categoria' ||
      modeloDivisao === 'mesada' ||
      modeloDivisao === 'hibrido') &&
    typeof mA.cotaPercentual === 'number' &&
    typeof mB.cotaPercentual === 'number' &&
    mA.cotaPercentual + mB.cotaPercentual > 0
  ) {
    ratioA = mA.cotaPercentual / (mA.cotaPercentual + mB.cotaPercentual);
  }

  const cotaA = Math.round(totalDespesasComuns * ratioA);
  const cotaB = totalDespesasComuns - cotaA; // garante soma exata sem perder 1 centavo

  let pagoA = despesasComuns
    .filter((d) => d.pagadorId === mA.userId)
    .reduce((sum, d) => sum + d.valor, 0);
  let pagoB = despesasComuns
    .filter((d) => d.pagadorId === mB.userId)
    .reduce((sum, d) => sum + d.valor, 0);

  // Desconta acertos já quitados na mesma competência
  for (const acerto of acertosJaPagos) {
    if (acerto.deUserId === mA.userId && acerto.paraUserId === mB.userId) {
      pagoA += acerto.valor;
      pagoB -= acerto.valor;
    } else if (acerto.deUserId === mB.userId && acerto.paraUserId === mA.userId) {
      pagoB += acerto.valor;
      pagoA -= acerto.valor;
    }
  }

  const saldoA = pagoA - cotaA;
  const saldoB = pagoB - cotaB;

  let acertoSugerido: SplitTransfer | null = null;
  if (saldoA < 0 && Math.abs(saldoA) > 0) {
    acertoSugerido = {
      deUserId: mA.userId,
      deNome: mA.nome,
      paraUserId: mB.userId,
      paraNome: mB.nome,
      valor: Math.abs(saldoA),
    };
  } else if (saldoB < 0 && Math.abs(saldoB) > 0) {
    acertoSugerido = {
      deUserId: mB.userId,
      deNome: mB.nome,
      paraUserId: mA.userId,
      paraNome: mA.nome,
      valor: Math.abs(saldoB),
    };
  }

  return {
    modeloDivisao,
    totalDespesasComuns,
    membros: [
      {
        userId: mA.userId,
        nome: mA.nome,
        totalPago: pagoA,
        cotaDevida: cotaA,
        saldoLiquido: saldoA,
        percentualAplicado: Math.round(ratioA * 1000) / 10,
      },
      {
        userId: mB.userId,
        nome: mB.nome,
        totalPago: pagoB,
        cotaDevida: cotaB,
        saldoLiquido: saldoB,
        percentualAplicado: Math.round((1 - ratioA) * 1000) / 10,
      },
    ],
    acertoSugerido,
  };
}
