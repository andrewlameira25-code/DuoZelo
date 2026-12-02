import Link from 'next/link';
import { HeartHandshake, Scale, ShieldCheck, Sparkles } from 'lucide-react';
import { MODELOS_DIVISAO, VISIBILIDADES, formatarBRL } from '@duozelo/shared';
import { ApiStatusCard } from '@/components/ApiStatusCard';

const LABELS_MODELOS: Record<(typeof MODELOS_DIVISAO)[number], string> = {
  junto: 'Tudo junto',
  '50-50': '50 / 50',
  proporcional: 'Proporcional à renda',
  'por-categoria': 'Por categoria',
  mesada: 'Mesada / valor livre',
  hibrido: 'Híbrido',
};

const LABELS_VISIBILIDADE: Record<(typeof VISIBILIDADES)[number], string> = {
  privada: 'Privada (só o dono vê)',
  agregada: 'Saldo agregado (total sem extrato)',
  compartilhada: 'Compartilhada (100% transparente)',
};

export default function HomePage() {
  const exemploTeto = formatarBRL(30000);

  return (
    <div className="min-h-screen">
      <header className="border-b border-sand-200 bg-white/80 backdrop-blur">
        <div className="mx-auto flex max-w-5xl items-center justify-between px-4 py-4 sm:px-6">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-700 text-white shadow-sm">
              <HeartHandshake className="h-5 w-5" />
            </div>
            <div>
              <span className="text-lg font-bold tracking-tight text-slate-900">
                DuoZelo
              </span>
              <span className="ml-2 rounded-full bg-brand-50 px-2 py-0.5 text-[11px] font-semibold text-brand-700">
                MVP F0
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="rounded-lg px-3 py-1.5 text-xs font-semibold text-slate-700 transition hover:bg-sand-100"
            >
              Entrar
            </Link>
            <Link
              href="/cadastro"
              className="rounded-lg bg-brand-700 px-3.5 py-1.5 text-xs font-semibold text-white transition hover:bg-brand-800"
            >
              Criar conta
            </Link>
          </div>
        </div>
      </header>

      <main className="mx-auto max-w-5xl space-y-10 px-4 py-10 sm:px-6 sm:py-14">
        <section className="space-y-4">
          <div className="inline-flex items-center gap-1.5 rounded-full border border-brand-100 bg-brand-50 px-3 py-1 text-xs font-semibold text-brand-800">
            <Sparkles className="h-3.5 w-3.5" />
            Sprint 0.2 — Contas, Modo Solo e Vínculo do Casal
          </div>

          <h1 className="max-w-3xl text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl">
            Enxerguem o todo, dividam com justiça e combinem o futuro.
          </h1>

          <p className="max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
            O <strong>DuoZelo</strong> nasce <em>casal-first</em>: privacidade granular
            por conta, 6 modelos de divisão financeira, acordos claros (como teto de
            consulta prévia a partir de {exemploTeto}) e linguagem neutra no modo sem
            briga.
          </p>

          <div className="flex flex-wrap gap-3 pt-2">
            <Link
              href="/cadastro"
              className="rounded-xl bg-brand-700 px-5 py-3 text-sm font-semibold text-white shadow-sm transition hover:bg-brand-800"
            >
              Começar grátis agora
            </Link>
            <Link
              href="/login"
              className="rounded-xl border border-slate-200 bg-white px-5 py-3 text-sm font-semibold text-slate-800 transition hover:bg-sand-100"
            >
              Já tenho conta
            </Link>
          </div>
        </section>

        <section aria-label="Status da infraestrutura">
          <ApiStatusCard />
        </section>

        <section className="grid gap-5 md:grid-cols-3">
          <article className="rounded-2xl border border-sand-200 bg-white p-5 shadow-sm">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <ShieldCheck className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-base font-bold text-slate-900">
              Privacidade Granular
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Cada conta define exatamente o que é visível para o parceiro:
            </p>
            <ul className="mt-3 space-y-1.5 text-xs text-slate-700">
              {VISIBILIDADES.map((v) => (
                <li key={v} className="flex items-center gap-2">
                  <span className="h-1.5 w-1.5 rounded-full bg-brand-600" />
                  {LABELS_VISIBILIDADE[v]}
                </li>
              ))}
            </ul>
          </article>

          <article className="rounded-2xl border border-sand-200 bg-white p-5 shadow-sm">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <Scale className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-base font-bold text-slate-900">
              6 Modelos de Divisão
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Escolha a regra que faz sentido para a realidade de vocês:
            </p>
            <div className="mt-3 flex flex-wrap gap-1.5">
              {MODELOS_DIVISAO.map((m) => (
                <span
                  key={m}
                  className="rounded-full bg-sand-100 px-2.5 py-1 text-xs font-medium text-slate-700"
                >
                  {LABELS_MODELOS[m]}
                </span>
              ))}
            </div>
          </article>

          <article className="rounded-2xl border border-sand-200 bg-white p-5 shadow-sm">
            <div className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
              <HeartHandshake className="h-5 w-5" />
            </div>
            <h2 className="mt-4 text-base font-bold text-slate-900">
              Modo Sem Briga
            </h2>
            <p className="mt-1.5 text-sm text-slate-600">
              Direitos simétricos para ambos os titulares, zero rankings acusatórios e
              foco em metas compartilhadas, transparência e paz financeira.
            </p>
          </article>
        </section>
      </main>

      <footer className="border-t border-sand-200 py-6 text-center text-xs text-slate-500">
        DuoZelo © {new Date().getFullYear()} — Arquitetura Monorepo (Next.js + Node/Express + MongoDB Atlas)
      </footer>
    </div>
  );
}
