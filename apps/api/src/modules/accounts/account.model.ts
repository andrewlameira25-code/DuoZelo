import mongoose, { Schema, type InferSchemaType } from 'mongoose';
import { TIPOS_CONTA, VISIBILIDADES } from '@duozelo/shared';

const accountSchema = new Schema(
  {
    coupleId: { type: Schema.Types.ObjectId, ref: 'Couple', required: true, index: true },
    donoId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    nome: { type: String, required: true, trim: true },
    tipo: { type: String, enum: TIPOS_CONTA, default: 'corrente' },
    saldoInicial: { type: Number, default: 0 }, // centavos
    saldoAtual: { type: Number, default: 0 }, // centavos
    visibilidade: { type: String, enum: VISIBILIDADES, default: 'compartilhada' },
    cor: { type: String, default: '#047857' },
    ativa: { type: Boolean, default: true },
  },
  { timestamps: true },
);

accountSchema.index({ coupleId: 1, ativa: 1 });

export type AccountDocument = InferSchemaType<typeof accountSchema>;

export const AccountModel =
  mongoose.models.Account || mongoose.model('Account', accountSchema);
