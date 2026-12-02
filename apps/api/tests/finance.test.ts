import { describe, expect, it } from 'vitest';
import {
  createAccountSchema,
  createCategorySchema,
  createTransactionSchema,
} from '@duozelo/shared';

describe('DuoZelo — Schemas Financeiros (Sprint 0.3)', () => {
  it('valida criação de conta com saldo em centavos inteiros e visibilidade', () => {
    const parsed = createAccountSchema.parse({
      nome: 'Nubank Casal',
      tipo: 'digital',
      saldoInicial: 150000,
      visibilidade: 'compartilhada',
    });
    expect(parsed.saldoInicial).toBe(150000);
    expect(parsed.visibilidade).toBe('compartilhada');
  });

  it('rejeita saldo em float (exige centavos inteiros — RN08)', () => {
    const result = createAccountSchema.safeParse({
      nome: 'Conta Teste',
      saldoInicial: 150.5,
    });
    expect(result.success).toBe(false);
  });

  it('exige contaDestinoId diferente de contaId em transferências (RN02)', () => {
    const semDestino = createTransactionSchema.safeParse({
      tipo: 'transferencia',
      contaId: 'acc-1',
      valor: 5000,
    });
    expect(semDestino.success).toBe(false);

    const mesmaConta = createTransactionSchema.safeParse({
      tipo: 'transferencia',
      contaId: 'acc-1',
      contaDestinoId: 'acc-1',
      valor: 5000,
    });
    expect(mesmaConta.success).toBe(false);

    const valida = createTransactionSchema.safeParse({
      tipo: 'transferencia',
      contaId: 'acc-1',
      contaDestinoId: 'acc-2',
      valor: 5000,
    });
    expect(valida.success).toBe(true);
  });

  it('valida criação de categoria customizada', () => {
    const cat = createCategorySchema.parse({ nome: 'Pet', tipo: 'despesa' });
    expect(cat.nome).toBe('Pet');
  });
});
