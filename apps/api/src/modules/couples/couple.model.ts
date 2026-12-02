import mongoose, { Schema, type InferSchemaType } from 'mongoose';
import { MODELOS_DIVISAO } from '@duozelo/shared';

const coupleSchema = new Schema(
  {
    nome: { type: String, required: true, trim: true },
    modeloDivisao: {
      type: String,
      enum: MODELOS_DIVISAO,
      default: '50-50',
    },
    dataInicio: { type: Date },
    plano: { type: String, enum: ['free', 'premium'], default: 'free' },
    status: { type: String, enum: ['ativo', 'dissolvido'], default: 'ativo' },
    acordo: {
      tetoConsultaPrevia: { type: Number, default: 30000, min: 0 }, // R$ 300,00 em centavos
      valorLivreIndividual: { type: Number, default: 0, min: 0 },
      regras: { type: Schema.Types.Mixed },
    },
  },
  { timestamps: true },
);

coupleSchema.index({ status: 1 });

export type CoupleDocument = InferSchemaType<typeof coupleSchema>;

export const CoupleModel =
  mongoose.models.Couple || mongoose.model('Couple', coupleSchema);
