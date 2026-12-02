import mongoose from 'mongoose';
import { formatarBRL } from '@duozelo/shared';
import { NotificationModel } from './notification.model.js';
import { listBudgets } from '../budgets/budgets.service.js';
import { listGoals } from '../goals/goals.service.js';
import { CoupleModel } from '../couples/couple.model.js';
import { TransactionModel } from '../transactions/transaction.model.js';
import { currentCompetencia } from '../transactions/transactions.service.js';

async function emitIdempotentAlert(params: {
  userId: string;
  coupleId: string;
  tipo: string;
  severidade: 'info' | 'positiva' | 'atencao' | 'critica';
  titulo: string;
  corpo: string;
  idempotencyKey: string;
}) {
  await NotificationModel.updateOne(
    { idempotencyKey: params.idempotencyKey },
    {
      $setOnInsert: {
        userId: params.userId,
        coupleId: params.coupleId,
        tipo: params.tipo,
        severidade: params.severidade,
        titulo: params.titulo,
        corpo: params.corpo,
        idempotencyKey: params.idempotencyKey,
      },
    },
    { upsert: true },
  );
}

/**
 * Avalia regras inteligentes de alerta (idempotentes e não acusatórias — RN-N5 / RN-N6).
 */
export async function evaluateCoupleAlerts(coupleId: string, userId: string): Promise<void> {
  const competencia = currentCompetencia();

  const [budgetsRes, goals, couple] = await Promise.all([
    listBudgets(coupleId, userId, competencia),
    listGoals(coupleId),
    CoupleModel.findById(coupleId).lean<{
      acordo?: { tetoConsultaPrevia?: number };
    } | null>(),
  ]);

  // 1. Alertas de orçamento em 80% e 100% (RF34 — linguagem neutra)
  for (const b of budgetsRes.orcamentos) {
    if (b.percentual >= 100) {
      await emitIdempotentAlert({
        userId,
        coupleId,
        tipo: 'ORCAMENTO_100',
        severidade: 'critica',
        titulo: `Orçamento de ${b.categoriaNome} atingiu 100%`,
        corpo: `O teto combinado de ${formatarBRL(b.teto)} para ${b.categoriaNome} em ${competencia} foi atingido. Vale revisar os próximos gastos juntos.`,
        idempotencyKey: `budget-100:${userId}:${coupleId}:${b.categoriaId}:${competencia}`,
      });
    } else if (b.percentual >= 80) {
      await emitIdempotentAlert({
        userId,
        coupleId,
        tipo: 'ORCAMENTO_80',
        severidade: 'atencao',
        titulo: `Orçamento de ${b.categoriaNome} em ${b.percentual}%`,
        corpo: `Restam ${formatarBRL(b.restante)} (~${formatarBRL(b.valorDiarioDisponivel)}/dia) nesta categoria.`,
        idempotencyKey: `budget-80:${userId}:${coupleId}:${b.categoriaId}:${competencia}`,
      });
    }
  }

  // 2. Alerta de compra comum acima do Teto de Consulta Prévia do Acordo (RF52)
  const tetoAcordo = couple?.acordo?.tetoConsultaPrevia ?? 30000;
  if (tetoAcordo > 0) {
    const comprasAltas = await TransactionModel.find({
      coupleId,
      competencia,
      tipo: 'despesa',
      escopo: 'comum',
      visibilidade: 'compartilhada',
      valor: { $gt: tetoAcordo },
      deletedAt: { $exists: false },
    })
      .select('_id valor descricao')
      .limit(5)
      .lean<Array<{ _id: mongoose.Types.ObjectId; valor: number; descricao: string }>>();

    for (const tx of comprasAltas) {
      await emitIdempotentAlert({
        userId,
        coupleId,
        tipo: 'ACIMA_TETO_ACORDO',
        severidade: 'atencao',
        titulo: `Lançamento acima do teto combinado (${formatarBRL(tx.valor)})`,
        corpo: `A despesa "${tx.descricao || 'Sem descrição'}" superou o teto de consulta prévia de ${formatarBRL(tetoAcordo)}.`,
        idempotencyKey: `acordo-teto:${userId}:${tx._id.toString()}`,
      });
    }
  }

  // 3. Alertas positivos de metas (50% e 100%)
  for (const g of goals) {
    if (g.percentual >= 100) {
      await emitIdempotentAlert({
        userId,
        coupleId,
        tipo: 'META_100',
        severidade: 'positiva',
        titulo: `Meta conquistada: ${g.nome}!`,
        corpo: `Vocês alcançaram ${formatarBRL(g.valorAlvo)} juntos. Hora de celebrar!`,
        idempotencyKey: `goal-100:${userId}:${g.id}`,
      });
    } else if (g.percentual >= 50) {
      await emitIdempotentAlert({
        userId,
        coupleId,
        tipo: 'META_50',
        severidade: 'positiva',
        titulo: `Metade do caminho em "${g.nome}"`,
        corpo: `Vocês já acumularam ${g.percentual}% (${formatarBRL(g.totalAcumulado)}). Continuem nesse ritmo!`,
        idempotencyKey: `goal-50:${userId}:${g.id}`,
      });
    }
  }
}

export async function listNotifications(coupleId: string, userId: string) {
  await evaluateCoupleAlerts(coupleId, userId);

  const items = await NotificationModel.find({ coupleId, userId })
    .sort({ createdAt: -1 })
    .limit(25)
    .lean<
      Array<{
        _id: mongoose.Types.ObjectId;
        tipo: string;
        severidade: string;
        titulo: string;
        corpo: string;
        lidaEm?: Date;
        createdAt: Date;
      }>
    >();

  const naoLidas = items.filter((n) => !n.lidaEm).length;

  return {
    naoLidas,
    notificacoes: items.map((n) => ({
      id: n._id.toString(),
      tipo: n.tipo,
      severidade: n.severidade,
      titulo: n.titulo,
      corpo: n.corpo,
      lida: Boolean(n.lidaEm),
      createdAt: n.createdAt,
    })),
  };
}

export async function markNotificationRead(
  coupleId: string,
  userId: string,
  notificationId: string,
) {
  if (!mongoose.isValidObjectId(notificationId)) return;
  await NotificationModel.updateOne(
    { _id: notificationId, coupleId, userId },
    { $set: { lidaEm: new Date() } },
  );
}

export async function markAllNotificationsRead(coupleId: string, userId: string) {
  await NotificationModel.updateMany(
    { coupleId, userId, lidaEm: { $exists: false } },
    { $set: { lidaEm: new Date() } },
  );
}
