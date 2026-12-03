import crypto from 'node:crypto';
import mongoose from 'mongoose';
import type {
  AddCommentInput,
  CreateTransactionInput,
  ImportTransactionsInput,
  ListTransactionsQuery,
} from '@duozelo/shared';
import { AppError } from '../../utils/appError.js';
import { buildVisibilityFilter } from '../../middlewares/tenantGuard.js';
import { AccountModel } from '../accounts/account.model.js';
import { CategoryModel } from '../categories/category.model.js';
import { InvoiceModel } from '../cards/invoice.model.js';
import { UserModel } from '../users/user.model.js';
import { TransactionModel } from './transaction.model.js';
import { recordAudit } from '../audit/audit.model.js';

function toCompetencia(date: Date): string {
  const year = date.getUTCFullYear();
  const month = String(date.getUTCMonth() + 1).padStart(2, '0');
  return `${year}-${month}`;
}

export function currentCompetencia(): string {
  return toCompetencia(new Date());
}

export async function createTransaction(
  coupleId: string,
  userId: string,
  input: CreateTransactionInput,
  meta: { ip?: string; ua?: string },
) {
  if (!mongoose.isValidObjectId(input.contaId)) {
    throw new AppError('Conta inválida', 400, 'INVALID_ACCOUNT_ID');
  }

  if (input.contaDestinoId && !mongoose.isValidObjectId(input.contaDestinoId)) {
    throw new AppError('Conta de destino inválida', 400, 'INVALID_DEST_ACCOUNT_ID');
  }

  if (input.categoriaId && !mongoose.isValidObjectId(input.categoriaId)) {
    throw new AppError('Categoria inválida', 400, 'INVALID_CATEGORY_ID');
  }

  const parsedDate = input.data ? new Date(input.data) : new Date();
  if (Number.isNaN(parsedDate.getTime())) {
    throw new AppError('Data inválida', 400, 'INVALID_DATE');
  }

  const competencia = toCompetencia(parsedDate);
  const session = await mongoose.startSession();
  let createdId = '';

  try {
    await session.withTransaction(async () => {
      const contaOrigem = await AccountModel.findOne({
        _id: input.contaId,
        coupleId,
        ativa: true,
      }).session(session);

      if (!contaOrigem) {
        throw new AppError('Conta não encontrada', 404, 'ACCOUNT_NOT_FOUND');
      }

      if (contaOrigem.visibilidade !== 'compartilhada' && contaOrigem.donoId.toString() !== userId) {
        throw new AppError('Sem permissão para lançar nesta conta', 403, 'FORBIDDEN_ACCOUNT');
      }

      let contaDestino = null;
      if (input.tipo === 'transferencia') {
        contaDestino = await AccountModel.findOne({
          _id: input.contaDestinoId,
          coupleId,
          ativa: true,
        }).session(session);

        if (!contaDestino) {
          throw new AppError('Conta de destino não encontrada', 404, 'DEST_ACCOUNT_NOT_FOUND');
        }
      }

      if (input.categoriaId) {
        const catExists = await CategoryModel.exists({
          _id: input.categoriaId,
          coupleId,
        }).session(session);
        if (!catExists) {
          throw new AppError('Categoria não encontrada', 404, 'CATEGORY_NOT_FOUND');
        }
      }

      // RN06: transações em contas privadas ou agregadas nunca expõem extrato ao parceiro
      const visibilidadeTx =
        contaOrigem.visibilidade === 'compartilhada' ? 'compartilhada' : 'privada';

      const [tx] = await TransactionModel.create(
        [
          {
            coupleId,
            contaId: contaOrigem._id,
            contaDestinoId: contaDestino?._id,
            autorId: userId,
            pagadorId: input.pagadorId && mongoose.isValidObjectId(input.pagadorId)
              ? input.pagadorId
              : userId,
            tipo: input.tipo,
            escopo: input.tipo === 'transferencia' ? 'comum' : input.escopo,
            valor: input.valor,
            data: parsedDate,
            competencia,
            categoriaId: input.categoriaId,
            descricao: input.descricao ?? '',
            visibilidade: visibilidadeTx,
          },
        ],
        { session },
      );

      if (input.tipo === 'despesa') {
        await AccountModel.updateOne(
          { _id: contaOrigem._id },
          { $inc: { saldoAtual: -input.valor } },
          { session },
        );
      } else if (input.tipo === 'receita') {
        await AccountModel.updateOne(
          { _id: contaOrigem._id },
          { $inc: { saldoAtual: input.valor } },
          { session },
        );
      } else if (input.tipo === 'transferencia' && contaDestino) {
        await AccountModel.updateOne(
          { _id: contaOrigem._id },
          { $inc: { saldoAtual: -input.valor } },
          { session },
        );
        await AccountModel.updateOne(
          { _id: contaDestino._id },
          { $inc: { saldoAtual: input.valor } },
          { session },
        );
      }

      createdId = tx._id.toString();
    });
  } finally {
    await session.endSession();
  }

  await recordAudit({
    coupleId,
    userId,
    entidade: 'Transaction',
    entidadeId: createdId,
    acao: 'create',
    diff: { tipo: input.tipo, valor: input.valor, escopo: input.escopo, competencia },
    ip: meta.ip,
    ua: meta.ua,
  });

  return { id: createdId, competencia };
}

