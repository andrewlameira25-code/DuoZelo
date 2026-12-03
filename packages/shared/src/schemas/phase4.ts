import { z } from 'zod';

export const addCommentSchema = z.object({
  texto: z.string().trim().min(1, 'Escreva um comentário').max(200),
  emoji: z.string().trim().max(8).optional(),
});

export type AddCommentInput = z.infer<typeof addCommentSchema>;

export const createGenerositySchema = z.object({
  tipo: z.enum(['dizimo', 'oferta', 'doacao']),
  valor: z.number().int().positive('Valor deve ser maior que zero'),
  destino: z.string().trim().min(2, 'Informe o destino').max(100),
  data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  observacao: z.string().trim().max(160).optional(),
});

export type CreateGenerosityInput = z.infer<typeof createGenerositySchema>;
