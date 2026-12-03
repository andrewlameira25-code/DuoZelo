'use client';

import { useState, type ReactNode } from 'react';
import { Check, Copy, HeartHandshake, Link2, Loader2, Lock, Share2 } from 'lucide-react';
import { apiFetch, ApiClientError } from '@/lib/api';

interface CoupleFeatureGateProps {
  coupleId: string;
  locked: boolean;
  titulo: string;
  descricao: string;
  children: ReactNode;
}

export function CoupleFeatureGate({
  coupleId,
  locked,
  titulo,
  descricao,
  children,
}: CoupleFeatureGateProps) {
  const [loading, setLoading] = useState(false);
  const [inviteUrl, setInviteUrl] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  if (!locked) {
    return <>{children}</>;
  }

  async function handleGenerateInvite() {
    setLoading(true);
    setErro(null);
    try {
      const invite = await apiFetch<{ token: string }>(
        `/api/v1/couples/${coupleId}/invites`,
        {
          method: 'POST',
          body: JSON.stringify({}),
        },
      );
      setInviteUrl(`${window.location.origin}/convite/${invite.token}`);
    } catch (err) {
      setErro(err instanceof ApiClientError ? err.message : 'Erro ao gerar convite.');
    } finally {
      setLoading(false);
    }
  }

  async function handleCopy() {
    if (!inviteUrl) return;
    await navigator.clipboard.writeText(inviteUrl);
    setCopied(true);
    setTimeout(() => setCopied(false), 2500);
  }

  const whatsappHref = inviteUrl
    ? `https://wa.me/?text=${encodeURIComponent(
        `Oi! Estou usando o DuoZelo para organizar nossas finanças juntos. Aceita o convite para formarmos nosso espaço de casal? ${inviteUrl}`,
      )}`
    : null;

  return (
    <div className="relative min-h-[340px] overflow-hidden rounded-2xl">
      <div
        aria-hidden="true"
        className="pointer-events-none select-none opacity-50 blur-[2px] transition"
      >
        {children}
      </div>

      <div className="absolute inset-0 flex items-center justify-center bg-sand-50/40 p-4">
        <div className="w-full max-w-md rounded-2xl border border-brand-200 bg-white/95 p-6 text-center shadow-xl backdrop-blur-xs">
          <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-2xl bg-brand-50 text-brand-700">
            <HeartHandshake className="h-6 w-6" />
          </div>

          <div className="mt-3 inline-flex items-center gap-1 rounded-full bg-sand-100 px-2.5 py-0.5 text-[11px] font-semibold text-slate-700">
            <Lock className="h-3 w-3" />
            Modo Solo · Exclusivo para Casais
          </div>

          <h3 className="mt-3 text-base font-extrabold text-slate-900">{titulo}</h3>
          <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{descricao}</p>

          {!inviteUrl ? (
            <button
              type="button"
              disabled={loading}
              onClick={() => void handleGenerateInvite()}
              className="mt-5 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-brand-700 px-4 py-3 text-xs font-bold text-white shadow-sm transition hover:bg-brand-800 disabled:opacity-60"
            >
              {loading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Link2 className="h-4 w-4" />
              )}
              Convidar parceiro(a) para virar Casal
            </button>
          ) : (
            <div className="mt-4 space-y-2.5 text-left">
              <div className="flex items-center gap-2 rounded-xl border border-brand-200 bg-brand-50 p-2">
                <input
                  type="text"
                  readOnly
                  value={inviteUrl}
                  className="w-full bg-transparent font-mono text-[11px] text-slate-800 outline-none"
                />
                <button
                  type="button"
                  onClick={() => void handleCopy()}
                  className="inline-flex shrink-0 items-center gap-1 rounded-lg bg-brand-700 px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-brand-800"
                >
                  {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  {copied ? 'Copiado' : 'Copiar'}
                </button>
              </div>

              {whatsappHref && (
                <a
                  href={whatsappHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex w-full items-center justify-center gap-1.5 rounded-xl bg-emerald-600 px-4 py-2.5 text-xs font-bold text-white hover:bg-emerald-700"
                >
                  <Share2 className="h-3.5 w-3.5" />
                  Enviar convite pelo WhatsApp
                </a>
              )}
            </div>
          )}

          {erro && <p className="mt-2 text-xs font-medium text-rose-600">{erro}</p>}
        </div>
      </div>
    </div>
  );
}