interface PopulatedTx {
  _id: mongoose.Types.ObjectId;
  tipo: 'receita' | 'despesa' | 'transferencia';
  escopo: 'comum' | 'individual' | 'reembolso';
  valor: number;
  data: Date;
  competencia: string;
  descricao: string;
  visibilidade: string;
  contaId: { _id: mongoose.Types.ObjectId; nome: string } | null;
  contaDestinoId?: { _id: mongoose.Types.ObjectId; nome: string } | null;
  categoriaId?: { _id: mongoose.Types.ObjectId; nome: string; icone: string } | null;
  autorId: { _id: mongoose.Types.ObjectId; nome: string } | null;
  comentarios?: Array<{
    _id: mongoose.Types.ObjectId;
    autorNome: string;
    texto: string;
    emoji?: string;
    createdAt: Date;
  }>;
}

export async function listTransactions(
  coupleId: string,
  userId: string,
  query: ListTransactionsQuery,
) {
  const competencia = query.competencia || currentCompetencia();

  const filter: Record<string, unknown> = {
    ...buildVisibilityFilter(coupleId, userId),
    competencia,
  };

  if (query.tipo) filter.tipo = query.tipo;
  if (query.escopo) filter.escopo = query.escopo;
  if (query.contaId && mongoose.isValidObjectId(query.contaId)) {
    filter.contaId = query.contaId;
  }

  const txs = await TransactionModel.find(filter)
    .populate('contaId', 'nome')
    .populate('contaDestinoId', 'nome')
    .populate('categoriaId', 'nome icone')
    .populate('autorId', 'nome')
    .sort({ data: -1, createdAt: -1 })
    .lean<PopulatedTx[]>();

  let totalReceitas = 0;
  let totalDespesas = 0;

  // RN02: transferências não contam como receita nem despesa
  const items = txs.map((tx) => {
    if (tx.tipo === 'receita') totalReceitas += tx.valor;
    if (tx.tipo === 'despesa') totalDespesas += tx.valor;

    return {
      id: tx._id.toString(),
      tipo: tx.tipo,
      escopo: tx.escopo,
      valor: tx.valor,
      data: tx.data,
      competencia: tx.competencia,
      descricao: tx.descricao,
      visibilidade: tx.visibilidade,
      conta: tx.contaId ? { id: tx.contaId._id.toString(), nome: tx.contaId.nome } : null,
      contaDestino: tx.contaDestinoId
        ? { id: tx.contaDestinoId._id.toString(), nome: tx.contaDestinoId.nome }
        : null,
      categoria: tx.categoriaId
        ? {
            id: tx.categoriaId._id.toString(),
            nome: tx.categoriaId.nome,
            icone: tx.categoriaId.icone,
          }
        : null,
      autor: tx.autorId ? { id: tx.autorId._id.toString(), nome: tx.autorId.nome } : null,
      comentarios: (tx.comentarios ?? []).map((c) => ({
        id: c._id.toString(),
        autorNome: c.autorNome,
        texto: c.texto,
        emoji: c.emoji ?? null,
        createdAt: c.createdAt,
      })),
      podeExcluir: tx.visibilidade === 'compartilhada' || tx.autorId?._id.toString() === userId,
    };
  });

  return {
    competencia,
    resumo: {
      receitas: totalReceitas,
      despesas: totalDespesas,
      balanco: totalReceitas - totalDespesas,
    },
    transacoes: items,
  };
}

