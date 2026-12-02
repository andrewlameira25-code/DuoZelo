import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const categorySchema = new Schema(
  {
    coupleId: { type: Schema.Types.ObjectId, ref: 'Couple', required: true, index: true },
    nome: { type: String, required: true, trim: true },
    icone: { type: String, default: 'tag' },
    tipo: { type: String, enum: ['receita', 'despesa', 'ambos'], default: 'despesa' },
    sistema: { type: Boolean, default: false },
  },
  { timestamps: true },
);

categorySchema.index({ coupleId: 1, nome: 1 }, { unique: true });

export type CategoryDocument = InferSchemaType<typeof categorySchema>;

export const CategoryModel =
  mongoose.models.Category || mongoose.model('Category', categorySchema);
