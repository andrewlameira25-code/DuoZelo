import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const contributionSchema = new Schema(
  {
    coupleId: { type: Schema.Types.ObjectId, ref: 'Couple', required: true, index: true },
    goalId: { type: Schema.Types.ObjectId, ref: 'Goal', required: true, index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    valor: { type: Number, required: true, min: 1 }, // centavos
    data: { type: Date, default: Date.now },
    observacao: { type: String, trim: true, default: '' },
  },
  { timestamps: true },
);

export type ContributionDocument = InferSchemaType<typeof contributionSchema>;

export const ContributionModel =
  mongoose.models.Contribution || mongoose.model('Contribution', contributionSchema);
