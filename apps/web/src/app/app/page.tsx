'use client';

import { useCallback, useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  Check,
  Copy,
  HeartHandshake,
  Link2,
  Loader2,
  LogOut,
  Scale,
  Users,
} from 'lucide-react';
import { MODELOS_DIVISAO, type ModeloDivisao } from '@duozelo/shared';
import {
  apiFetch,
  ApiClientError,
  setAccessToken,
  type CoupleDetails,
  type CoupleSummary,
  type UserSummary,
} from '@/lib/api';

const LABELS_MODELOS: Record<ModeloDivisao, string> = {
  junto: 'Tudo junto (100% comum)',
  '50-50': '50 / 50 (igual)',
  proporcional: 'Proporcional à renda',
  'por-categoria': 'Por categoria',
  mesada: 'Mesada / valor livre igual',
  hibrido: 'Híbrido (essenciais comuns)',
};

export default function AppDashboardPage() {
  const router = useRouter();
  const [user, setUser] = useState<UserSummary | null>(null);
  const [couples, setCouples] = useState<CoupleSummary[]>([]);
  const [activeCouple, setActiveCouple] = useState<CoupleDetails | null>(null);
  const [loading, setLoading] = useState(true);
  const [savingModel, setSavingModel] = useState(false);
  const [creatingInvite, setCreatingInvite] = useState(false);
  const [inviteLink, setInviteLink] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [feedback, setFeedback] = useState<string | null>(null);

  const loadCouple = useCallback(async (coupleId: string) => {
    const details = await apiFetch<CoupleDetails>(`/api/v1/couples/${coupleId}`);
    setActiveCouple(details);
  }, []);

  useEffect(() => {
    async function bootstrap() {
      try {
        const me = await apiFetch<{ user: UserSummary; couples: CoupleSummary[] }>(
          '/api/v1/auth/me',
        );
        setUser(me.user);
        setCouples(me.couples);
        if (me.couples[0]) {
          await loadCouple(me.couples[0].coupleId);
        }
      } catch {
        router.replace('/login');
      } finally {
        setLoading(false);
      }
    }
    void bootstrap();
  }, [loadCouple, router]);

  async function handleChangeModelo(modelo: ModeloDivisao) {
    if (!activeCouple) return;
    setSavingModel(true);
    setFeedback(null);
    try {
      const updated = await apiFetch<CoupleDetails>(`/api/v1/couples/${activeCouple.id}`, {
        method: 'PATCH',
        body: JSON.stringify({ modeloDivisao: modelo }),
      });
      setActiveCouple(updated);
      setFeedback('Modelo de divisão atualizado para lançamentos futuros.');
    } catch (err) {
      setFeedback(err instanceof ApiClientError ? err.message : 'Erro ao atualizar modelo.');
    } finally {
      setSavingModel(false);
    }
  }

  async function handleGenerateInvite() {
    if (!activeCouple) return;
    setCreatingInvite(true);
    setFeedback(null);
    try {
      const invite = await apiFetch<{ token: string; expiraEm: string }>(
        `/api/v1/couples/${activeCouple.id}/invites`,
        {
          method: 'POST',
          body: JSON.stringify({}),
        },
      );
      const url = `${window.location.origin}/convite/${invite.token}`;
      setInviteLink(url);
      await loadCouple(activeCouple.id);
    } catch (err) {
      setFeedback(err instanceof ApiClientError ? err.message : 'Erro ao gerar convite.');
    } finally {
      setCreatingInvite(false);
    }
  }

  async function handleCopyInvite() {
    if (!inviteLink) return;
    await navigator.clipboard.writeText(inviteLink);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  async function handleLogout() {
    await apiFetch('/api/v1/auth/logout', { method: 'POST', skipAuthRefresh: true });
    setAccessToken(null);
    router.replace('/login');
  }

  if (loading) {
    return (
      <div className="flex min-h-screen items-center justify-center gap-2 text-sm text-slate-500">
        <Loader2 className="h-4 w-4 animate-spin" />
        Carregando seu espaço DuoZelo...
      </div>
    );
  }

  return (
    <div className="min-h-screen">
      <header className="border-b border-sand-200 bg-white">
        <div className="mx-auto flex max-w-4xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-700 text-white">
              <HeartHandshake className="h-5 w-5" />
            </span>
            <div>
              <p className="text-sm font-bold text-slate-900">
                {activeCouple?.nome || 'DuoZelo'}
              </p>
              <p className="text-xs text-slate-500">Olá, {user?.nome}</p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => void handleLogout()}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50"
          >
            <LogOut className="h-3.5 w-3.5" />
            Sair
          </button>
        </div>
      </header>

      <main className="mx-auto max-w-4xl space-y-6 px-4 py-8 sm:px-6">
        {couples.length > 1 && (
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-semibold text-slate-500">Seus espaços:</span>
            {couples.map((c) => (
              <button
                key={c.coupleId}
                type="button"
                onClick={() => void loadCouple(c.coupleId)}
                className={`rounded-full px-3 py-1 text-xs font-semibold transition ${
                  activeCouple?.id === c.coupleId
                    ? 'bg-brand-700 text-white'
                    : 'bg-white text-slate-700 ring-1 ring-slate-200 hover:bg-slate-50'
                }`}
              >
                {c.nome}
              </button>
            ))}
          </div>
        )}

        {feedback && (
          <div className="rounded-xl border border-brand-100 bg-brand-50 px-4 py-3 text-xs font-medium text-brand-800">
            {feedback}
          </div>
        )}

        {activeCouple && (
          <div className="grid gap-6 md:grid-cols-2">
            <section className="rounded-2xl border border-sand-200 bg-white p-5 shadow-sm">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <Users className="h-4 w-4 text-brand-700" />
                  <h2 className="text-sm font-bold text-slate-900">Titulares do Espaço</h2>
                </div>
                <span className="rounded-full bg-sand-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
                  {activeCouple.modoSolo ? 'Modo Solo' : 'Casal Vinculado'}
                </span>
              </div>

              <ul className="mt-4 space-y-2.5">
                {activeCouple.membros.map((m) => (
                  <li
                    key={m.userId}
                    className="flex items-center justify-between rounded-xl bg-sand-50 px-3.5 py-2.5"
                  >
                    <div>
                      <p className="text-sm font-semibold text-slate-900">{m.nome}</p>
                      <p className="text-xs text-slate-500">{m.email}</p>
                    </div>
                    <span className="rounded-full bg-brand-50 px-2.5 py-0.5 text-xs font-semibold text-brand-700">
                      {m.papel} ({m.cotaPercentual}%)
                    </span>
                  </li>
                ))}
              </ul>

              {activeCouple.modoSolo && (
                <div className="mt-5 border-t border-sand-200 pt-4">
                  <p className="text-xs text-slate-600">
                    Convide seu parceiro por link único (validade de 7 dias). Ele verá
                    exatamente o que será compartilhado antes de aceitar.
                  </p>
                  <button
                    type="button"
                    onClick={() => void handleGenerateInvite()}
                    disabled={creatingInvite}
                    className="mt-3 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-700 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-brand-800 disabled:opacity-60"
                  >
                    {creatingInvite ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Link2 className="h-4 w-4" />
                    )}
                    Gerar link de convite
                  </button>

                  {inviteLink && (
                    <div className="mt-3 flex items-center gap-2 rounded-xl border border-brand-200 bg-brand-50 p-2.5">
                      <input
                        type="text"
                        readOnly
                        value={inviteLink}
                        className="w-full bg-transparent font-mono text-xs text-slate-800 outline-none"
                      />
                      <button
                        type="button"
                        onClick={() => void handleCopyInvite()}
                        className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-brand-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-800"
                      >
                        {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                        {copied ? 'Copiado' : 'Copiar'}
                      </button>
                    </div>
                  )}
                </div>
              )}
            </section>

            <section className="rounded-2xl border border-sand-200 bg-white p-5 shadow-sm">
              <div className="flex items-center gap-2">
                <Scale className="h-4 w-4 text-brand-700" />
                <h2 className="text-sm font-bold text-slate-900">Modelo de Divisão</h2>
              </div>
              <p className="mt-1 text-xs text-slate-600">
                Alterar o modelo vale para lançamentos futuros (RN05).
              </p>

              <div className="mt-4 space-y-2">
                {MODELOS_DIVISAO.map((m) => {
                  const selected = activeCouple.modeloDivisao === m;
                  return (
                    <button
                      key={m}
                      type="button"
                      disabled={savingModel}
                      onClick={() => void handleChangeModelo(m)}
                      className={`flex w-full items-center justify-between rounded-xl border px-3.5 py-2.5 text-left text-xs font-medium transition ${
                        selected
                          ? 'border-brand-600 bg-brand-50 text-brand-900'
                          : 'border-slate-200 bg-white text-slate-700 hover:bg-sand-50'
                      }`}
                    >
                      <span>{LABELS_MODELOS[m]}</span>
                      {selected && <Check className="h-4 w-4 text-brand-700" />}
                    </button>
                  );
                })}
              </div>
            </section>
          </div>
        )}
      </main>
    </div>
  );
}
