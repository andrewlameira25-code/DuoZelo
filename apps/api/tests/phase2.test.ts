import { describe, expect, it } from 'vitest';
import { saveMeetingSchema, updateAgreementSchema } from '@duozelo/shared';

describe('DuoZelo — Schemas Fase 2 (Acordo & Reunião Mensal)', () => {
  it('valida atualização do Acordo do Casal com valores em centavos', () => {
    const parsed = updateAgreementSchema.parse({
      tetoConsultaPrevia: 30000,
      valorLivreIndividual: 50000,
      diaReuniaoMensal: 5,
      compromissoTexto: 'Sempre alinhar compras acima de R$ 300.',
    });
    expect(parsed.tetoConsultaPrevia).toBe(30000);
    expect(parsed.diaReuniaoMensal).toBe(5);
  });

  it('rejeita dia de reunião fora do intervalo 1..28', () => {
    const res = updateAgreementSchema.safeParse({ diaReuniaoMensal: 31 });
    expect(res.success).toBe(false);
  });

  it('valida ata da Reunião Financeira Mensal', () => {
    const parsed = saveMeetingSchema.parse({
      competencia: '2026-12',
      decisaoPrincipal: 'Aumentar aporte da reserva de emergência em R$ 200/mês',
    });
    expect(parsed.competencia).toBe('2026-12');
  });
});
