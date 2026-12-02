import { z } from 'zod';

export const registerSchema = z.object({
  nome: z
    .string()
    .trim()
    .min(2, 'Informe seu nome (mínimo 2 caracteres)')
    .max(80, 'Nome muito longo'),
  email: z.string().trim().toLowerCase().email('E-mail inválido'),
  senha: z
    .string()
    .min(8, 'A senha deve ter no mínimo 8 caracteres')
    .max(128, 'Senha muito longa'),
  nomeEspaco: z.string().trim().min(2).max(80).optional(),
});

export type RegisterInput = z.infer<typeof registerSchema>;

export const loginSchema = z.object({
  email: z.string().trim().toLowerCase().email('E-mail inválido'),
  senha: z.string().min(1, 'Informe sua senha'),
});

export type LoginInput = z.infer<typeof loginSchema>;

export const updateProfileSchema = z.object({
  nome: z.string().trim().min(2).max(80).optional(),
  rendaMensal: z.number().int().min(0).optional(),
  diaRecebimento: z.number().int().min(1).max(31).nullable().optional(),
});

export type UpdateProfileInput = z.infer<typeof updateProfileSchema>;
