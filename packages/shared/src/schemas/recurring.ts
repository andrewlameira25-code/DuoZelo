import { z } from 'zod';
import { ESCOPOS_TRANSACAO } from '../constants/domain.js';

export const createRecurringSchema = z.object({
  descricao: z.string().trim().min(2, 'Informe a descrição').max(100),
  tipo: z.enum(['receita', 'despesa']),
  escopo: z.enum(ESCOPOS_TRANSACAO).default('comum'),
  valor: z.number().int().positive('Valor deve ser maior que zero'),
  contaId: z.string().min(1, 'Selecione uma conta'),
  categoriaId: z.string().min(1).optional(),
  dia: z.number().int().min(1).max(28),
});

export type CreateRecurringInput = z.infer<typeof createRecurringSchema>;
