/**
 * Calcula a competência ("YYYY-MM") da fatura em que uma compra feita em `purchaseDate`
 * entra, considerando o `diaFechamento` do cartão (1..28).
 * Se o dia da compra for >= diaFechamento, a compra cai na fatura do mês seguinte.
 */
export function calcularCompetenciaFatura(
  purchaseDate: Date,
  diaFechamento: number,
  offsetMeses = 0,
): string {
  let year = purchaseDate.getUTCFullYear();
  let month = purchaseDate.getUTCMonth() + 1; // 1..12
  const day = purchaseDate.getUTCDate();

  const extra = day >= diaFechamento ? 1 : 0;
  const totalMonths = year * 12 + (month - 1) + extra + offsetMeses;

  year = Math.floor(totalMonths / 12);
  month = (totalMonths % 12) + 1;

  return `${year}-${String(month).padStart(2, '0')}`;
}

/**
 * Divide um valor total em centavos em N parcelas inteiras sem perder R$ 0,01.
 * Eventual resto de centavos é alocado na 1ª parcela.
 */
export function dividirParcelasCentavos(valorTotal: number, parcelas: number): number[] {
  if (!Number.isInteger(valorTotal) || valorTotal <= 0) {
    throw new Error('Valor total deve ser inteiro positivo em centavos');
  }
  if (!Number.isInteger(parcelas) || parcelas < 1 || parcelas > 48) {
    throw new Error('Número de parcelas deve estar entre 1 e 48');
  }

  const base = Math.floor(valorTotal / parcelas);
  const resto = valorTotal - base * parcelas;

  return Array.from({ length: parcelas }, (_, i) => (i === 0 ? base + resto : base));
}

/**
 * Calcula a data de vencimento UTC de uma fatura ("YYYY-MM") para o `diaVencimento` (1..28).
 */
export function calcularDataVencimento(competencia: string, diaVencimento: number): Date {
  const [y, m] = competencia.split('-').map(Number);
  const safeDay = Math.min(28, Math.max(1, diaVencimento));
  return new Date(Date.UTC(y, m - 1, safeDay, 12, 0, 0));
}
