import { z } from 'zod';
import { TIPOS_CONTA, VISIBILIDADES } from '../constants/domain.js';

export const createAccountSchema = z.object({
  nome: z.string().trim().min(2, 'Informe o nome da conta').max(60),
  tipo: z.enum(TIPOS_CONTA).default('corrente'),
  saldoInicial: z.number().int('Saldo deve estar em centavos inteiros').default(0),
  visibilidade: z.enum(VISIBILIDADES).default('compartilhada'),
  cor: z.string().trim().max(20).optional(),
});

export type CreateAccountInput = z.infer<typeof createAccountSchema>;

export const updateAccountSchema = z.object({
  nome: z.string().trim().min(2).max(60).optional(),
  tipo: z.enum(TIPOS_CONTA).optional(),
  visibilidade: z.enum(VISIBILIDADES).optional(),
  cor: z.string().trim().max(20).optional(),
});

export type UpdateAccountInput = z.infer<typeof updateAccountSchema>;
