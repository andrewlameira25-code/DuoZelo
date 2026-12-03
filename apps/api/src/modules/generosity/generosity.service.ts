import mongoose from 'mongoose';
import type { CreateGenerosityInput } from '@duozelo/shared';
import { AppError } from '../../utils/appError.js';
import { GenerosityModel } from './generosity.model.js';
import { currentCompetencia, listTransactions } from '../transactions/transactions.service.js';

const PRINCIPIOS_MORDOMIA = [
  {
    referencia: 'Provérbios 21:5',
    texto: 'Os planos bem elaborados levam à fartura; mas o apressado sempre acaba na miséria.',
  },
  {
    referencia: 'Lucas 14:28',
    texto: 'Pois qual de vocês, querendo construir uma torre, não se assenta primeiro para calcular a despesa?',
  },
  {
    referencia: '2 Coríntios 9:7',
    texto: 'Cada um dê conforme determinou em seu coração, não com pesar ou por obrigação, pois Deus ama quem dá com alegria.',
  },
  {
    referencia: 'Provérbios 3:9',
    texto: 'Honre o Senhor com todos os seus recursos e com os primeiros frutos de todas as suas plantações.',
  },
];

export async function listGenerosity(
  coupleId: string,
  userId: string,
  competenciaParam?: string,
) {
  const competencia =
    competenciaParam && /^\d{4}-\d{2}$/.test(competenciaParam)
      ? competenciaParam
      : currentCompetencia();

  const [registros, txRes] = await Promise.all([
    GenerosityModel.find({ coupleId, competencia })
      .populate('autorId', 'nome')
      .sort({ data: -1 })
      .lean<
        Array<{
          _id: mongoose.Types.ObjectId;
          tipo: 'dizimo' | 'oferta' | 'doacao';
          valor: number;
          destino: string;
          data: Date;
          observacao: string;
          autorId?: { nome: string } | null;
        }>
      >(),
    listTransactions(coupleId, userId, { competencia }),
  ]);

  const totalMes = registros.reduce((s, r) => s + r.valor, 0);
  const receitasMes = txRes.resumo.receitas;
  const sugestaoDizimo10 = Math.round(receitasMes * 0.1);
  const monthIdx = Number(competencia.split('-')[1] ?? 1) % PRINCIPIOS_MORDOMIA.length;

  return {
    competencia,
    totalMes,
    receitasMes,
    sugestaoDizimo10,
    principioDoMes: PRINCIPIOS_MORDOMIA[monthIdx],
    registros: registros.map((r) => ({
      id: r._id.toString(),
      tipo: r.tipo,
      valor: r.valor,
      destino: r.destino,
      data: r.data.toISOString().slice(0, 10),
      observacao: r.observacao,
      autorNome: r.autorId?.nome ?? 'Titular',
    })),
  };
}

export async function createGenerosity(
  coupleId: string,
  userId: string,
  input: CreateGenerosityInput,
) {
  const parsedDate = input.data ? new Date(`${input.data}T12:00:00Z`) : new Date();
  const competencia = parsedDate.toISOString().slice(0, 7);

  const created = await GenerosityModel.create({
    coupleId,
    autorId: userId,
    tipo: input.tipo,
    valor: input.valor,
    destino: input.destino,
    data: parsedDate,
    competencia,
    observacao: input.observacao ?? '',
  });

  return { id: created._id.toString() };
}

export async function deleteGenerosity(coupleId: string, id: string) {
  if (!mongoose.isValidObjectId(id)) {
    throw new AppError('ID inválido', 400, 'INVALID_ID');
  }
  await GenerosityModel.deleteOne({ _id: id, coupleId });
}
