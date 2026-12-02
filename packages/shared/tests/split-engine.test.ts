import { describe, expect, it } from 'vitest';
import { calcularAcertoMensal } from '../src/domain/split-engine.js';

const membrosBase = [
  { userId: 'u1', nome: 'Andrew', rendaMensal: 600000, cotaPercentual: 50 },
  { userId: 'u2', nome: 'Parceira', rendaMensal: 300000, cotaPercentual: 50 },
];

describe('Motor de Divisão Financeira (split-engine)', () => {
  it('divide 50/50 com centavos ímpares sem perder R$ 0,01', () => {
    const res = calcularAcertoMensal({
      modeloDivisao: '50-50',
      membros: membrosBase,
      despesasComuns: [{ valor: 10001, pagadorId: 'u1' }],
    });

    expect(res.totalDespesasComuns).toBe(10001);
    expect(res.membros[0].cotaDevida + res.membros[1].cotaDevida).toBe(10001);
    expect(res.acertoSugerido).toEqual({
      deUserId: 'u2',
      deNome: 'Parceira',
      paraUserId: 'u1',
      paraNome: 'Andrew',
      valor: 5000,
    });
  });

  it('divide proporcionalmente à renda (2:1 → 66.7% / 33.3%)', () => {
    const res = calcularAcertoMensal({
      modeloDivisao: 'proporcional',
      membros: membrosBase,
      despesasComuns: [{ valor: 300000, pagadorId: 'u1' }],
    });

    expect(res.membros[0].cotaDevida).toBe(200000);
    expect(res.membros[1].cotaDevida).toBe(100000);
    expect(res.acertoSugerido?.deUserId).toBe('u2');
    expect(res.acertoSugerido?.valor).toBe(100000);
  });

  it('zera o acerto quando o valor já foi quitado no mês', () => {
    const res = calcularAcertoMensal({
      modeloDivisao: '50-50',
      membros: membrosBase,
      despesasComuns: [{ valor: 20000, pagadorId: 'u1' }],
      acertosJaPagos: [{ deUserId: 'u2', paraUserId: 'u1', valor: 10000 }],
    });

    expect(res.acertoSugerido).toBeNull();
    expect(res.membros[0].saldoLiquido).toBe(0);
    expect(res.membros[1].saldoLiquido).toBe(0);
  });

  it('não gera dívida entre titulares no modelo "junto"', () => {
    const res = calcularAcertoMensal({
      modeloDivisao: 'junto',
      membros: membrosBase,
      despesasComuns: [{ valor: 150000, pagadorId: 'u1' }],
    });

    expect(res.acertoSugerido).toBeNull();
  });

  it('funciona corretamente no modo solo (1 titular)', () => {
    const res = calcularAcertoMensal({
      modeloDivisao: '50-50',
      membros: [membrosBase[0]],
      despesasComuns: [{ valor: 50000, pagadorId: 'u1' }],
    });

    expect(res.acertoSugerido).toBeNull();
    expect(res.membros[0].percentualAplicado).toBe(100);
  });
});
