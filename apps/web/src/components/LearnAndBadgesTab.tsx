'use client';

import { Award, BookOpen, CheckCircle2, Lock } from 'lucide-react';
import type {
  AgreementResponse,
  CoupleDetails,
  GoalItem,
  TransactionItem,
} from '@/lib/api';

interface LearnAndBadgesTabProps {
  couple: CoupleDetails;
  transactions: TransactionItem[];
  goals: GoalItem[];
  agreement: AgreementResponse | null;
  balancoMes: number;
}

const PILULAS_EDUCATIVAS = [
  {
    titulo: 'Reserva de Emergência (6 meses)',
    tempo: '2 min',
    resumo:
      'Calcule a média de gastos essenciais do casal (moradia, alimentação, saúde) e multiplique por 6. Mantenha em liquidez diária segura (Tesouro Selic ou CDB 100% CDI) — ela é o escudo anti-briga do relacionamento.',
  },
  {
    titulo: 'Por que 50/50 nem sempre é justo',
    tempo: '2 min',
    resumo:
      'Quando um ganha o dobro do outro, dividir 50/50 consome muito mais da renda de quem ganha menos. O modelo proporcional mantém o mesmo esforço relativo e preserva o valor livre individual igual para os dois.',
  },
  {
    titulo: 'A armadilha do mínimo do cartão',
    tempo: '2 min',
    resumo:
      'O rotativo do cartão brasileiro pode ultrapassar 12% ao mês (mais de 300% ao ano). Se a fatura apertar, corte gastos temporariamente ou renegocie em parcela fixa com juros menores — nunca pague apenas o mínimo.',
  },
  {
    titulo: 'A regra da Reunião Mensal de 20 min',
    tempo: '2 min',
    resumo:
      'Casais que falam de dinheiro uma vez por mês com agenda leve (3 vitórias, 2 alertas, 1 decisão) brigam drasticamente menos porque o assunto deixa de surgir apenas em momentos de crise.',
  },
];

export function LearnAndBadgesTab({
  couple,
  transactions,
  goals,
  agreement,
  balancoMes,
}: LearnAndBadgesTabProps) {
  const badges = [
    {
      titulo: 'Primeiro Passo',
      descricao: 'Registraram o primeiro lançamento no DuoZelo.',
      conquistado: transactions.length > 0,
    },
    {
      titulo: 'Casal Conectado',
      descricao: 'Ambos os titulares vinculados no mesmo espaço.',
      conquistado: !couple.modoSolo,
    },
    {
      titulo: 'Acordo Firmado',
      descricao: 'Acordo do Casal assinado digitalmente.',
      conquistado: Boolean(agreement?.assinaturas.some((a) => a.assinado)),
    },
    {
      titulo: 'Sonhadores',
      descricao: 'Criaram pelo menos 1 meta compartilhada.',
      conquistado: goals.length > 0,
    },
    {
      titulo: 'Mês no Azul',
      descricao: 'Fecharam o mês com receitas maiores que despesas.',
      conquistado: balancoMes > 0,
    },
  ];

  const totalConquistadas = badges.filter((b) => b.conquistado).length;

  return (
    <div className="space-y-6">
      <section className="rounded-2xl border border-sand-200 bg-white p-5 shadow-xs">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Award className="h-4 w-4 text-brand-700" />
            <h2 className="text-sm font-bold text-slate-900">
              {couple.modoSolo ? 'Minhas Conquistas' : 'Conquistas do Casal'} ({totalConquistadas}/{badges.length})
            </h2>
          </div>
          <span className="text-xs font-semibold text-brand-700">Gamificação Positiva</span>
        </div>

        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {badges.map((b) => (
            <div
              key={b.titulo}
              className={`rounded-xl border p-3.5 text-xs ${
                b.conquistado
                  ? 'border-brand-200 bg-brand-50/60'
                  : 'border-sand-200 bg-sand-50 opacity-70'
              }`}
            >
              <div className="flex items-center gap-1.5 font-bold text-slate-900">
                {b.conquistado ? (
                  <CheckCircle2 className="h-4 w-4 text-brand-700" />
                ) : (
                  <Lock className="h-3.5 w-3.5 text-slate-400" />
                )}
                {b.titulo}
              </div>
              <p className="mt-1 text-slate-600">{b.descricao}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="rounded-2xl border border-sand-200 bg-white p-5 shadow-xs">
        <div className="flex items-center gap-2">
          <BookOpen className="h-4 w-4 text-brand-700" />
          <h2 className="text-sm font-bold text-slate-900">
            Trilha Educativa Curta (Pílulas de 2 min)
          </h2>
        </div>

        <div className="mt-4 grid gap-4 md:grid-cols-2">
          {PILULAS_EDUCATIVAS.map((p) => (
            <article key={p.titulo} className="rounded-xl bg-sand-50 p-4">
              <div className="flex items-center justify-between gap-2">
                <h3 className="text-xs font-bold text-slate-900">{p.titulo}</h3>
                <span className="rounded-full bg-white px-2 py-0.5 text-[10px] font-semibold text-brand-700">
                  {p.tempo}
                </span>
              </div>
              <p className="mt-2 text-xs leading-relaxed text-slate-600">{p.resumo}</p>
            </article>
          ))}
        </div>
      </section>
    </div>
  );
}
