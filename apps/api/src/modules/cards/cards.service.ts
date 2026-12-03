import mongoose from 'mongoose';
import {
  calcularCompetenciaFatura,
  calcularDataVencimento,
  dividirParcelasCentavos,
  type CreateCardInput,
  type CreateCardPurchaseInput,
  type PayInvoiceInput,
} from '@duozelo/shared';
import { AppError } from '../../utils/appError.js';
import { CardModel } from './card.model.js';
import { InvoiceModel } from './invoice.model.js';
import { AccountModel } from '../accounts/account.model.js';
import { TransactionModel } from '../transactions/transaction.model.js';
import { recordAudit } from '../audit/audit.model.js';
import { currentCompetencia } from '../transactions/transactions.service.js';
import { evaluateCouplePlan, FREE_PLAN_LIMITS } from '../billing/planGuard.js';

export async function listCardsWithInvoices(
  coupleId: string,
  userId: string,
  competenciaParam?: string,
) {
  const competencia =
    competenciaParam && /^\d{4}-\d{2}$/.test(competenciaParam)
      ? competenciaParam
      : currentCompetencia();

  const cards = await CardModel.find({
    coupleId,
    ativo: true,
    $or: [{ visibilidade: { $in: ['compartilhada', 'agregada'] } }, { donoId: userId }],
  })
    .populate('donoId', 'nome')
    .sort({ createdAt: 1 })
    .lean<
      Array<{
        _id: mongoose.Types.ObjectId;
        nome: string;
        bandeira: string;
        ultimosDigitos?: string;
        limite: number;
        diaFechamento: number;
        diaVencimento: number;
        visibilidade: string;
        donoId: { _id: mongoose.Types.ObjectId; nome: string };
      }>
    >();

  const cardIds = cards.map((c) => c._id);

  // Todas as faturas não pagas determinam o limite comprometido atual
  const openInvoices = await InvoiceModel.find({
    coupleId,
    cardId: { $in: cardIds },
    status: { $ne: 'paga' },
  }).lean<
    Array<{
      _id: mongoose.Types.ObjectId;
      cardId: mongoose.Types.ObjectId;
      competencia: string;
      valor: number;
      status: string;
      vencimento: Date;
    }>
  >();

  const monthInvoices = await InvoiceModel.find({
    coupleId,
    cardId: { $in: cardIds },
    competencia,
  }).lean<
    Array<{
      _id: mongoose.Types.ObjectId;
      cardId: mongoose.Types.ObjectId;
      competencia: string;
      valor: number;
      status: string;
      vencimento: Date;
      pagaEm?: Date;
    }>
  >();

  const monthInvoiceIds = monthInvoices.map((inv) => inv._id);
  const invoiceItemsRaw =
    monthInvoiceIds.length > 0
      ? await TransactionModel.find({
          coupleId,
          faturaId: { $in: monthInvoiceIds },
          deletedAt: { $exists: false },
          $or: [{ visibilidade: 'compartilhada' }, { autorId: userId }],
        })
          .select('faturaId descricao valor data parcelaN parcelaTotal')
          .sort({ data: -1 })
          .lean<
            Array<{
              _id: mongoose.Types.ObjectId;
              faturaId: mongoose.Types.ObjectId;
              descricao: string;
              valor: number;
              data: Date;
              parcelaN?: number;
              parcelaTotal?: number;
            }>
          >()
      : [];

  return {
    competencia,
    cartoes: cards.map((c) => {
      const cid = c._id.toString();
      const limiteUsado = openInvoices
        .filter((inv) => inv.cardId.toString() === cid)
        .reduce((s, inv) => s + inv.valor, 0);
      const faturaAtual = monthInvoices.find((inv) => inv.cardId.toString() === cid);
      const itensFatura = faturaAtual
        ? invoiceItemsRaw
            .filter((it) => it.faturaId.toString() === faturaAtual._id.toString())
            .map((it) => ({
              id: it._id.toString(),
              descricao: it.descricao,
              valor: it.valor,
              data: it.data.toISOString().slice(0, 10),
              parcelaN: it.parcelaN ?? 1,
              parcelaTotal: it.parcelaTotal ?? 1,
            }))
        : [];

      return {
        id: cid,
        nome: c.nome,
        bandeira: c.bandeira,
        ultimosDigitos: c.ultimosDigitos ?? null,
        limite: c.limite,
        limiteUsado,
        limiteDisponivel: Math.max(0, c.limite - limiteUsado),
        diaFechamento: c.diaFechamento,
        diaVencimento: c.diaVencimento,
        visibilidade: c.visibilidade,
        donoNome: c.donoId.nome,
        isOwner: c.donoId._id.toString() === userId,
        faturaMes: faturaAtual
          ? {
              id: faturaAtual._id.toString(),
              competencia: faturaAtual.competencia,
              valor: faturaAtual.valor,
              status: faturaAtual.status,
              vencimento: faturaAtual.vencimento.toISOString().slice(0, 10),
              pagaEm: faturaAtual.pagaEm ?? null,
              itens: itensFatura,
            }
          : null,
      };
    }),
  };
}

