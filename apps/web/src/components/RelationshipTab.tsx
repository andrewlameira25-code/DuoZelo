'use client';

import { useState, type FormEvent } from 'react';
import {
  AlertCircle,
  CalendarHeart,
  CheckCircle2,
  FileSignature,
  Loader2,
  Trophy,
} from 'lucide-react';
import { formatarBRL, reaisParaCentavos } from '@duozelo/shared';
import {
  apiFetch,
  ApiClientError,
  type AgreementResponse,
  type MeetingAgendaResponse,
  type MeetingMinuteItem,
} from '@/lib/api';

interface RelationshipTabProps {
  coupleId: string;
  competencia: string;
  currentUserId?: string;
  agreement: AgreementResponse | null;
  agenda: MeetingAgendaResponse | null;
  atas: MeetingMinuteItem[];
  onRefresh: () => Promise<void>;
}

export function RelationshipTab({
  coupleId,
  competencia,
  currentUserId,
  agreement,
  agenda,
  atas,
  onRefresh,
}: RelationshipTabProps) {
  const [tetoStr, setTetoStr] = useState(() =>
    agreement ? (agreement.tetoConsultaPrevia / 100).toFixed(2).replace('.', ',') : '300,00',
  );
  const [livreStr, setLivreStr] = useState(() =>
    agreement ? (agreement.valorLivreIndividual / 100).toFixed(2).replace('.', ',') : '0,00',
  );
  const [diaReuniao, setDiaReuniao] = useState(() => String(agreement?.diaReuniaoMensal ?? 1));
  const [compromisso, setCompromisso] = useState(agreement?.compromissoTexto ?? '');
  const [savingAgreement, setSavingAgreement] = useState(false);

  const [decisao, setDecisao] = useState(agenda?.decisaoSugerida ?? '');
  const [notas, setNotas] = useState('');
  const [savingAta, setSavingAta] = useState(false);
  const [msg, setMsg] = useState<string | null>(null);

  const jaAssinei = agreement?.assinaturas.some(
    (a) => a.userId === currentUserId && a.assinado,
  );

  async function handleSaveAgreement(e: FormEvent) {
    e.preventDefault();
    const teto = Number(tetoStr.replace(/\./g, '').replace(',', '.'));
    const livre = Number(livreStr.replace(/\./g, '').replace(',', '.'));
    if (!Number.isFinite(teto) || !Number.isFinite(livre)) return;

    setSavingAgreement(true);
    setMsg(null);
    try {
      await apiFetch(`/api/v1/couples/${coupleId}/meetings/agreement`, {
        method: 'PATCH',
        body: JSON.stringify({
          tetoConsultaPrevia: reaisParaCentavos(teto),
          valorLivreIndividual: reaisParaCentavos(livre),
          diaReuniaoMensal: Number(diaReuniao) || 1,
          compromissoTexto: compromisso,
        }),
      });
      await onRefresh();
      setMsg('Acordo do Casal atualizado e assinado por você!');
    } catch (err) {
      setMsg(err instanceof ApiClientError ? err.message : 'Erro ao atualizar acordo.');
    } finally {
      setSavingAgreement(false);
    }
  }

  async function handleSignAgreement() {
    setMsg(null);
    await apiFetch(`/api/v1/couples/${coupleId}/meetings/agreement/sign`, {
      method: 'POST',
    });
    await onRefresh();
    setMsg('Acordo assinado digitalmente com sucesso!');
  }

  async function handleSaveMeeting(e: FormEvent) {
    e.preventDefault();
    if (!decisao.trim()) return;
    setSavingAta(true);
    setMsg(null);
    try {
      await apiFetch(`/api/v1/couples/${coupleId}/meetings`, {
        method: 'POST',
        body: JSON.stringify({
          competencia,
          decisaoPrincipal: decisao,
          notas,
        }),
      });
      setNotas('');
      await onRefresh();
      setMsg(`Ata da Reunião Financeira de ${competencia} registrada!`);
    } catch (err) {
      setMsg(err instanceof ApiClientError ? err.message : 'Erro ao salvar ata.');
    } finally {
      setSavingAta(false);
    }
  }

  return (
    <div className="space-y-6">
      {msg && (
        <div className="rounded-xl border border-brand-200 bg-brand-50 px-4 py-3 text-xs font-semibold text-brand-900">
          {msg}
        </div>
      )}

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-2xl border border-sand-200 bg-white p-5 shadow-xs">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <FileSignature className="h-4 w-4 text-brand-700" />
              <h2 className="text-sm font-bold text-slate-900">Acordo do Casal (RF61)</h2>
            </div>
            {!jaAssinei && (
              <button
                type="button"
                onClick={() => void handleSignAgreement()}
                className="rounded-xl bg-brand-700 px-3 py-1.5 text-xs font-semibold text-white hover:bg-brand-800"
              >
                Assinar acordo
              </button>
            )}
          </div>

          <div className="mt-3 flex flex-wrap gap-2">
            {(agreement?.assinaturas ?? []).map((a) => (
              <span
                key={a.userId}
                className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                  a.assinado
                    ? 'bg-brand-50 text-brand-800'
                    : 'bg-amber-50 text-amber-800'
                }`}
              >
                <CheckCircle2 className="h-3 w-3" />
                {a.nome}: {a.assinado ? 'Assinado' : 'Aguardando assinatura'}
              </span>
            ))}
          </div>

          <form onSubmit={handleSaveAgreement} className="mt-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-slate-700">
                  Teto de consulta prévia (R$)
                </label>
                <input
                  type="text"
                  value={tetoStr}
                  onChange={(e) => setTetoStr(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-brand-600"
                />
              </div>
              <div>
                <label className="block text-[11px] font-semibold text-slate-700">
                  Valor livre individual (R$)
                </label>
                <input
                  type="text"
                  value={livreStr}
                  onChange={(e) => setLivreStr(e.target.value)}
                  className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-brand-600"
                />
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700">
                Dia da Reunião Financeira Mensal (1–28)
              </label>
              <input
                type="number"
                min={1}
                max={28}
                value={diaReuniao}
                onChange={(e) => setDiaReuniao(e.target.value)}
                className="mt-1 w-28 rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-brand-600"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700">
                Compromisso do casal
              </label>
              <textarea
                rows={3}
                value={compromisso}
                onChange={(e) => setCompromisso(e.target.value)}
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-brand-600"
              />
            </div>

            <button
              type="submit"
              disabled={savingAgreement}
              className="inline-flex items-center gap-1.5 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
            >
              {savingAgreement && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Salvar e assinar acordo
            </button>
          </form>

          {agreement && (
            <p className="mt-3 text-[11px] text-slate-500">
              Compras comuns acima de <strong>{formatarBRL(agreement.tetoConsultaPrevia)}</strong>{' '}
              disparam alerta automático na Central de Notificações.
            </p>
          )}
        </section>

        <section className="space-y-4 rounded-2xl border border-sand-200 bg-white p-5 shadow-xs">
          <div className="flex items-center gap-2">
            <CalendarHeart className="h-4 w-4 text-brand-700" />
            <h2 className="text-sm font-bold text-slate-900">
              Reunião Financeira Mensal ({competencia})
            </h2>
          </div>

          {agenda && (
            <div className="space-y-3 rounded-xl bg-sand-50 p-4 text-xs">
              <div>
                <p className="flex items-center gap-1 font-bold text-brand-800">
                  <Trophy className="h-3.5 w-3.5" /> 3 Vitórias do Mês
                </p>
                <ul className="mt-1.5 space-y-1 text-slate-700">
                  {agenda.vitorias.map((v) => (
                    <li key={v}>• {v}</li>
                  ))}
                </ul>
              </div>

              <div>
                <p className="flex items-center gap-1 font-bold text-amber-800">
                  <AlertCircle className="h-3.5 w-3.5" /> 2 Pontos de Atenção
                </p>
                <ul className="mt-1.5 space-y-1 text-slate-700">
                  {agenda.alertas.map((a) => (
                    <li key={a}>• {a}</li>
                  ))}
                </ul>
              </div>
            </div>
          )}

          <form onSubmit={handleSaveMeeting} className="space-y-3">
            <div>
              <label className="block text-[11px] font-semibold text-slate-700">
                1 Decisão combinada para o próximo mês
              </label>
              <input
                type="text"
                required
                value={decisao}
                onChange={(e) => setDecisao(e.target.value)}
                placeholder="Ex.: Guardar R$ 300/mês extras para a reserva"
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-brand-600"
              />
            </div>

            <div>
              <label className="block text-[11px] font-semibold text-slate-700">
                Notas da conversa (opcional)
              </label>
              <textarea
                rows={2}
                value={notas}
                onChange={(e) => setNotas(e.target.value)}
                placeholder="Resumo do que combinaram juntos..."
                className="mt-1 w-full rounded-xl border border-slate-200 px-3 py-2 text-xs outline-none focus:border-brand-600"
              />
            </div>

            <button
              type="submit"
              disabled={savingAta}
              className="inline-flex items-center gap-1.5 rounded-xl bg-brand-700 px-4 py-2 text-xs font-semibold text-white hover:bg-brand-800 disabled:opacity-60"
            >
              {savingAta && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              Registrar ata da reunião
            </button>
          </form>

          {atas.length > 0 && (
            <div className="border-t border-sand-100 pt-3">
              <p className="text-[11px] font-bold uppercase tracking-wide text-slate-500">
                Atas Registradas
              </p>
              <ul className="mt-2 space-y-2">
                {atas.map((ata) => (
                  <li key={ata.id} className="rounded-xl bg-sand-50 p-3 text-xs">
                    <p className="font-bold text-slate-900">
                      {ata.competencia} — {ata.decisaoPrincipal}
                    </p>
                    {ata.notas && <p className="mt-1 text-slate-600">{ata.notas}</p>}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
