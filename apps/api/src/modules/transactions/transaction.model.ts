import mongoose, { Schema, type InferSchemaType } from 'mongoose';
import { ESCOPOS_TRANSACAO, TIPOS_TRANSACAO, VISIBILIDADES } from '@duozelo/shared';

const transactionSchema = new Schema(
  {
    coupleId: { type: Schema.Types.ObjectId, ref: 'Couple', required: true, index: true },
    contaId: { type: Schema.Types.ObjectId, ref: 'Account' },
    contaDestinoId: { type: Schema.Types.ObjectId, ref: 'Account' },
    cartaoId: { type: Schema.Types.ObjectId, ref: 'Card' },
    faturaId: { type: Schema.Types.ObjectId, ref: 'Invoice' },
    autorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    pagadorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    tipo: { type: String, enum: TIPOS_TRANSACAO, required: true },
    escopo: { type: String, enum: ESCOPOS_TRANSACAO, default: 'comum' },
    valor: { type: Number, required: true, min: 1 }, // centavos
    data: { type: Date, required: true, index: true },
    competencia: { type: String, required: true }, // "YYYY-MM"
    categoriaId: { type: Schema.Types.ObjectId, ref: 'Category' },
    descricao: { type: String, trim: true, default: '' },
    parcelaN: { type: Number },
    parcelaTotal: { type: Number },
    importHash: { type: String },
    comentarios: [
      {
        autorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
        autorNome: { type: String, required: true },
        texto: { type: String, required: true, trim: true },
        emoji: { type: String },
        createdAt: { type: Date, default: Date.now },
      },
    ],
    visibilidade: { type: String, enum: VISIBILIDADES, default: 'compartilhada' },
    deletedAt: { type: Date },
  },
  { timestamps: true },
);

transactionSchema.index({ coupleId: 1, data: -1 });
transactionSchema.index({ coupleId: 1, competencia: 1 });
transactionSchema.index({ contaId: 1, data: -1 });
transactionSchema.index(
  { coupleId: 1, importHash: 1 },
  {
    unique: true,
    partialFilterExpression: { importHash: { $type: 'string' } },
  },
);

export type TransactionDocument = InferSchemaType<typeof transactionSchema>;

export const TransactionModel =
  mongoose.models.Transaction || mongoose.model('Transaction', transactionSchema);
