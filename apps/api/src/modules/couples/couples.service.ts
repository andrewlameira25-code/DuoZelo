import crypto from 'node:crypto';
import mongoose from 'mongoose';
import type { CreateInviteInput, UpdateCoupleInput } from '@duozelo/shared';
import { AppError } from '../../utils/appError.js';
import { CoupleModel } from './couple.model.js';
import { CoupleUserModel } from './coupleUser.model.js';
import { InviteModel } from './invite.model.js';
import { AccountModel } from '../accounts/account.model.js';
import { TransactionModel } from '../transactions/transaction.model.js';
import { recordAudit } from '../audit/audit.model.js';
import { assertPremiumAccess, FREE_PLAN_LIMITS } from '../billing/planGuard.js';

const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000;

export async function getCoupleDetails(coupleId: string) {
  const couple = await CoupleModel.findById(coupleId).lean<{
    _id: mongoose.Types.ObjectId;
    nome: string;
    modeloDivisao: string;
    plano: string;
    generosidadeAtiva?: boolean;
    status: string;
    acordo?: { tetoConsultaPrevia?: number; valorLivreIndividual?: number };
    createdAt: Date;
  }>();

  if (!couple) {
    throw new AppError('Espaço não encontrado', 404, 'COUPLE_NOT_FOUND');
  }

  const membersRaw = await CoupleUserModel.find({ coupleId, ativo: true })
    .populate('userId', 'nome email')
    .lean();

  const members = membersRaw.map((m) => {
    const u = m.userId as { _id: mongoose.Types.ObjectId; nome: string; email: string };
    return {
      userId: u._id.toString(),
      nome: u.nome,
      email: u.email,
      papel: m.papel,
      cotaPercentual: m.cotaPercentual,
      entrouEm: m.entrouEm,
    };
  });

  const activeInvites = await InviteModel.find({
    coupleId,
    status: 'pendente',
    expiraEm: { $gt: new Date() },
  })
    .select('token email expiraEm createdAt')
    .sort({ createdAt: -1 })
    .lean();

  return {
    id: couple._id.toString(),
    nome: couple.nome,
    modeloDivisao: couple.modeloDivisao,
    plano: couple.plano,
    generosidadeAtiva: Boolean(couple.generosidadeAtiva),
    status: couple.status,
    acordo: couple.acordo,
    modoSolo: members.length < 2,
    membros: members,
    convitesPendentes: activeInvites.map((inv) => ({
      token: inv.token,
      email: inv.email ?? null,
      expiraEm: inv.expiraEm,
    })),
  };
}

export async function updateCouple(
  coupleId: string,
  userId: string,
  input: UpdateCoupleInput,
  meta: { ip?: string; ua?: string },
) {
  if (
    input.modeloDivisao &&
    !(FREE_PLAN_LIMITS.allowedSplitModels as readonly string[]).includes(input.modeloDivisao)
  ) {
    await assertPremiumAccess(coupleId, `O modelo de divisão "${input.modeloDivisao}"`);
  }
  if (input.generosidadeAtiva === true) {
    await assertPremiumAccess(coupleId, 'O Módulo Generosidade & Mordomia');
  }

  const updatePayload: Record<string, unknown> = {};
  if (input.nome !== undefined) updatePayload.nome = input.nome;
  if (input.modeloDivisao !== undefined) updatePayload.modeloDivisao = input.modeloDivisao;
  if (input.generosidadeAtiva !== undefined) {
    updatePayload.generosidadeAtiva = input.generosidadeAtiva;
  }
  if (input.acordo?.tetoConsultaPrevia !== undefined) {
    updatePayload['acordo.tetoConsultaPrevia'] = input.acordo.tetoConsultaPrevia;
  }
  if (input.acordo?.valorLivreIndividual !== undefined) {
    updatePayload['acordo.valorLivreIndividual'] = input.acordo.valorLivreIndividual;
  }

  const updated = await CoupleModel.findByIdAndUpdate(
    coupleId,
    { $set: updatePayload },
    { new: true, runValidators: true },
  ).lean();

  if (!updated) {
    throw new AppError('Espaço não encontrado', 404, 'COUPLE_NOT_FOUND');
  }

  await recordAudit({
    coupleId,
    userId,
    entidade: 'Couple',
    entidadeId: coupleId,
    acao: 'update',
    diff: input as Record<string, unknown>,
    ip: meta.ip,
    ua: meta.ua,
  });

  return getCoupleDetails(coupleId);
}

export async function createCoupleInvite(
  coupleId: string,
  userId: string,
  input: CreateInviteInput,
  meta: { ip?: string; ua?: string },
) {
  const titularesCount = await CoupleUserModel.countDocuments({
    coupleId,
    papel: 'titular',
    ativo: true,
  });

  if (titularesCount >= 2) {
    throw new AppError(
      'Este espaço já possui 2 titulares vinculados',
      409,
      'COUPLE_ALREADY_FULL',
    );
  }

  const token = crypto.randomBytes(24).toString('hex');
  const expiraEm = new Date(Date.now() + INVITE_TTL_MS);

  const invite = await InviteModel.create({
    coupleId,
    createdByUserId: userId,
    token,
    email: input.email || undefined,
    expiraEm,
    status: 'pendente',
  });

  await recordAudit({
    coupleId,
    userId,
    entidade: 'Invite',
    entidadeId: invite._id.toString(),
    acao: 'create',
    diff: { email: invite.email ?? null, expiraEm },
    ip: meta.ip,
    ua: meta.ua,
  });

  return {
    token: invite.token,
    email: invite.email ?? null,
    expiraEm: invite.expiraEm,
  };
}

