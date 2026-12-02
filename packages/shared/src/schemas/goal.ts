import { z } from 'zod';

export const createGoalSchema = z.object({
  nome: z.string().trim().min(2, 'Informe o nome da meta').max(80),
  valorAlvo: z.number().int().positive('Valor-alvo deve ser maior que zero'),
  prazo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional().or(z.literal('')),
  prioridade: z.number().int().min(1).max(5).default(3),
});

export type CreateGoalInput = z.infer<typeof createGoalSchema>;

export const updateGoalSchema = z.object({
  nome: z.string().trim().min(2).max(80).optional(),
  valorAlvo: z.number().int().positive().optional(),
  prazo: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).nullable().optional().or(z.literal('')),
  prioridade: z.number().int().min(1).max(5).optional(),
});

export type UpdateGoalInput = z.infer<typeof updateGoalSchema>;

export const createContributionSchema = z.object({
  valor: z.number().int().positive('Aporte deve ser maior que zero'),
  data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  observacao: z.string().trim().max(120).optional(),
});

export type CreateContributionInput = z.infer<typeof createContributionSchema>;
