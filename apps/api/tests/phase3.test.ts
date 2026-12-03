import { describe, expect, it } from 'vitest';
import {
  createCardPurchaseSchema,
  createCardSchema,
  createCheckoutSchema,
  createDebtSchema,
  importTransactionsSchema,
} from '@duozelo/shared';

describe('DuoZelo — Schemas Fase 3 (Cartões, Dívidas, CSV e InfinitePay)', () => {
  it('valida criação de cartão e compra parcelada', () => {
    const card = createCardSchema.parse({
      nome: 'Nubank Ultravioleta',
      limite: 800000,
      diaFechamento: 8,
      diaVencimento: 15,
    });
    expect(card.limite).toBe(800000);

    const compra = createCardPurchaseSchema.parse({
      valorTotal: 120000,
      parcelas: 6,
      descricao: 'Geladeira nova',
    });
    expect(compra.parcelas).toBe(6);
  });

  it('valida cadastro de dívida e rejeita juros negativos', () => {
    expect(
      createDebtSchema.safeParse({
        credor: 'Banco X',
        saldo: 200000,
        jurosAm: -2,
        parcelaMinima: 20000,
      }).success,
    ).toBe(false);
  });

  it('valida lote de importação CSV e checkout InfinitePay', () => {
    const batch = importTransactionsSchema.parse({
      contaId: 'acc-1',
      itens: [
        { data: '2026-12-01', descricao: 'Supermercado', valor: 15000, tipo: 'despesa' },
      ],
    });
    expect(batch.itens).toHaveLength(1);

    const checkout = createCheckoutSchema.parse({ planoTipo: 'anual' });
    expect(checkout.planoTipo).toBe('anual');
  });
});
