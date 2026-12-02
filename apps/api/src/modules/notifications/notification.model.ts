import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const notificationSchema = new Schema(
  {
    userId: { type: Schema.Types.ObjectId, ref: 'User', required: true, index: true },
    coupleId: { type: Schema.Types.ObjectId, ref: 'Couple', required: true, index: true },
    tipo: { type: String, required: true },
    severidade: {
      type: String,
      enum: ['info', 'positiva', 'atencao', 'critica'],
      default: 'info',
    },
    titulo: { type: String, required: true },
    corpo: { type: String, default: '' },
    idempotencyKey: { type: String, sparse: true, unique: true },
    lidaEm: { type: Date },
  },
  { timestamps: true },
);

notificationSchema.index({ userId: 1, coupleId: 1, createdAt: -1 });

export type NotificationDocument = InferSchemaType<typeof notificationSchema>;

export const NotificationModel =
  mongoose.models.Notification || mongoose.model('Notification', notificationSchema);
