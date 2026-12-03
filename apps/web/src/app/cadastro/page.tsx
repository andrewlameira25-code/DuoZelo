'use client';

import { Suspense, useState, type FormEvent } from 'react';
import Link from 'next/link';
import { useRouter, useSearchParams } from 'next/navigation';
import { HeartHandshake, Loader2 } from 'lucide-react';
import { apiFetch, ApiClientError, setAccessToken, type AuthResponse } from '@/lib/api';

function CadastroForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const nextUrl = searchParams.get('next') || '/app';

  const [nome, setNome] = useState('');
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [aceitouTermos, setAceitouTermos] = useState(true);
  const [loading, setLoading] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  async function handleSubmit(e: FormEvent) {
    e.preventDefault();
    setErro(null);
    setLoading(true);

    try {
      const data = await apiFetch<AuthResponse>('/api/v1/auth/register', {
        method: 'POST',
        skipAuthRefresh: true,
        body: JSON.stringify({ nome, email, senha }),
      });
      setAccessToken(data.accessToken);
      router.push(nextUrl);
    } catch (err) {
      if (err instanceof ApiClientError) {
        setErro(err.message);
      } else {
        setErro('Não foi possível criar sua conta agora. Tente novamente.');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md rounded-2xl border border-sand-200 bg-white p-6 shadow-sm sm:p-8">
        <Link href="/" className="inline-flex items-center gap-2 text-brand-700">
          <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-700 text-white">
            <HeartHandshake className="h-5 w-5" />
          </span>
          <span className="text-lg font-bold text-slate-900">DuoZelo</span>
        </Link>

        <h1 className="mt-6 text-2xl font-bold text-slate-900">Criar conta grátis</h1>
        <p className="mt-1 text-sm text-slate-600">
          Comece no modo solo e convide seu parceiro quando quiser.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          <div>
            <label htmlFor="nome" className="block text-xs font-semibold text-slate-700">
              Seu nome
            </label>
            <input
              id="nome"
              type="text"
              required
              minLength={2}
              value={nome}
              onChange={(e) => setNome(e.target.value)}
              placeholder="Ex.: Andrew"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
            />
          </div>

          <div>
            <label htmlFor="email" className="block text-xs font-semibold text-slate-700">
              E-mail
            </label>
            <input
              id="email"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="voce@exemplo.com"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
            />
          </div>

          <div>
            <label htmlFor="senha" className="block text-xs font-semibold text-slate-700">
              Senha (mínimo 8 caracteres)
            </label>
            <input
              id="senha"
              type="password"
              required
              minLength={8}
              value={senha}
              onChange={(e) => setSenha(e.target.value)}
              placeholder="••••••••"
              className="mt-1 w-full rounded-xl border border-slate-200 px-3.5 py-2.5 text-sm outline-none transition focus:border-brand-600 focus:ring-2 focus:ring-brand-100"
            />
          </div>

          <label className="flex items-start gap-2 text-xs text-slate-600">
            <input
              type="checkbox"
              required
              checked={aceitouTermos}
              onChange={(e) => setAceitouTermos(e.target.checked)}
              className="mt-0.5 accent-brand-700"
            />
            <span>
              Concordo com os{' '}
              <Link href="/termos" className="font-semibold text-brand-700 hover:underline">
                Termos de Uso
              </Link>{' '}
              e a{' '}
              <Link
                href="/privacidade"
                className="font-semibold text-brand-700 hover:underline"
              >
                Política de Privacidade (LGPD)
              </Link>
              .
            </span>
          </label>

          {erro && (
            <p className="rounded-xl bg-rose-50 px-3.5 py-2.5 text-xs font-medium text-rose-700">
              {erro}
            </p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-brand-700 px-4 py-3 text-sm font-semibold text-white transition hover:bg-brand-800 disabled:opacity-60"
          >
            {loading && <Loader2 className="h-4 w-4 animate-spin" />}
            {loading ? 'Criando espaço...' : 'Criar minha conta'}
          </button>
        </form>

        <p className="mt-6 text-center text-xs text-slate-600">
          Já tem conta?{' '}
          <Link
            href={nextUrl !== '/app' ? `/login?next=${encodeURIComponent(nextUrl)}` : '/login'}
            className="font-semibold text-brand-700 hover:underline"
          >
            Entrar
          </Link>
        </p>
      </div>
    </div>
  );
}

export default function CadastroPage() {
  return (
    <Suspense fallback={<div className="p-8 text-center text-sm text-slate-500">Carregando...</div>}>
      <CadastroForm />
    </Suspense>
  );
}
