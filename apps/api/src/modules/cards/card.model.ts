import mongoose, { Schema, type InferSchemaType } from 'mongoose';
import { VISIBILIDADES } from '@duozelo/shared';

const cardSchema = new Schema(
  {
    coupleId: { type: Schema.Types.ObjectId, ref: 'Couple', required: true, index: true },
    donoId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    nome: { type: String, required: true, trim: true },
    bandeira: { type: String, default: 'Mastercard' },
    ultimosDigitos: { type: String },
    limite: { type: Number, required: true, min: 1 }, // centavos
    diaFechamento: { type: Number, required: true, min: 1, max: 28 },
    diaVencimento: { type: Number, required: true, min: 1, max: 28 },
    visibilidade: { type: String, enum: VISIBILIDADES, default: 'compartilhada' },
    ativo: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export type CardDocument = InferSchemaType<typeof cardSchema>;

export const CardModel = mongoose.models.Card || mongoose.model('Card', cardSchema);
