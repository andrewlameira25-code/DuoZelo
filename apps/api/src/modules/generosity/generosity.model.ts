import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const generositySchema = new Schema(
  {
    coupleId: { type: Schema.Types.ObjectId, ref: 'Couple', required: true, index: true },
    autorId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    tipo: { type: String, enum: ['dizimo', 'oferta', 'doacao'], required: true },
    valor: { type: Number, required: true, min: 1 }, // centavos
    destino: { type: String, required: true, trim: true },
    data: { type: Date, default: Date.now },
    competencia: { type: String, required: true }, // YYYY-MM
    observacao: { type: String, trim: true, default: '' },
  },
  { timestamps: true },
);

generositySchema.index({ coupleId: 1, competencia: 1 });

export type GenerosityDocument = InferSchemaType<typeof generositySchema>;

export const GenerosityModel =
  mongoose.models.Generosity || mongoose.model('Generosity', generositySchema);
