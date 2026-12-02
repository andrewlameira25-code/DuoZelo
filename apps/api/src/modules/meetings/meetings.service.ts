import mongoose from 'mongoose';
import {
  formatarBRL,
  type SaveMeetingInput,
  type UpdateAgreementInput,
} from '@duozelo/shared';
import { AppError } from '../../utils/appError.js';
import { CoupleModel } from '../couples/couple.model.js';
import { CoupleUserModel } from '../couples/coupleUser.model.js';
import { MeetingModel } from './meeting.model.js';
import { listTransactions, currentCompetencia } from '../transactions/transactions.service.js';
import { listBudgets } from '../budgets/budgets.service.js';
import { listGoals } from '../goals/goals.service.js';
import { recordAudit } from '../audit/audit.model.js';

export async function getAgreement(coupleId: string) {
  const couple = await CoupleModel.findById(coupleId).lean<{
    acordo?: {
      tetoConsultaPrevia?: number;
      valorLivreIndividual?: number;
      diaReuniaoMensal?: number;
      regraDividas?: string;
      compromissoTexto?: string;
      assinadoPorUserIds?: mongoose.Types.ObjectId[];
    };
  } | null>();

  if (!couple) {
    throw new AppError('Espaço não encontrado', 404, 'COUPLE_NOT_FOUND');
  }

  const titulares = await CoupleUserModel.find({ coupleId, papel: 'titular', ativo: true })
    .populate('userId', 'nome')
    .lean<Array<{ userId: { _id: mongoose.Types.ObjectId; nome: string } }>>();

  const assinados = new Set(
    (couple.acordo?.assinadoPorUserIds ?? []).map((id) => id.toString()),
  );

  return {
    tetoConsultaPrevia: couple.acordo?.tetoConsultaPrevia ?? 30000,
    valorLivreIndividual: couple.acordo?.valorLivreIndividual ?? 0,
    diaReuniaoMensal: couple.acordo?.diaReuniaoMensal ?? 1,
    regraDividas:
      couple.acordo?.regraDividas ??
      'Nunca pagar o mínimo do cartão; priorizar quitação de juros altos.',
    compromissoTexto:
      couple.acordo?.compromissoTexto ??
      'Conversar sobre dinheiro com transparência, respeito e foco em soluções.',
    assinaturas: titulares.map((t) => ({
      userId: t.userId._id.toString(),
      nome: t.userId.nome,
      assinado: assinados.has(t.userId._id.toString()),
    })),
  };
}

export async function updateAgreement(
  coupleId: string,
  userId: string,
  input: UpdateAgreementInput,
  meta: { ip?: string; ua?: string },
) {
  const $set: Record<string, unknown> = {
    // Ao alterar cláusulas do acordo, exige nova assinatura de ambos
    'acordo.assinadoPorUserIds': [new mongoose.Types.ObjectId(userId)],
  };
  if (input.tetoConsultaPrevia !== undefined) {
    $set['acordo.tetoConsultaPrevia'] = input.tetoConsultaPrevia;
  }
  if (input.valorLivreIndividual !== undefined) {
    $set['acordo.valorLivreIndividual'] = input.valorLivreIndividual;
  }
  if (input.diaReuniaoMensal !== undefined) {
    $set['acordo.diaReuniaoMensal'] = input.diaReuniaoMensal;
  }
  if (input.regraDividas !== undefined) {
    $set['acordo.regraDividas'] = input.regraDividas;
  }
  if (input.compromissoTexto !== undefined) {
    $set['acordo.compromissoTexto'] = input.compromissoTexto;
  }

  await CoupleModel.updateOne({ _id: coupleId }, { $set });

  await recordAudit({
    coupleId,
    userId,
    entidade: 'Couple',
    entidadeId: coupleId,
    acao: 'update',
    diff: { acordoAtualizado: true },
    ip: meta.ip,
    ua: meta.ua,
  });

  return getAgreement(coupleId);
}

export async function signAgreement(coupleId: string, userId: string) {
  await CoupleModel.updateOne(
    { _id: coupleId },
    { $addToSet: { 'acordo.assinadoPorUserIds': new mongoose.Types.ObjectId(userId) } },
  );
  return getAgreement(coupleId);
}

/**
 * Gera pauta automática da Reunião Financeira Mensal:
 * 3 Vitórias, 2 Alertas, 1 Decisão sugerida (RF59 + RF62 Modo Sem Briga).
 */