export async function createCard(
  coupleId: string,
  userId: string,
  input: CreateCardInput,
  meta: { ip?: string; ua?: string },
) {
  const plan = await evaluateCouplePlan(coupleId);
  if (!plan.isPremiumAccess) {
    const activeCards = await CardModel.countDocuments({ coupleId, ativo: true });
    if (activeCards >= FREE_PLAN_LIMITS.maxCards) {
      throw new AppError(
        `O Plano Free permite até ${FREE_PLAN_LIMITS.maxCards} cartão de crédito. Ative o Casal Premium para cartões ilimitados.`,
        402,
        'PREMIUM_REQUIRED',
      );
    }
  }

  const created = await CardModel.create({
    coupleId,
    donoId: userId,
    nome: input.nome,
    bandeira: input.bandeira,
    ultimosDigitos: input.ultimosDigitos || undefined,
    limite: input.limite,
    diaFechamento: input.diaFechamento,
    diaVencimento: input.diaVencimento,
    visibilidade: input.visibilidade,
  });

  await recordAudit({
    coupleId,
    userId,
    entidade: 'Card',
    entidadeId: created._id.toString(),
    acao: 'create',
    diff: { nome: input.nome, limite: input.limite },
    ip: meta.ip,
    ua: meta.ua,
  });

  return { id: created._id.toString() };
}

export async function archiveCard(coupleId: string, cardId: string, userId: string) {
  if (!mongoose.isValidObjectId(cardId)) {
    throw new AppError('Cartão inválido', 400, 'INVALID_CARD_ID');
  }
  const card = await CardModel.findOne({ _id: cardId, coupleId, ativo: true });
  if (!card) throw new AppError('Cartão não encontrado', 404, 'CARD_NOT_FOUND');
  if (card.donoId.toString() !== userId) {
    throw new AppError('Apenas o dono pode remover este cartão', 403, 'FORBIDDEN_CARD');
  }
  card.ativo = false;
  await card.save();
}

/**
 * Registra compra no crédito (à vista ou parcelada em 2..48x) em transação ACID.
 * RN03: não debita saldo de conta no ato — impacta as faturas das competências corretas.
 */
