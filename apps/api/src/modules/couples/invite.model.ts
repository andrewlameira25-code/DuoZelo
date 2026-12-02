import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const inviteSchema = new Schema(
  {
    coupleId: { type: Schema.Types.ObjectId, ref: 'Couple', required: true, index: true },
    createdByUserId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    token: { type: String, required: true, unique: true },
    email: { type: String, lowercase: true, trim: true },
    expiraEm: { type: Date, required: true },
    status: {
      type: String,
      enum: ['pendente', 'aceito', 'expirado', 'cancelado'],
      default: 'pendente',
    },
    aceitoPorUserId: { type: Schema.Types.ObjectId, ref: 'User' },
    aceitoEm: { type: Date },
  },
  { timestamps: true },
);

export type InviteDocument = InferSchemaType<typeof inviteSchema>;

export const InviteModel =
  mongoose.models.Invite || mongoose.model('Invite', inviteSchema);
