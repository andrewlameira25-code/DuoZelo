import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const invoiceSchema = new Schema(
  {
    coupleId: { type: Schema.Types.ObjectId, ref: 'Couple', required: true, index: true },
    cardId: { type: Schema.Types.ObjectId, ref: 'Card', required: true },
    competencia: { type: String, required: true }, // "YYYY-MM"
    valor: { type: Number, default: 0 }, // centavos
    status: {
      type: String,
      enum: ['aberta', 'fechada', 'paga', 'atrasada'],
      default: 'aberta',
    },
    vencimento: { type: Date, required: true },
    pagaEm: { type: Date },
    contaPagamentoId: { type: Schema.Types.ObjectId, ref: 'Account' },
  },
  { timestamps: true },
);

invoiceSchema.index({ cardId: 1, competencia: 1 }, { unique: true });

export type InvoiceDocument = InferSchemaType<typeof invoiceSchema>;

export const InvoiceModel =
  mongoose.models.Invoice || mongoose.model('Invoice', invoiceSchema);
