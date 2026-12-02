import { z } from 'zod';
import { ESCOPOS_TRANSACAO, TIPOS_TRANSACAO } from '../constants/domain.js';

export const createTransactionSchema = z
  .object({
    tipo: z.enum(TIPOS_TRANSACAO),
    contaId: z.string().min(1, 'Selecione uma conta'),
    contaDestinoId: z.string().min(1).optional(),
    categoriaId: z.string().min(1).optional(),
    escopo: z.enum(ESCOPOS_TRANSACAO).default('comum'),
    valor: z
      .number()
      .int('Valor deve estar em centavos inteiros')
      .positive('O valor deve ser maior que zero'),
    data: z.string().datetime({ offset: true }).or(z.string().regex(/^\d{4}-\d{2}-\d{2}$/)).optional(),
    descricao: z.string().trim().max(140).optional(),
    pagadorId: z.string().min(1).optional(),
  })
  .superRefine((data, ctx) => {
    if (data.tipo === 'transferencia') {
      if (!data.contaDestinoId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['contaDestinoId'],
          message: 'Selecione a conta de destino para a transferência',
        });
      } else if (data.contaDestinoId === data.contaId) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ['contaDestinoId'],
          message: 'A conta de destino deve ser diferente da conta de origem',
        });
      }
    }
  });

export type CreateTransactionInput = z.infer<typeof createTransactionSchema>;

export const listTransactionsQuerySchema = z.object({
  competencia: z
    .string()
    .regex(/^\d{4}-\d{2}$/, 'Competência deve estar no formato YYYY-MM')
    .optional(),
  tipo: z.enum(TIPOS_TRANSACAO).optional(),
  escopo: z.enum(ESCOPOS_TRANSACAO).optional(),
  contaId: z.string().optional(),
});

export type ListTransactionsQuery = z.infer<typeof listTransactionsQuerySchema>;