export async function getInvitePreview(token: string) {
  const invite = await InviteModel.findOne({ token })
    .populate('coupleId', 'nome modeloDivisao acordo')
    .populate('createdByUserId', 'nome')
    .lean<{
      status: string;
      expiraEm: Date;
      coupleId: {
        _id: mongoose.Types.ObjectId;
        nome: string;
        modeloDivisao: string;
        acordo?: { tetoConsultaPrevia?: number };
      };
      createdByUserId: { nome: string };
    } | null>();

  if (!invite) {
    throw new AppError('Convite não encontrado', 404, 'INVITE_NOT_FOUND');
  }

  const expired = new Date(invite.expiraEm).getTime() < Date.now();
  if (invite.status !== 'pendente' || expired) {
    throw new AppError(
      expired ? 'Este convite expirou (validade de 7 dias)' : 'Este convite já foi utilizado',
      410,
      'INVITE_UNAVAILABLE',
    );
  }

  const couple = invite.coupleId;
  const inviter = invite.createdByUserId;

  return {
    coupleNome: couple.nome,
    modeloDivisao: couple.modeloDivisao,
    tetoConsultaPrevia: couple.acordo?.tetoConsultaPrevia ?? 30000,
    convidadoPor: inviter.nome,
    expiraEm: invite.expiraEm,
    resumoPrivacidade: [
      'Ambos terão permissões iguais (Titular A / Titular B) — ninguém manda no dinheiro do outro.',
      'Suas contas individuais começam como PRIVADAS por padrão; você escolhe o que compartilhar.',
      'Você poderá dissolver o vínculo a qualquer momento levando seus dados privados e exportando o histórico comum.',
    ],
  };
}

export async function acceptCoupleInvite(
  token: string,
  userId: string,
  meta: { ip?: string; ua?: string },
) {
  const session = await mongoose.startSession();
  let joinedCoupleId = '';

  try {
    await session.withTransaction(async () => {
      const invite = await InviteModel.findOne({ token }).session(session);
      if (!invite) {
        throw new AppError('Convite não encontrado', 404, 'INVITE_NOT_FOUND');
      }

      if (invite.status !== 'pendente' || invite.expiraEm.getTime() < Date.now()) {
        throw new AppError('Convite expirado ou já utilizado', 410, 'INVITE_UNAVAILABLE');
      }

      if (invite.createdByUserId.toString() === userId) {
        throw new AppError(
          'Você não pode aceitar um convite criado por você mesmo',
          400,
          'SELF_INVITE_NOT_ALLOWED',
        );
      }

      const alreadyMember = await CoupleUserModel.findOne({
        coupleId: invite.coupleId,
        userId,
        ativo: true,
      }).session(session);

      if (alreadyMember) {
        throw new AppError('Você já faz parte deste espaço', 409, 'ALREADY_MEMBER');
      }

      const titularesCount = await CoupleUserModel.countDocuments({
        coupleId: invite.coupleId,
        papel: 'titular',
        ativo: true,
      }).session(session);

      if (titularesCount >= 2) {
        throw new AppError('Este espaço já possui 2 titulares', 409, 'COUPLE_ALREADY_FULL');
      }

      await CoupleUserModel.create(
        [
          {
            coupleId: invite.coupleId,
            userId,
            papel: 'titular',
            cotaPercentual: 50,
          },
        ],
        { session },
      );

      // Rebalanceia a cota padrão do titular criador de 100% para 50% ao formar o casal
      await CoupleUserModel.updateOne(
        { coupleId: invite.coupleId, userId: invite.createdByUserId, ativo: true },
        { $set: { cotaPercentual: 50 } },
        { session },
      );

      invite.status = 'aceito';
      invite.aceitoPorUserId = new mongoose.Types.ObjectId(userId);
      invite.aceitoEm = new Date();
      await invite.save({ session });

      joinedCoupleId = invite.coupleId.toString();
    });
  } finally {
    await session.endSession();
  }

  // Se o usuário que aceitou o convite possuía um espaço solo vazio, arquiva-o para evitar confusão de 2 espaços
  const otherLinks = await CoupleUserModel.find({
    userId,
    ativo: true,
    coupleId: { $ne: joinedCoupleId },
  }).lean<Array<{ _id: mongoose.Types.ObjectId; coupleId: mongoose.Types.ObjectId }>>();

  for (const link of otherLinks) {
    const membersInOther = await CoupleUserModel.countDocuments({
      coupleId: link.coupleId,
      ativo: true,
    });
    if (membersInOther === 1) {
      const [hasAccounts, hasTx] = await Promise.all([
        AccountModel.exists({ coupleId: link.coupleId, ativa: true }),
        TransactionModel.exists({ coupleId: link.coupleId, deletedAt: { $exists: false } }),
      ]);
      if (!hasAccounts && !hasTx) {
        await CoupleUserModel.updateOne({ _id: link._id }, { $set: { ativo: false } });
        await CoupleModel.updateOne({ _id: link.coupleId }, { $set: { status: 'dissolvido' } });
      }
    }
  }

  await recordAudit({
    coupleId: joinedCoupleId,
    userId,
    entidade: 'Couple',
    entidadeId: joinedCoupleId,
    acao: 'invite_accept',
    ip: meta.ip,
    ua: meta.ua,
  });

  return getCoupleDetails(joinedCoupleId);
}
