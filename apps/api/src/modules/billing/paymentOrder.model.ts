import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const paymentOrderSchema = new Schema(
  {
    coupleId: { type: Schema.Types.ObjectId, ref: 'Couple', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    provider: { type: String, enum: ['infinitepay'], default: 'infinitepay' },
    orderNsu: { type: String, required: true, unique: true },
    planoTipo: { type: String, enum: ['mensal', 'anual'], required: true },
    valorCentavos: { type: Number, required: true, min: 1 },
    checkoutUrl: { type: String },
    transactionNsu: { type: String },
    invoiceSlug: { type: String },
    status: {
      type: String,
      enum: ['pendente', 'pago', 'cancelado'],
      default: 'pendente',
    },
    pagoEm: { type: Date },
  },
  { timestamps: true },
);

export type PaymentOrderDocument = InferSchemaType<typeof paymentOrderSchema>;

export const PaymentOrderModel =
  mongoose.models.PaymentOrder || mongoose.model('PaymentOrder', paymentOrderSchema);
