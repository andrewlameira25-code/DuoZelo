import crypto from 'node:crypto';
import bcrypt from 'bcryptjs';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import type { LoginInput, RegisterInput, UpdateProfileInput } from '@duozelo/shared';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/appError.js';
import { UserModel } from '../users/user.model.js';
import { CoupleModel } from '../couples/couple.model.js';
import { CoupleUserModel } from '../couples/coupleUser.model.js';
import { RefreshTokenModel } from './refreshToken.model.js';
import { recordAudit } from '../audit/audit.model.js';

const ACCESS_TOKEN_EXPIRES_IN = '15m';
const REFRESH_TOKEN_TTL_MS = 7 * 24 * 60 * 60 * 1000;
const BCRYPT_ROUNDS = 12;

export function hashToken(rawToken: string): string {
  return crypto.createHash('sha256').update(rawToken).digest('hex');
}

function signAccessToken(userId: string, email: string): string {
  return jwt.sign({ sub: userId, email }, env.JWT_ACCESS_SECRET, {
    expiresIn: ACCESS_TOKEN_EXPIRES_IN,
  });
}

async function issueSessionTokens(
  userId: string,
  email: string,
  meta: { ip?: string; ua?: string; familyId?: string },
) {
  const accessToken = signAccessToken(userId, email);
  const rawRefreshToken = crypto.randomBytes(48).toString('hex');
  const familyId = meta.familyId ?? crypto.randomUUID();

  await RefreshTokenModel.create({
    userId,
    tokenHash: hashToken(rawRefreshToken),
    familyId,
    expiresAt: new Date(Date.now() + REFRESH_TOKEN_TTL_MS),
    ip: meta.ip,
    ua: meta.ua,
  });

  await UserModel.updateOne({ _id: userId }, { $set: { ultimoLoginEm: new Date() } });

  return { accessToken, refreshToken: rawRefreshToken };
}

export async function getUserCouples(userId: string) {
  const vinculos = await CoupleUserModel.find({ userId, ativo: true })
    .populate('coupleId')
    .lean();

  const ativos = vinculos.filter(
    (v) => v.coupleId && (v.coupleId as { status?: string }).status === 'ativo',
  );

  const coupleIds = ativos.map(
    (v) => (v.coupleId as { _id: mongoose.Types.ObjectId })._id,
  );

  const counts = await CoupleUserModel.aggregate<{
    _id: mongoose.Types.ObjectId;
    total: number;
  }>([
    { $match: { coupleId: { $in: coupleIds }, ativo: true } },
    { $group: { _id: '$coupleId', total: { $sum: 1 } } },
  ]);
  const countMap = new Map(counts.map((c) => [c._id.toString(), c.total]));

  return ativos
    .map((v) => {
      const couple = v.coupleId as {
        _id: mongoose.Types.ObjectId;
        nome: string;
        modeloDivisao: string;
        plano: string;
        acordo?: { tetoConsultaPrevia?: number; valorLivreIndividual?: number };
      };
      const cid = couple._id.toString();
      const membrosCount = countMap.get(cid) ?? 1;
      return {
        coupleId: cid,
        nome: couple.nome,
        modeloDivisao: couple.modeloDivisao,
        plano: couple.plano,
        papel: v.papel,
        cotaPercentual: v.cotaPercentual,
        membrosCount,
        acordo: couple.acordo,
      };
    })
    // Sempre prioriza espaços com 2 titulares (Casal Vinculado) como padrão
    .sort((a, b) => b.membrosCount - a.membrosCount);
}

export async function registerUser(
  input: RegisterInput,
  meta: { ip?: string; ua?: string },
) {
  const existing = await UserModel.findOne({ email: input.email }).lean();
  if (existing) {
    throw new AppError('Já existe uma conta cadastrada com este e-mail', 409, 'EMAIL_IN_USE');
  }

  const senhaHash = await bcrypt.hash(input.senha, BCRYPT_ROUNDS);
  const session = await mongoose.startSession();

  let createdUserId = '';
  let createdCoupleId = '';

  try {
    await session.withTransaction(async () => {
      const [user] = await UserModel.create(
        [
          {
            nome: input.nome,
            email: input.email,
            senhaHash,
          },
        ],
        { session },
      );

      const primeiroNome = input.nome.split(' ')[0] || 'Meu';
      const trialExpiraEm = new Date(Date.now() + 14 * 24 * 60 * 60 * 1000);
      const [couple] = await CoupleModel.create(
        [
          {
            nome: input.nomeEspaco || `Espaço de ${primeiroNome}`,
            modeloDivisao: '50-50',
            trialExpiraEm,
          },
        ],
        { session },
      );

      await CoupleUserModel.create(
        [
          {
            coupleId: couple._id,
            userId: user._id,
            papel: 'titular',
            cotaPercentual: 100,
          },
        ],
        { session },
      );

      createdUserId = user._id.toString();
      createdCoupleId = couple._id.toString();
    });
  } finally {
    await session.endSession();
  }

  await recordAudit({
    coupleId: createdCoupleId,
    userId: createdUserId,
    entidade: 'User',
    entidadeId: createdUserId,
    acao: 'create',
    ip: meta.ip,
    ua: meta.ua,
  });

  const tokens = await issueSessionTokens(createdUserId, input.email, meta);
  const couples = await getUserCouples(createdUserId);

  return {
    user: {
      id: createdUserId,
      nome: input.nome,
      email: input.email,
    },
    couples,
    ...tokens,
  };
}

