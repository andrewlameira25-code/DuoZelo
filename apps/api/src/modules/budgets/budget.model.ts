import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const budgetSchema = new Schema(
  {
    coupleId: { type: Schema.Types.ObjectId, ref: 'Couple', required: true },
    mes: { type: String, required: true }, // "YYYY-MM"
    categoriaId: { type: Schema.Types.ObjectId, ref: 'Category', required: true },
    teto: { type: Number, required: true, min: 1 }, // centavos
    rollover: { type: Number, default: 0 },
  },
  { timestamps: true },
);

budgetSchema.index({ coupleId: 1, mes: 1, categoriaId: 1 }, { unique: true });

export type BudgetDocument = InferSchemaType<typeof budgetSchema>;

export const BudgetModel =
  mongoose.models.Budget || mongoose.model('Budget', budgetSchema);
