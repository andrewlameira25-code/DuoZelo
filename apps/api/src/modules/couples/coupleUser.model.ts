import mongoose, { Schema, type InferSchemaType } from 'mongoose';
import { PAPEIS_CASAL } from '@duozelo/shared';

const coupleUserSchema = new Schema(
  {
    coupleId: { type: Schema.Types.ObjectId, ref: 'Couple', required: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true },
    papel: { type: String, enum: PAPEIS_CASAL, default: 'titular' },
    cotaPercentual: { type: Number, min: 0, max: 100, default: 50 },
    entrouEm: { type: Date, default: Date.now },
    ativo: { type: Boolean, default: true },
  },
  { timestamps: true },
);

coupleUserSchema.index({ coupleId: 1, userId: 1 }, { unique: true });
coupleUserSchema.index({ userId: 1 });

export type CoupleUserDocument = InferSchemaType<typeof coupleUserSchema>;

export const CoupleUserModel =
  mongoose.models.CoupleUser || mongoose.model('CoupleUser', coupleUserSchema);
