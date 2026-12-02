import { describe, expect, it } from 'vitest';
import { centavosParaReais, formatarBRL, reaisParaCentavos } from '../src/utils/money.js';

describe('Utilitários monetários (centavos inteiros)', () => {
  it('converte reais para centavos sem erro de ponto flutuante', () => {
    expect(reaisParaCentavos(19.99)).toBe(1999);
    expect(reaisParaCentavos(0.1 + 0.2)).toBe(30);
    expect(reaisParaCentavos(143.5)).toBe(14350);
  });

  it('converte centavos para reais e recusa valores não inteiros', () => {
    expect(centavosParaReais(14350)).toBe(143.5);
    expect(() => centavosParaReais(10.5)).toThrow();
  });

  it('formata valores em BRL corretamente', () => {
    expect(formatarBRL(14350)).toContain('143,50');
    expect(formatarBRL(0)).toContain('0,00');
  });
});
