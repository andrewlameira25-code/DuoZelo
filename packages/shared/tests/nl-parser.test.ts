import { describe, expect, it } from 'vitest';
import { parseNaturalLanguageTransaction } from '../src/domain/nl-parser.js';

describe('Parser de Linguagem Natural PT-BR (nl-parser)', () => {
  const refDate = new Date('2026-12-10T12:00:00Z');

  it('interpreta despesa com centavos, categoria e "ontem"', () => {
    const res = parseNaturalLanguageTransaction('gastei 87,50 no mercado ontem', refDate);
    expect(res).not.toBeNull();
    expect(res?.tipo).toBe('despesa');
    expect(res?.valorCentavos).toBe(8750);
    expect(res?.categoriaSugerida).toBe('Mercado');
    expect(res?.dataIso).toBe('2026-12-09');
  });

  it('interpreta receita de salário hoje', () => {
    const res = parseNaturalLanguageTransaction('recebi 3500 salario hoje', refDate);
    expect(res).not.toBeNull();
    expect(res?.tipo).toBe('receita');
    expect(res?.valorCentavos).toBe(350000);
    expect(res?.categoriaSugerida).toBe('Salário');
    expect(res?.dataIso).toBe('2026-12-10');
  });

  it('retorna null quando não há valor numérico', () => {
    expect(parseNaturalLanguageTransaction('comprei pão na padaria', refDate)).toBeNull();
  });
});
