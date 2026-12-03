import mongoose, { Schema, type InferSchemaType } from 'mongoose';

const userSchema = new Schema(
  {
    nome: { type: String, required: true, trim: true },
    email: { type: String, required: true, unique: true, lowercase: true, trim: true },
    senhaHash: { type: String, required: true, select: false },
    telefone: { type: String, sparse: true },
    fotoUrl: { type: String },
    rendaMensal: { type: Number, min: 0, default: 0 }, // em centavos
    diaRecebimento: { type: Number, min: 1, max: 31 },
    f2aAtivo: { type: Boolean, default: false },
    idioma: { type: String, default: 'pt-BR' },
    timezone: { type: String, default: 'America/Belem' },
    quietStart: { type: String, default: '22:00' },
    quietEnd: { type: String, default: '07:00' },
    verificadoEm: { type: Date },
    ultimoLoginEm: { type: Date, index: true },
    deletadoEm: { type: Date },
  },
  { timestamps: true },
);

export type UserDocument = InferSchemaType<typeof userSchema>;

export const UserModel = mongoose.models.User || mongoose.model('User', userSchema);