export async function deleteTransaction(
  coupleId: string,
  transactionId: string,
  userId: string,
  meta: { ip?: string; ua?: string },
) {
  if (!mongoose.isValidObjectId(transactionId)) {
    throw new AppError('ID de transação inválido', 400, 'INVALID_TRANSACTION_ID');
  }

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      const tx = await TransactionModel.findOne({
        _id: transactionId,
        coupleId,
        deletedAt: { $exists: false },
      }).session(session);

      if (!tx) {
        throw new AppError('Lançamento não encontrado', 404, 'TRANSACTION_NOT_FOUND');
      }

      if (tx.visibilidade !== 'compartilhada' && tx.autorId.toString() !== userId) {
        throw new AppError('Sem permissão para excluir este lançamento', 403, 'FORBIDDEN_TX');
      }

      // RN01: exclusão lógica + estorno atômico do saldo (conta ou fatura)
      tx.deletedAt = new Date();
      await tx.save({ session });

      if (tx.faturaId) {
        await InvoiceModel.updateOne(
          { _id: tx.faturaId },
          { $inc: { valor: -tx.valor } },
          { session },
        );
      } else if (tx.tipo === 'despesa' && tx.contaId) {
        await AccountModel.updateOne(
          { _id: tx.contaId },
          { $inc: { saldoAtual: tx.valor } },
          { session },
        );
      } else if (tx.tipo === 'receita' && tx.contaId) {
        await AccountModel.updateOne(
          { _id: tx.contaId },
          { $inc: { saldoAtual: -tx.valor } },
          { session },
        );
      } else if (tx.tipo === 'transferencia' && tx.contaId && tx.contaDestinoId) {
        await AccountModel.updateOne(
          { _id: tx.contaId },
          { $inc: { saldoAtual: tx.valor } },
          { session },
        );
        await AccountModel.updateOne(
          { _id: tx.contaDestinoId },
          { $inc: { saldoAtual: -tx.valor } },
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
    entidade: 'Transaction',
    entidadeId: transactionId,
    acao: 'delete',
    ip: meta.ip,
    ua: meta.ua,
  });
}

/**
 * Importação em lote (CSV — RF21) com detecção automática de duplicatas via hash determinístico.
 */
