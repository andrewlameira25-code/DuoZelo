import { z } from 'zod';

export const updateAgreementSchema = z.object({
  tetoConsultaPrevia: z.number().int().min(0).optional(),
  valorLivreIndividual: z.number().int().min(0).optional(),
  diaReuniaoMensal: z.number().int().min(1).max(28).optional(),
  regraDividas: z.string().trim().max(240).optional(),
  compromissoTexto: z.string().trim().max(400).optional(),
});

export type UpdateAgreementInput = z.infer<typeof updateAgreementSchema>;

export const saveMeetingSchema = z.object({
  competencia: z.string().regex(/^\d{4}-\d{2}$/, 'Competência deve estar no formato YYYY-MM'),
  decisaoPrincipal: z.string().trim().min(3, 'Registre a decisão principal do mês').max(280),
  notas: z.string().trim().max(1000).optional(),
});

export type SaveMeetingInput = z.infer<typeof saveMeetingSchema>;
