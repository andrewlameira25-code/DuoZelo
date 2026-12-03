import { describe, expect, it } from 'vitest';
import {
  calcularCompetenciaFatura,
  calcularDataVencimento,
  dividirParcelasCentavos,
} from '../src/domain/invoice-engine.js';

describe('Motor de Faturas e Parcelamento (invoice-engine)', () => {
  it('aloca compra antes do fechamento na fatura do mês atual e após fechamento no próximo mês', () => {
    const antes = new Date('2026-12-09T12:00:00Z');
    const noDia = new Date('2026-12-10T12:00:00Z');
    expect(calcularCompetenciaFatura(antes, 10)).toBe('2026-12');
    expect(calcularCompetenciaFatura(noDia, 10)).toBe('2027-01');
  });

  it('trata corretamente virada de ano em compras parceladas', () => {
    const data = new Date('2026-11-25T12:00:00Z');
    expect(calcularCompetenciaFatura(data, 15, 0)).toBe('2026-12');
    expect(calcularCompetenciaFatura(data, 15, 1)).toBe('2027-01');
    expect(calcularCompetenciaFatura(data, 15, 2)).toBe('2027-02');
  });

  it('divide centavos ímpares em parcelas sem perder R$ 0,01', () => {
    const parcelas = dividirParcelasCentavos(10000, 3);
    expect(parcelas).toEqual([3334, 3333, 3333]);
    expect(parcelas.reduce((a, b) => a + b, 0)).toBe(10000);
  });

  it('calcula data de vencimento válida inclusive em fevereiro', () => {
    const venc = calcularDataVencimento('2027-02', 28);
    expect(venc.toISOString().slice(0, 10)).toBe('2027-02-28');
  });
});
