import { z } from 'zod';
import { MODELOS_DIVISAO } from '../constants/domain.js';

export const updateCoupleSchema = z.object({
  nome: z.string().trim().min(2, 'Nome muito curto').max(80).optional(),
  modeloDivisao: z.enum(MODELOS_DIVISAO).optional(),
  generosidadeAtiva: z.boolean().optional(),
  acordo: z
    .object({
      tetoConsultaPrevia: z.number().int().min(0).optional(),
      valorLivreIndividual: z.number().int().min(0).optional(),
    })
    .optional(),
});

export type UpdateCoupleInput = z.infer<typeof updateCoupleSchema>;

export const createInviteSchema = z.object({
  email: z.string().trim().toLowerCase().email('E-mail inválido').optional().or(z.literal('')),
});

export type CreateInviteInput = z.infer<typeof createInviteSchema>;
