import { z } from 'zod';

export const createCategorySchema = z.object({
  nome: z.string().trim().min(2, 'Informe o nome da categoria').max(40),
  icone: z.string().trim().max(30).optional(),
  tipo: z.enum(['receita', 'despesa', 'ambos']).default('despesa'),
});

export type CreateCategoryInput = z.infer<typeof createCategorySchema>;
