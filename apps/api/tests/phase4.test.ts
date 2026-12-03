import { describe, expect, it } from 'vitest';
import { addCommentSchema, createGenerositySchema } from '@duozelo/shared';

describe('DuoZelo — Schemas Fase 4 (Comentários & Generosidade)', () => {
  it('valida comentário com emoji em transação', () => {
    const parsed = addCommentSchema.parse({
      texto: 'Presente da sua mãe!',
      emoji: '😄',
    });
    expect(parsed.emoji).toBe('😄');
  });

  it('valida registro de dízimo/oferta/doação', () => {
    const parsed = createGenerositySchema.parse({
      tipo: 'dizimo',
      valor: 45000,
      destino: 'Igreja Local',
    });
    expect(parsed.tipo).toBe('dizimo');
    expect(parsed.valor).toBe(45000);
  });
});
