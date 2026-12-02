import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const meetingSchema = new Schema(
  {
    coupleId: { type: Schema.Types.ObjectId, ref: 'Couple', required: true, index: true },
    competencia: { type: String, required: true }, // YYYY-MM
    vitorias: [{ type: String }],
    alertas: [{ type: String }],
    decisaoPrincipal: { type: String, required: true, trim: true },
    notas: { type: String, trim: true, default: '' },
    criadoPorUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
  },
  { timestamps: true },
);

meetingSchema.index({ coupleId: 1, competencia: 1 }, { unique: true });

export type MeetingDocument = InferSchemaType<typeof meetingSchema>;

export const MeetingModel =
  mongoose.models.Meeting || mongoose.model('Meeting', meetingSchema);
