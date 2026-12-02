import { z } from 'zod';

export const upsertBudgetSchema = z.object({
  mes: z.string().regex(/^\d{4}-\d{2}$/, 'Mês deve estar no formato YYYY-MM'),
  categoriaId: z.string().min(1, 'Selecione uma categoria'),
  teto: z.number().int().positive('O teto deve ser maior que zero'),
});

export type UpsertBudgetInput = z.infer<typeof upsertBudgetSchema>;
