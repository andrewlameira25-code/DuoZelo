import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const goalSchema = new Schema(
  {
    coupleId: { type: Schema.Types.ObjectId, ref: 'Couple', required: true, index: true },
    nome: { type: String, required: true, trim: true },
    valorAlvo: { type: Number, required: true, min: 1 }, // centavos
    prazo: { type: Date },
    prioridade: { type: Number, min: 1, max: 5, default: 3 },
    status: { type: String, enum: ['ativa', 'concluida', 'cancelada'], default: 'ativa' },
  },
  { timestamps: true },
);

export type GoalDocument = InferSchemaType<typeof goalSchema>;

export const GoalModel = mongoose.models.Goal || mongoose.model('Goal', goalSchema);
