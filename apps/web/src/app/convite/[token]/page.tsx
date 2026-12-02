'use client';

import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter } from 'next/navigation';
import { CheckCircle2, HeartHandshake, Loader2, ShieldCheck } from 'lucide-react';
import { formatarBRL } from '@duozelo/shared';
import { apiFetch, ApiClientError, type InvitePreview } from '@/lib/api';

export default function ConvitePage() {
  const params = useParams<{ token: string }>();
  const router = useRouter();
  const token = params.token;

  const [preview, setPreview] = useState<InvitePreview | null>(null);
  const [loading, setLoading] = useState(true);
  const [accepting, setAccepting] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    async function loadPreview() {
      try {
        const data = await apiFetch<InvitePreview>(`/api/v1/invites/${token}`, {
          skipAuthRefresh: true,
        });
        setPreview(data);
      } catch (err) {
        setErro(
          err instanceof ApiClientError ? err.message : 'Convite inválido ou expirado.',
        );
      } finally {
        setLoading(false);
      }
    }
    if (token) void loadPreview();
  }, [token]);

  async function handleAccept() {
    setErro(null);
    setAccepting(true);
    try {
      await apiFetch(`/api/v1/invites/${token}/accept`, { method: 'POST' });
      router.push('/app');
    } catch (err) {
      if (err instanceof ApiClientError && err.status === 401) {
        router.push(`/cadastro?next=${encodeURIComponent(`/convite/${token}`)}`);
        return;
      }
      setErro(err instanceof ApiClientError ? err.message : 'Erro ao aceitar convite.');
    } finally {
      setAccepting(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-lg rounded-2xl border border-sand-200 bg-white p-6 shadow-sm sm:p-8">
        <div className="flex items-center gap-2.5">
          <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-700 text-white">
            <HeartHandshake className="h-5 w-5" />
          </span>
          <div>
            <p className="text-sm font-bold text-slate-900">Convite DuoZelo</p>
            <p className="text-xs text-slate-500">Vínculo transparente e simétrico</p>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center gap-2 py-10 text-sm text-slate-500">
            <Loader2 className="h-4 w-4 animate-spin" />
            Carregando convite...
          </div>
        ) : preview ? (
          <div className="mt-6 space-y-5">
            <div>
              <h1 className="text-xl font-bold text-slate-900">
                {preview.convidadoPor} convidou você para “{preview.coupleNome}”
              </h1>
              <p className="mt-1 text-sm text-slate-600">
                Modelo atual: <strong>{preview.modeloDivisao}</strong> · Teto de consulta
                prévia: <strong>{formatarBRL(preview.tetoConsultaPrevia)}</strong>
              </p>
            </div>

            <div className="rounded-xl border border-brand-100 bg-brand-50/60 p-4">
              <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wide text-brand-800">
                <ShieldCheck className="h-4 w-4" />O que você vai compartilhar
              </div>
              <ul className="mt-3 space-y-2 text-xs leading-relaxed text-slate-700">
                {preview.resumoPrivacidade.map((item) => (
                  <li key={item} className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0 text-brand-700" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>

            {erro && (
              <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
                {erro}
              </p>
            )}

            <button
              type="button"
              onClick={() => void handleAccept()}
              disabled={accepting}
              className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand-800 disabled:opacity-60"
            >
              {accepting && <Loader2 className="h-4 w-4 animate-spin" />}
              {accepting ? 'Vinculando...' : 'Aceitar convite e entrar no espaço'}
            </button>

            <p className="text-center text-xs text-slate-500">
              Se ainda não estiver logado, você será direcionado para criar conta ou entrar
              antes de confirmar.
            </p>
          </div>
        ) : (
          <div className="mt-6 space-y-4">
            <p className="rounded-xl bg-rose-50 px-4 py-3 text-sm text-rose-700">{erro}</p>
            <Link
              href="/"
              className="inline-block text-sm font-semibold text-brand-700 hover:underline"
            >
              Voltar para a página inicial
            </Link>
          </div>
        )}
      </div>
    </div>
  );
}