export async function createCardPurchase(
  coupleId: string,
  cardId: string,
  userId: string,
  input: CreateCardPurchaseInput,
  meta: { ip?: string; ua?: string },
) {
  if (!mongoose.isValidObjectId(cardId)) {
    throw new AppError('Cartão inválido', 400, 'INVALID_CARD_ID');
  }

  const card = await CardModel.findOne({ _id: cardId, coupleId, ativo: true }).lean<{
    _id: mongoose.Types.ObjectId;
    donoId: mongoose.Types.ObjectId;
    diaFechamento: number;
    diaVencimento: number;
    visibilidade: string;
  } | null>();

  if (!card) {
    throw new AppError('Cartão não encontrado', 404, 'CARD_NOT_FOUND');
  }

  if (card.visibilidade !== 'compartilhada' && card.donoId.toString() !== userId) {
    throw new AppError('Sem permissão para lançar neste cartão', 403, 'FORBIDDEN_CARD');
  }

  const purchaseDate = input.data ? new Date(`${input.data}T12:00:00Z`) : new Date();
  const parcelasValores = dividirParcelasCentavos(input.valorTotal, input.parcelas);
  const visibilidadeTx = card.visibilidade === 'compartilhada' ? 'compartilhada' : 'privada';
  const pagadorId =
    input.pagadorId && mongoose.isValidObjectId(input.pagadorId) ? input.pagadorId : userId;

  const session = await mongoose.startSession();
  const competenciasGeradas: string[] = [];

  try {
    await session.withTransaction(async () => {
      for (let i = 0; i < parcelasValores.length; i += 1) {
        const valorParcela = parcelasValores[i];
        const comp = calcularCompetenciaFatura(purchaseDate, card.diaFechamento, i);
        const vencimento = calcularDataVencimento(comp, card.diaVencimento);
        competenciasGeradas.push(comp);

        const invoice = await InvoiceModel.findOneAndUpdate(
          { cardId: card._id, competencia: comp },
          {
            $setOnInsert: {
              coupleId,
              cardId: card._id,
              competencia: comp,
              status: 'aberta',
              vencimento,
            },
            $inc: { valor: valorParcela },
          },
          { upsert: true, new: true, session },
        );

        const sufixo =
          parcelasValores.length > 1 ? ` (${i + 1}/${parcelasValores.length})` : '';

        await TransactionModel.create(
          [
            {
              coupleId,
              cartaoId: card._id,
              faturaId: invoice._id,
              autorId: userId,
              pagadorId,
              tipo: 'despesa',
              escopo: input.escopo,
              valor: valorParcela,
              data: i === 0 ? purchaseDate : vencimento,
              competencia: comp,
              categoriaId:
                input.categoriaId && mongoose.isValidObjectId(input.categoriaId)
                  ? input.categoriaId
                  : undefined,
              descricao: `${input.descricao}${sufixo}`,
              parcelaN: i + 1,
              parcelaTotal: parcelasValores.length,
              visibilidade: visibilidadeTx,
            },
          ],
          { session },
        );
      }
    });
  } finally {
    await session.endSession();
  }

  await recordAudit({
    coupleId,
    userId,
    entidade: 'CardPurchase',
    entidadeId: cardId,
    acao: 'create',
    diff: {
      descricao: input.descricao,
      valorTotal: input.valorTotal,
      parcelas: input.parcelas,
    },
    ip: meta.ip,
    ua: meta.ua,
  });

  return {
    parcelasGeradas: parcelasValores.length,
    competencias: competenciasGeradas,
  };
}

/**
 * Conciliação de fatura (RF27): marca fatura como paga e debita conta bancária em ACID.
 */
export async function payInvoice(
  coupleId: string,
  invoiceId: string,
  userId: string,
  input: PayInvoiceInput,
  meta: { ip?: string; ua?: string },
) {
  if (!mongoose.isValidObjectId(invoiceId) || !mongoose.isValidObjectId(input.contaId)) {
    throw new AppError('Identificador inválido', 400, 'INVALID_ID');
  }

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const invoice = await InvoiceModel.findOne({ _id: invoiceId, coupleId }).session(session);
      if (!invoice) {
        throw new AppError('Fatura não encontrada', 404, 'INVOICE_NOT_FOUND');
      }
      if (invoice.status === 'paga') {
        throw new AppError('Esta fatura já foi paga', 409, 'INVOICE_ALREADY_PAID');
      }

      const conta = await AccountModel.findOne({
        _id: input.contaId,
        coupleId,
        ativa: true,
      }).session(session);
      if (!conta) {
        throw new AppError('Conta de pagamento não encontrada', 404, 'ACCOUNT_NOT_FOUND');
      }

      invoice.status = 'paga';
      invoice.pagaEm = new Date();
      invoice.contaPagamentoId = conta._id;
      await invoice.save({ session });

      await AccountModel.updateOne(
        { _id: conta._id },
        { $inc: { saldoAtual: -invoice.valor } },
        { session },
      );
    });
  } finally {
    await session.endSession();
  }

  await recordAudit({
    coupleId,
    userId,
    entidade: 'Invoice',
    entidadeId: invoiceId,
    acao: 'update',
    diff: { status: 'paga', contaId: input.contaId },
    ip: meta.ip,
    ua: meta.ua,
  });
}
