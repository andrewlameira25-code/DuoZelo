import { z } from 'zod';
import { ESCOPOS_TRANSACAO, VISIBILIDADES } from '../constants/domain.js';

export const createCardSchema = z.object({
  nome: z.string().trim().min(2, 'Informe o nome do cartão').max(60),
  bandeira: z.string().trim().max(30).default('Mastercard'),
  ultimosDigitos: z
    .string()
    .regex(/^\d{4}$/, 'Informe exatamente 4 dígitos')
    .optional()
    .or(z.literal('')),
  limite: z.number().int().positive('Limite deve ser maior que zero'),
  diaFechamento: z.number().int().min(1).max(28),
  diaVencimento: z.number().int().min(1).max(28),
  visibilidade: z.enum(VISIBILIDADES).default('compartilhada'),
});

export type CreateCardInput = z.infer<typeof createCardSchema>;

export const createCardPurchaseSchema = z.object({
  valorTotal: z.number().int().positive('Valor deve ser maior que zero'),
  parcelas: z.number().int().min(1).max(48).default(1),
  data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  categoriaId: z.string().min(1).optional(),
  escopo: z.enum(ESCOPOS_TRANSACAO).default('comum'),
  descricao: z.string().trim().min(2, 'Informe uma descrição').max(140),
  pagadorId: z.string().min(1).optional(),
});

export type CreateCardPurchaseInput = z.infer<typeof createCardPurchaseSchema>;

export const payInvoiceSchema = z.object({
  contaId: z.string().min(1, 'Selecione a conta que pagará a fatura'),
});

export type PayInvoiceInput = z.infer<typeof payInvoiceSchema>;

export const createDebtSchema = z.object({
  credor: z.string().trim().min(2, 'Informe o credor').max(80),
  saldo: z.number().int().positive('Saldo deve ser maior que zero'),
  jurosAm: z.number().min(0).max(100).default(0),
  parcelaMinima: z.number().int().positive('Informe a parcela mensal mínima'),
  parcelasRestantes: z.number().int().min(1).max(360).optional(),
  estrategia: z.enum(['avalanche', 'bola-de-neve', 'nenhuma']).default('avalanche'),
});

export type CreateDebtInput = z.infer<typeof createDebtSchema>;

export const updateDebtSchema = createDebtSchema.partial();
export type UpdateDebtInput = z.infer<typeof updateDebtSchema>;

export const importTransactionsSchema = z.object({
  contaId: z.string().min(1, 'Selecione a conta de destino'),
  escopoPadrao: z.enum(ESCOPOS_TRANSACAO).default('comum'),
  itens: z
    .array(
      z.object({
        data: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Data deve estar em YYYY-MM-DD'),
        descricao: z.string().trim().min(1).max(140),
        valor: z.number().int().positive(),
        tipo: z.enum(['receita', 'despesa']),
        categoriaId: z.string().min(1).optional(),
      }),
    )
    .min(1, 'Envie pelo menos 1 lançamento para importar')
    .max(500, 'Limite de 500 lançamentos por importação'),
});

export type ImportTransactionsInput = z.infer<typeof importTransactionsSchema>;

export const createCheckoutSchema = z.object({
  planoTipo: z.enum(['mensal', 'anual']),
});

export type CreateCheckoutInput = z.infer<typeof createCheckoutSchema>;