export async function loginUser(
  input: LoginInput,
  meta: { ip?: string; ua?: string },
) {
  const user = await UserModel.findOne({
    email: input.email,
    deletadoEm: { $exists: false },
  })
    .select('+senhaHash')
    .lean<{ _id: mongoose.Types.ObjectId; nome: string; email: string; senhaHash: string }>();

  if (!user) {
    throw new AppError('E-mail ou senha inválidos', 401, 'INVALID_CREDENTIALS');
  }

  const validPassword = await bcrypt.compare(input.senha, user.senhaHash);
  if (!validPassword) {
    throw new AppError('E-mail ou senha inválidos', 401, 'INVALID_CREDENTIALS');
  }

  const userId = user._id.toString();
  const tokens = await issueSessionTokens(userId, user.email, meta);
  const couples = await getUserCouples(userId);

  await recordAudit({
    coupleId: couples[0]?.coupleId,
    userId,
    entidade: 'User',
    entidadeId: userId,
    acao: 'login',
    ip: meta.ip,
    ua: meta.ua,
  });

  return {
    user: {
      id: userId,
      nome: user.nome,
      email: user.email,
    },
    couples,
    ...tokens,
  };
}

export async function rotateRefreshToken(
  rawRefreshToken: string | undefined,
  meta: { ip?: string; ua?: string },
) {
  if (!rawRefreshToken) {
    throw new AppError('Sessão expirada. Faça login novamente.', 401, 'NO_REFRESH_TOKEN');
  }

  const tokenHash = hashToken(rawRefreshToken);
  const stored = await RefreshTokenModel.findOne({ tokenHash });

  if (!stored) {
    throw new AppError('Sessão inválida', 401, 'INVALID_REFRESH_TOKEN');
  }

  // Detecção de reutilização de token já rotacionado → revoga toda a família
  if (stored.revokedAt) {
    await RefreshTokenModel.updateMany(
      { familyId: stored.familyId, revokedAt: { $exists: false } },
      { $set: { revokedAt: new Date() } },
    );
    throw new AppError(
      'Sessão revogada por segurança. Faça login novamente.',
      401,
      'REFRESH_REUSE_DETECTED',
    );
  }

  if (stored.expiresAt.getTime() < Date.now()) {
    throw new AppError('Sessão expirada', 401, 'REFRESH_EXPIRED');
  }

  const user = await UserModel.findById(stored.userId).lean<{
    _id: mongoose.Types.ObjectId;
    nome: string;
    email: string;
  }>();

  if (!user) {
    throw new AppError('Usuário não encontrado', 401, 'USER_NOT_FOUND');
  }

  stored.revokedAt = new Date();
  await stored.save();

  const userId = user._id.toString();
  const tokens = await issueSessionTokens(userId, user.email, {
    ...meta,
    familyId: stored.familyId,
  });
  const couples = await getUserCouples(userId);

  return {
    user: {
      id: userId,
      nome: user.nome,
      email: user.email,
    },
    couples,
    ...tokens,
  };
}

export async function revokeRefreshToken(rawRefreshToken: string | undefined): Promise<void> {
  if (!rawRefreshToken) return;
  await RefreshTokenModel.updateOne(
    { tokenHash: hashToken(rawRefreshToken), revokedAt: { $exists: false } },
    { $set: { revokedAt: new Date() } },
  );
}

export async function getAuthenticatedProfile(userId: string) {
  const user = await UserModel.findById(userId).lean<{
    _id: mongoose.Types.ObjectId;
    nome: string;
    email: string;
    rendaMensal?: number;
    diaRecebimento?: number;
    timezone?: string;
  }>();

  if (!user) {
    throw new AppError('Usuário não encontrado', 404, 'USER_NOT_FOUND');
  }

  const couples = await getUserCouples(userId);

  return {
    user: {
      id: user._id.toString(),
      nome: user.nome,
      email: user.email,
      rendaMensal: user.rendaMensal ?? 0,
      diaRecebimento: user.diaRecebimento ?? null,
      timezone: user.timezone ?? 'America/Belem',
    },
    couples,
  };
}

export async function updateAuthenticatedProfile(userId: string, input: UpdateProfileInput) {
  const payload: Record<string, unknown> = {};
  if (input.nome !== undefined) payload.nome = input.nome;
  if (input.rendaMensal !== undefined) payload.rendaMensal = input.rendaMensal;
  if (input.diaRecebimento !== undefined) payload.diaRecebimento = input.diaRecebimento;

  await UserModel.updateOne({ _id: userId }, { $set: payload });
  return getAuthenticatedProfile(userId);
}

/**
 * Exclusão de conta em 1 clique conforme LGPD (RNF03 / RN07).
 * Anonimiza dados pessoais, desativa vínculos e revoga todas as sessões.
 */
export async function deleteAuthenticatedAccount(userId: string): Promise<void> {
  const anonymizedEmail = `deleted_${userId}_${Date.now()}@duozelo.invalid`;

  await Promise.all([
    UserModel.updateOne(
      { _id: userId },
      {
        $set: {
          nome: 'Conta Excluída',
          email: anonymizedEmail,
          deletadoEm: new Date(),
        },
        $unset: { telefone: 1, fotoUrl: 1 },
      },
    ),
    CoupleUserModel.updateMany({ userId }, { $set: { ativo: false } }),
    RefreshTokenModel.updateMany(
      { userId, revokedAt: { $exists: false } },
      { $set: { revokedAt: new Date() } },
    ),
  ]);
}