export async function generateMonthlyAgenda(
  coupleId: string,
  userId: string,
  competenciaParam?: string,
) {
  const competencia =
    competenciaParam && /^\d{4}-\d{2}$/.test(competenciaParam)
      ? competenciaParam
      : currentCompetencia();

  const [txs, budgets, goals] = await Promise.all([
    listTransactions(coupleId, userId, { competencia }),
    listBudgets(coupleId, userId, competencia),
    listGoals(coupleId),
  ]);

  const vitorias: string[] = [];
  const alertas: string[] = [];

  if (txs.resumo.balanco > 0) {
    vitorias.push(`O mês fechou no azul com saldo positivo de ${formatarBRL(txs.resumo.balanco)}.`);
  } else if (txs.resumo.balanco < 0) {
    alertas.push(
      `As despesas superaram as receitas em ${formatarBRL(Math.abs(txs.resumo.balanco))} — vale revisar prioridades juntos.`,
    );
  }

  const orcamentosVerdes = budgets.orcamentos.filter((b) => b.percentual < 80);
  const orcamentosEstourados = budgets.orcamentos.filter((b) => b.percentual >= 100);

  if (orcamentosVerdes.length > 0) {
    vitorias.push(
      `${orcamentosVerdes.length} categoria(s) permaneceram confortavelmente dentro do teto combinado.`,
    );
  }
  if (orcamentosEstourados.length > 0) {
    alertas.push(
      `Categorias acima do teto: ${orcamentosEstourados.map((o) => o.categoriaNome).join(', ')}.`,
    );
  }

  const metasComProgresso = goals.filter((g) => g.totalAcumulado > 0);
  if (metasComProgresso.length > 0) {
    vitorias.push(
      `${metasComProgresso.length} meta(s) do casal já possuem aportes acumulados.`,
    );
  }

  while (vitorias.length < 3) {
    const fallbacks = [
      'Vocês mantiveram o hábito de registrar e acompanhar as finanças com transparência.',
      'O espaço compartilhado está ativo e organizado sem depender de planilhas soltas.',
      'Mais um mês planejando o futuro juntos no Modo Sem Briga.',
    ];
    vitorias.push(fallbacks[vitorias.length] ?? fallbacks[0]);
  }

  if (alertas.length === 0) {
    alertas.push('Nenhum alerta crítico detectado neste mês — ótimo momento para reforçar metas.');
  }
  if (alertas.length < 2) {
    alertas.push('Confirmar se há despesas sazonais no próximo mês (IPTU, seguros, presentes).');
  }

  const decisaoSugerida =
    orcamentosEstourados.length > 0
      ? `Reajustar teto ou estratégia para ${orcamentosEstourados[0].categoriaNome} no próximo mês.`
      : 'Definir o valor do aporte conjunto nas metas prioritárias para o próximo mês.';

  return {
    competencia,
    vitorias: vitorias.slice(0, 3),
    alertas: alertas.slice(0, 2),
    decisaoSugerida,
  };
}

export async function saveMeetingMinute(
  coupleId: string,
  userId: string,
  input: SaveMeetingInput,
) {
  const agenda = await generateMonthlyAgenda(coupleId, userId, input.competencia);

  const saved = await MeetingModel.findOneAndUpdate(
    { coupleId, competencia: input.competencia },
    {
      $set: {
        vitorias: agenda.vitorias,
        alertas: agenda.alertas,
        decisaoPrincipal: input.decisaoPrincipal,
        notas: input.notas ?? '',
        criadoPorUserId: userId,
      },
    },
    { upsert: true, new: true },
  );

  return {
    id: saved._id.toString(),
    competencia: saved.competencia,
    decisaoPrincipal: saved.decisaoPrincipal,
  };
}

export async function listMeetings(coupleId: string) {
  const meetings = await MeetingModel.find({ coupleId })
    .sort({ competencia: -1 })
    .limit(12)
    .lean<
      Array<{
        _id: mongoose.Types.ObjectId;
        competencia: string;
        vitorias: string[];
        alertas: string[];
        decisaoPrincipal: string;
        notas: string;
        updatedAt: Date;
      }>
    >();

  return meetings.map((m) => ({
    id: m._id.toString(),
    competencia: m.competencia,
    vitorias: m.vitorias,
    alertas: m.alertas,
    decisaoPrincipal: m.decisaoPrincipal,
    notas: m.notas,
    updatedAt: m.updatedAt,
  }));
}
