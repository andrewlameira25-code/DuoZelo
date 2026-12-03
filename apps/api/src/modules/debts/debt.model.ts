import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const debtSchema = new Schema(
  {
    coupleId: { type: Schema.Types.ObjectId, ref: 'Couple', required: true, index: true },
    credor: { type: String, required: true, trim: true },
    saldo: { type: Number, required: true, min: 1 }, // centavos
    jurosAm: { type: Number, default: 0, min: 0 }, // % a.m.
    parcelaMinima: { type: Number, required: true, min: 1 }, // centavos
    parcelasRestantes: { type: Number, min: 1 },
    estrategia: {
      type: String,
      enum: ['avalanche', 'bola-de-neve', 'nenhuma'],
      default: 'avalanche',
    },
    ativa: { type: Boolean, default: true },
  },
  { timestamps: true },
);

export type DebtDocument = InferSchemaType<typeof debtSchema>;

export const DebtModel = mongoose.models.Debt || mongoose.model('Debt', debtSchema);
