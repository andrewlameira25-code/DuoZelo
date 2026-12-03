import { describe, expect, it } from 'vitest';
import { compararEstrategiasDividas } from '../src/domain/debt-engine.js';

describe('Simulador de Dívidas — Bola de Neve × Avalanche (debt-engine)', () => {
  it('demonstra economia de juros da estratégia Avalanche sobre Bola de Neve', () => {
    const res = compararEstrategiasDividas(
      [
        {
          id: 'd1',
          credor: 'Empréstimo Baixo Juro',
          saldo: 150000, // R$ 1.500
          jurosAm: 1.5,
          parcelaMinima: 20000,
        },
        {
          id: 'd2',
          credor: 'Cartão Rotativo',
          saldo: 400000, // R$ 4.000
          jurosAm: 12.0,
          parcelaMinima: 60000,
        },
      ],
      30000, // + R$ 300/mês extras
    );

    expect(res.bolaDeNeve.ordemPrioridade[0]).toBe('Empréstimo Baixo Juro');
    expect(res.avalanche.ordemPrioridade[0]).toBe('Cartão Rotativo');
    expect(res.avalanche.quitavel).toBe(true);
    expect(res.avalanche.totalJurosPagos).toBeLessThan(res.bolaDeNeve.totalJurosPagos);
    expect(res.jurosEconomizadosAvalanche).toBeGreaterThan(0);
  });

  it('retorna zeros quando não há dívidas cadastradas', () => {
    const res = compararEstrategiasDividas([], 20000);
    expect(res.bolaDeNeve.mesesParaQuitar).toBe(0);
    expect(res.avalanche.totalJurosPagos).toBe(0);
  });
});
