import { z } from 'zod';

export const settleSchema = z.object({
  deUserId: z.string().min(1),
  paraUserId: z.string().min(1),
  valor: z.number().int().positive('Valor do acerto deve ser maior que zero'),
  competencia: z.string().regex(/^\d{4}-\d{2}$/, 'Competência deve estar no formato YYYY-MM'),
  observacao: z.string().trim().max(140).optional(),
});

export type SettleInput = z.infer<typeof settleSchema>;
