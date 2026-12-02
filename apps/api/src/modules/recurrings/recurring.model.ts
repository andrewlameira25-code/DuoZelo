import mongoose, { Schema, type InferSchemaType } from 'mongoose';
import { ESCOPOS_TRANSACAO } from '@duozelo/shared';

const recurringSchema = new Schema(
  {
    coupleId: { type: Schema.Types.ObjectId, ref: 'Couple', required: true, index: true },
    autorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    contaId: { type: Schema.Types.ObjectId, ref: 'Account', required: true },
    categoriaId: { type: Schema.Types.ObjectId, ref: 'Category' },
    descricao: { type: String, required: true, trim: true },
    tipo: { type: String, enum: ['receita', 'despesa'], required: true },
    escopo: { type: String, enum: ESCOPOS_TRANSACAO, default: 'comum' },
    valor: { type: Number, required: true, min: 1 }, // centavos
    dia: { type: Number, required: true, min: 1, max: 28 },
    ativa: { type: Boolean, default: true },
    ultimaCompetenciaGerada: { type: String }, // "YYYY-MM" para idempotência
  },
  { timestamps: true },
);

export type RecurringDocument = InferSchemaType<typeof recurringSchema>;

export const RecurringModel =
  mongoose.models.Recurring || mongoose.model('Recurring', recurringSchema);
