/**
 * Converte um valor em reais (ex: 143.5) para centavos inteiros (14350).
 * Arredonda com segurança para evitar imprecisão de ponto flutuante IEEE-754.
 */
export function reaisParaCentavos(reais: number): number {
  if (!Number.isFinite(reais)) {
    throw new Error('Valor monetário inválido');
  }
  return Math.round(reais * 100);
}

/**
 * Converte centavos inteiros (14350) para valor numérico em reais (143.5).
 */
export function centavosParaReais(centavos: number): number {
  if (!Number.isInteger(centavos)) {
    throw new Error('Centavos devem ser um número inteiro');
  }
  return centavos / 100;
}

/**
 * Formata centavos inteiros em moeda brasileira (BRL).
 */
export function formatarBRL(centavos: number): string {
  return new Intl.NumberFormat('pt-BR', {
    style: 'currency',
    currency: 'BRL',
  }).format(centavosParaReais(centavos));
}
