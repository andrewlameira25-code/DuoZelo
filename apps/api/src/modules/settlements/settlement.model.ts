import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const settlementSchema = new Schema(
  {
    coupleId: { type: Schema.Types.ObjectId, ref: 'Couple', required: true, index: true },
    deUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    paraUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    valor: { type: Number, required: true, min: 1 }, // centavos
    competencia: { type: String, required: true }, // YYYY-MM
    status: { type: String, enum: ['pago'], default: 'pago' },
    observacao: { type: String, trim: true, default: '' },
    pagoEm: { type: Date, default: Date.now },
  },
  { timestamps: true },
);

settlementSchema.index({ coupleId: 1, competencia: 1 });

export type SettlementDocument = InferSchemaType<typeof settlementSchema>;

export const SettlementModel =
  mongoose.models.Settlement || mongoose.model('Settlement', settlementSchema);