export async function importTransactionsBatch(
  coupleId: string,
  userId: string,
  input: ImportTransactionsInput,
  meta: { ip?: string; ua?: string },
) {
  if (!mongoose.isValidObjectId(input.contaId)) {
    throw new AppError('Conta inválida', 400, 'INVALID_ACCOUNT_ID');
  }

  const conta = await AccountModel.findOne({
    _id: input.contaId,
    coupleId,
    ativa: true,
  }).lean<{ _id: mongoose.Types.ObjectId; donoId: mongoose.Types.ObjectId; visibilidade: string } | null>();

  if (!conta) {
    throw new AppError('Conta não encontrada', 404, 'ACCOUNT_NOT_FOUND');
  }

  if (conta.visibilidade !== 'compartilhada' && conta.donoId.toString() !== userId) {
    throw new AppError('Sem permissão para importar nesta conta', 403, 'FORBIDDEN_ACCOUNT');
  }

  const visibilidadeTx = conta.visibilidade === 'compartilhada' ? 'compartilhada' : 'privada';

  const candidates = input.itens.map((item) => {
    const hash = crypto
      .createHash('sha256')
      .update(
        `${coupleId}|${input.contaId}|${item.data}|${item.tipo}|${item.valor}|${item.descricao.toLowerCase()}`,
      )
      .digest('hex');

    return {
      ...item,
      importHash: hash,
      competencia: item.data.slice(0, 7),
    };
  });

  const existingHashes = new Set(
    (
      await TransactionModel.find({
        coupleId,
        importHash: { $in: candidates.map((c) => c.importHash) },
        deletedAt: { $exists: false },
      })
        .select('importHash')
        .lean<Array<{ importHash: string }>>()
    ).map((d) => d.importHash),
  );

  // Também remove duplicatas dentro do próprio arquivo CSV
  const seenInBatch = new Set<string>();
  const novos = candidates.filter((c) => {
    if (existingHashes.has(c.importHash) || seenInBatch.has(c.importHash)) return false;
    seenInBatch.add(c.importHash);
    return true;
  });

  const duplicados = candidates.length - novos.length;

  if (novos.length === 0) {
    return { importados: 0, duplicadosIgnorados: duplicados };
  }

  const deltaSaldo = novos.reduce(
    (sum, item) => sum + (item.tipo === 'receita' ? item.valor : -item.valor),
    0,
  );

  const session = await mongoose.startSession();
  try {
    await session.withTransaction(async () => {
      await TransactionModel.insertMany(
        novos.map((item) => ({
          coupleId,
          contaId: conta._id,
          autorId: userId,
          pagadorId: userId,
          tipo: item.tipo,
          escopo: input.escopoPadrao,
          valor: item.valor,
          data: new Date(`${item.data}T12:00:00Z`),
          competencia: item.competencia,
          categoriaId:
            item.categoriaId && mongoose.isValidObjectId(item.categoriaId)
              ? item.categoriaId
              : undefined,
          descricao: item.descricao,
          importHash: item.importHash,
          visibilidade: visibilidadeTx,
        })),
        { session },
      );

      await AccountModel.updateOne(
        { _id: conta._id },
        { $inc: { saldoAtual: deltaSaldo } },
        { session },
      );
    });
  } finally {
    await session.endSession();
  }

  await recordAudit({
    coupleId,
    userId,
    entidade: 'Transaction',
    entidadeId: conta._id.toString(),
    acao: 'create',
    diff: { importacaoCsv: true, importados: novos.length, duplicadosIgnorados: duplicados },
    ip: meta.ip,
    ua: meta.ua,
  });

  return { importados: novos.length, duplicadosIgnorados: duplicados };
}

export async function addTransactionComment(
  coupleId: string,
  transactionId: string,
  userId: string,
  input: AddCommentInput,
) {
  if (!mongoose.isValidObjectId(transactionId)) {
    throw new AppError('ID de lançamento inválido', 400, 'INVALID_TRANSACTION_ID');
  }

  const user = await UserModel.findById(userId).select('nome').lean<{ nome: string } | null>();
  const autorNome = user?.nome ?? 'Titular';

  const updated = await TransactionModel.findOneAndUpdate(
    {
      _id: transactionId,
      ...buildVisibilityFilter(coupleId, userId),
    },
    {
      $push: {
        comentarios: {
          autorId: userId,
          autorNome,
          texto: input.texto,
          emoji: input.emoji,
          createdAt: new Date(),
        },
      },
    },
    { new: true },
  );

  if (!updated) {
    throw new AppError('Lançamento não encontrado', 404, 'TRANSACTION_NOT_FOUND');
  }

  return { ok: true };
}
