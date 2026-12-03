import mongoose, { Schema } from 'mongoose';
import { logger } from '../../utils/logger.js';

const auditSchema = new Schema(
  {
    coupleId: { type: Schema.Types.ObjectId, ref: 'Couple', index: true },
    userId: { type: Schema.Types.ObjectId, ref: 'User' },
    entidade: { type: String, required: true },
    entidadeId: { type: Schema.Types.ObjectId, required: true },
    acao: {
      type: String,
      enum: ['create', 'update', 'delete', 'login', 'export', 'invite_accept'],
      required: true,
    },
    diff: { type: Schema.Types.Mixed },
    ip: { type: String },
    ua: { type: String },
  },
  {
    timestamps: true,
    capped: { size: 50_000_000, max: 100_000 },
  },
);

auditSchema.index({ coupleId: 1, createdAt: -1 });
auditSchema.index({ acao: 1, createdAt: -1 });

export const AuditModel = mongoose.models.Audit || mongoose.model('Audit', auditSchema);

interface RecordAuditInput {
  coupleId?: mongoose.Types.ObjectId | string;
  userId?: mongoose.Types.ObjectId | string;
  entidade: string;
  entidadeId: mongoose.Types.ObjectId | string;
  acao: 'create' | 'update' | 'delete' | 'login' | 'export' | 'invite_accept';
  diff?: Record<string, unknown>;
  ip?: string;
  ua?: string;
}

export async function recordAudit(input: RecordAuditInput): Promise<void> {
  try {
    await AuditModel.create(input);
  } catch (err) {
    logger.warn('Falha ao gravar trilha de auditoria', {
      entidade: input.entidade,
      acao: input.acao,
      error: err instanceof Error ? err.message : String(err),
    });
  }
}
