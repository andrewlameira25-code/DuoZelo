import Link from 'next/link';
import {
  ArrowRight,
  CalendarHeart,
  Check,
  CreditCard,
  Flame,
  HeartHandshake,
  Lock,
  Scale,
  ShieldCheck,
  Sparkles,
  Target,
  Wand2,
} from 'lucide-react';

const PERSONAS = [
  {
    titulo: 'Rendas diferentes',
    dor: '“50/50 pesa demais para quem ganha menos.”',
    solucao: 'Divisão proporcional à renda calculada automaticamente sem climão.',
  },
  {
    titulo: 'Noivos e recém-casados',
    dor: '“Quanto falta para o casamento e quem já pagou o quê?”',
    solucao: 'Metas compartilhadas com histórico transparente de aportes e prazo.',
  },
  {
    titulo: 'Saindo das dívidas',
    dor: '“Não sabemos qual boleto atacar primeiro.”',
    solucao: 'Simulador Bola de Neve × Avalanche com Plano de Ação passo a passo.',
  },
  {
    titulo: 'Começando sozinho',
    dor: '“Quero organizar hoje e convidar depois.”',
    solucao: 'Modo Solo 100% funcional — convide seu parceiro pelo WhatsApp quando quiser.',
  },
];

const RECURSOS = [
  {
    icon: ShieldCheck,
    titulo: 'Privacidade Granular',
    desc: 'Cada conta escolhe entre Privada (só você vê), Saldo Agregado (total sem extrato) ou Compartilhada.',
  },
  {
    icon: Scale,
    titulo: '6 Modelos de Divisão + Acerto',
    desc: 'Tudo junto, 50/50, Proporcional à renda, Por categoria, Mesada ou Híbrido — com botão “Acertar contas”.',
  },
  {
    icon: Wand2,
    titulo: 'Lançamento Inteligente',
    desc: 'Digite “gastei 87,50 no mercado ontem” e o DuoZelo categoriza e lança em 1 clique.',
  },
  {
    icon: CreditCard,
    titulo: 'Cartões, Faturas & Parcelamento',
    desc: 'Compras em até 48x caem na fatura correta sem distorcer o saldo da conta antes do vencimento.',
  },
  {
    icon: Flame,
    titulo: 'Plano de Saída das Dívidas',
    desc: 'Compare Bola de Neve × Avalanche, veja quantos R$ economiza em juros e o passo a passo do mês.',
  },
  {
    icon: CalendarHeart,
    titulo: 'Acordo & Reunião Mensal',
    desc: 'Teto de consulta prévia assinado pelos dois + pauta automática (3 vitórias, 2 alertas, 1 decisão).',
  },
];

const FAQS = [
  {
    q: 'Preciso informar minha senha do banco?',
    a: 'Nunca. O DuoZelo não pede senhas bancárias nem movimenta seu dinheiro. Você registra em segundos (ou importa CSV) com segurança total.',
  },
  {
    q: 'Meu parceiro vai ver todos os meus gastos individuais?',
    a: 'Só o que você escolher. Contas marcadas como Privadas são isoladas no servidor e nunca aparecem no extrato nem nos alertas do parceiro.',
  },
  {
    q: 'Posso começar sozinho se meu parceiro ainda não entrou?',
    a: 'Sim! O Modo Solo funciona perfeitamente desde o primeiro minuto e adapta toda a interface para você. Quando quiser, envie o convite pelo WhatsApp em 1 clique.',
  },
  {
    q: 'Os dois precisam pagar assinatura?',
    a: 'Não! Uma única assinatura Casal Premium libera acesso completo para os dois titulares — sai menos de R$ 7,50/mês por pessoa no plano anual.',
  },
];

export default function SalesLandingPage() {
  return (
    <div className="min-h-screen bg-sand-50 text-slate-900">
      {/* Header fixo */}
      <header className="sticky top-0 z-40 border-b border-sand-200 bg-white/90 backdrop-blur">
        <div className="mx-auto flex max-w-6xl items-center justify-between px-4 py-3.5 sm:px-6">
          <Link href="/" className="flex items-center gap-2.5">
            <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-brand-700 text-white shadow-xs">
              <HeartHandshake className="h-5 w-5" />
            </span>
            <span className="text-lg font-extrabold tracking-tight text-slate-900">
              DuoZelo
            </span>
          </Link>

          <nav className="hidden items-center gap-6 text-xs font-semibold text-slate-600 md:flex">
            <a href="#como-funciona" className="hover:text-brand-700">
              Como funciona
            </a>
            <a href="#recursos" className="hover:text-brand-700">
              Recursos
            </a>
            <a href="#planos" className="hover:text-brand-700">
              Planos
            </a>
            <a href="#faq" className="hover:text-brand-700">
              Dúvidas
            </a>
          </nav>

          <div className="flex items-center gap-2">
            <Link
              href="/login"
              className="rounded-xl px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-sand-100"
            >
              Entrar
            </Link>
            <Link
              href="/cadastro"
              className="rounded-xl bg-brand-700 px-3.5 py-2 text-xs font-bold text-white shadow-xs transition hover:bg-brand-800"
            >
              Testar 14 dias grátis
            </Link>
          </div>
        </div>
      </header>

      <main>
        {/* Hero */}
        <section className="mx-auto max-w-6xl px-4 pb-16 pt-12 sm:px-6 sm:pt-20">
          <div className="mx-auto max-w-3xl text-center">
            <div className="inline-flex items-center gap-1.5 rounded-full border border-brand-200 bg-brand-50 px-3.5 py-1 text-xs font-bold text-brand-800">
              <Sparkles className="h-3.5 w-3.5" />
              14 dias grátis sem cartão · Uma assinatura para os dois
            </div>

            <h1 className="mt-5 text-3xl font-extrabold tracking-tight text-slate-900 sm:text-5xl sm:leading-tight">
              Parem de brigar por dinheiro.{' '}
              <span className="text-brand-700">
                Enxerguem o todo, dividam com justiça
              </span>{' '}
              e construam o futuro juntos.
            </h1>

            <p className="mx-auto mt-5 max-w-2xl text-base leading-relaxed text-slate-600 sm:text-lg">
              O primeiro gestor financeiro <strong>casal-first</strong> do Brasil: privacidade
              granular por conta, 6 modelos de divisão, cartões, metas, saída das dívidas e
              linguagem neutra no <strong>Modo Sem Briga</strong>.
            </p>

            <div className="mt-8 flex flex-wrap items-center justify-center gap-3">
              <Link
                href="/cadastro"
                className="inline-flex items-center gap-2 rounded-xl bg-brand-700 px-6 py-3.5 text-sm font-bold text-white shadow-md transition hover:bg-brand-800"
              >
                Começar 14 dias grátis agora
                <ArrowRight className="h-4 w-4" />
              </Link>
              <a
                href="#planos"
                className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-6 py-3.5 text-sm font-bold text-slate-800 transition hover:bg-sand-100"
              >
                Ver planos e preços
              </a>
            </div>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-xs font-medium text-slate-500">
              <span className="inline-flex items-center gap-1">
                <Lock className="h-3.5 w-3.5 text-brand-700" /> Sem senha de banco
              </span>
              <span className="inline-flex items-center gap-1">
                <Check className="h-3.5 w-3.5 text-brand-700" /> Funciona no celular (PWA)
              </span>
              <span className="inline-flex items-center gap-1">
                <Check className="h-3.5 w-3.5 text-brand-700" /> Comece no Modo Solo em 2 min
              </span>
            </div>
          </div>
        </section>

        {/* Personas / Dores */}
        <section className="border-y border-sand-200 bg-white py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
                Feito para a realidade do seu relacionamento
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Não é um app pessoal com “modo casal” improvisado — cada tela foi pensada
                para gerar transparência sem vigilância.
              </p>
            </div>

            <div className="mt-10 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
              {PERSONAS.map((p) => (
                <article
                  key={p.titulo}
                  className="rounded-2xl border border-sand-200 bg-sand-50 p-5"
                >
                  <p className="text-xs font-bold uppercase tracking-wide text-brand-700">
                    {p.titulo}
                  </p>
                  <p className="mt-2 text-sm font-semibold italic text-slate-800">{p.dor}</p>
                  <p className="mt-2.5 text-xs leading-relaxed text-slate-600">{p.solucao}</p>
                </article>
              ))}
            </div>
          </div>
        </section>

        {/* Como funciona */}
        <section id="como-funciona" className="mx-auto max-w-6xl px-4 py-16 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Comece em 3 passos simples
            </h2>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {[
              {
                num: '01',
                titulo: 'Crie sua conta grátis',
                desc: 'Em menos de 2 minutos você já organiza suas contas e lançamentos no Modo Solo, com 14 dias de Trial completo.',
              },
              {
                num: '02',
                titulo: 'Convide pelo WhatsApp',
                desc: 'Envie o link único de 7 dias. Antes de aceitar, seu parceiro vê exatamente o que será compartilhado e o que fica privado.',
              },
              {
                num: '03',
                titulo: 'Planejem sem brigar',
                desc: 'Escolham o modelo de divisão justo, acompanhem metas juntos e façam a Reunião Mensal em 20 minutos.',
              },
            ].map((step) => (
              <div
                key={step.num}
                className="rounded-2xl border border-sand-200 bg-white p-6 shadow-xs"
              >
                <span className="inline-flex h-9 w-9 items-center justify-center rounded-xl bg-brand-50 text-xs font-extrabold text-brand-800">
                  {step.num}
                </span>
                <h3 className="mt-4 text-base font-bold text-slate-900">{step.titulo}</h3>
                <p className="mt-2 text-xs leading-relaxed text-slate-600">{step.desc}</p>
              </div>
            ))}
          </div>
        </section>

        {/* Recursos */}
        <section id="recursos" className="border-y border-sand-200 bg-white py-16">
          <div className="mx-auto max-w-6xl px-4 sm:px-6">
            <div className="mx-auto max-w-2xl text-center">
              <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
                Tudo o que vocês precisam em um único lugar
              </h2>
              <p className="mt-2 text-sm text-slate-600">
                Inclui ainda Módulo Generosidade & Mordomia (ativável em 1 clique), Conquistas
                do Casal e comentários por lançamento.
              </p>
            </div>

            <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
              {RECURSOS.map((r) => {
                const Icon = r.icon;
                return (
                  <article
                    key={r.titulo}
                    className="rounded-2xl border border-sand-200 bg-sand-50/70 p-5"
                  >
                    <span className="inline-flex h-10 w-10 items-center justify-center rounded-xl bg-brand-50 text-brand-700">
                      <Icon className="h-5 w-5" />
                    </span>
                    <h3 className="mt-4 text-sm font-bold text-slate-900">{r.titulo}</h3>
                    <p className="mt-1.5 text-xs leading-relaxed text-slate-600">{r.desc}</p>
                  </article>
                );
              })}
            </div>
          </div>
        </section>

        {/* Planos */}
        <section id="planos" className="mx-auto max-w-5xl px-4 py-16 sm:px-6">
          <div className="mx-auto max-w-2xl text-center">
            <h2 className="text-2xl font-extrabold text-slate-900 sm:text-3xl">
              Uma única assinatura para o casal inteiro
            </h2>
            <p className="mt-2 text-sm text-slate-600">
              Comece com <strong>14 dias grátis sem cartão</strong>. Depois, fique no Free
              para sempre ou ative o Casal Premium no PIX ou Cartão em até 12x.
            </p>
          </div>

          <div className="mt-10 grid gap-6 md:grid-cols-3">
            {/* Free */}
            <div className="flex flex-col justify-between rounded-2xl border border-sand-200 bg-white p-6 shadow-xs">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-slate-500">
                  Plano Free
                </p>
                <p className="mt-2 text-3xl font-extrabold text-slate-900">R$ 0</p>
                <p className="text-xs text-slate-500">Para começar sem compromisso</p>
                <ul className="mt-5 space-y-2.5 text-xs text-slate-700">
                  {[
                    'Modo Solo ou Casal (2 titulares)',
                    'Até 2 contas bancárias',
                    'Até 1 cartão de crédito',
                    'Até 3 orçamentos e 1 meta ativa',
                    'Divisão Tudo junto ou 50/50',
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <Check className="h-4 w-4 shrink-0 text-brand-700" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                href="/cadastro"
                className="mt-6 block rounded-xl border border-slate-200 bg-sand-50 py-2.5 text-center text-xs font-bold text-slate-800 hover:bg-sand-100"
              >
                Começar grátis
              </Link>
            </div>

            {/* Mensal */}
            <div className="flex flex-col justify-between rounded-2xl border border-sand-200 bg-white p-6 shadow-xs">
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-brand-700">
                  Casal Premium · Mensal
                </p>
                <p className="mt-2 text-3xl font-extrabold text-slate-900">
                  R$ 19,90<span className="text-xs font-medium text-slate-500">/mês</span>
                </p>
                <p className="text-xs text-slate-500">1 cobrança · 2 acessos completos</p>
                <ul className="mt-5 space-y-2.5 text-xs text-slate-700">
                  {[
                    'Contas, cartões, orçamentos e metas ilimitados',
                    'Todos os 6 modelos de divisão (inclui Proporcional)',
                    'Lançamento Inteligente + Importação/Exportação CSV',
                    'Acordo do Casal + Reunião Mensal automática',
                    'Plano de Saída das Dívidas + Módulo Generosidade',
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <Check className="h-4 w-4 shrink-0 text-brand-700" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                href="/cadastro"
                className="mt-6 block rounded-xl bg-slate-900 py-2.5 text-center text-xs font-bold text-white hover:bg-slate-800"
              >
                Testar 14 dias grátis
              </Link>
            </div>

            {/* Anual */}
            <div className="relative flex flex-col justify-between rounded-2xl border-2 border-brand-600 bg-brand-50/40 p-6 shadow-md">
              <span className="absolute -top-3 right-5 rounded-full bg-brand-700 px-3 py-0.5 text-[11px] font-bold text-white">
                Mais vantajoso · 25% OFF
              </span>
              <div>
                <p className="text-xs font-bold uppercase tracking-wide text-brand-800">
                  Casal Premium · Anual
                </p>
                <p className="mt-2 text-3xl font-extrabold text-brand-900">
                  R$ 179,00<span className="text-xs font-medium text-slate-600">/ano</span>
                </p>
                <p className="text-xs font-semibold text-brand-800">
                  Menos de R$ 7,50/mês por pessoa · PIX ou até 12x
                </p>
                <ul className="mt-5 space-y-2.5 text-xs text-slate-800">
                  {[
                    'Tudo do Casal Premium liberado por 365 dias',
                    '2 acessos completos (Titular A + Titular B)',
                    'Acesso prioritário às novidades do DuoZelo',
                    'Pagamento seguro via InfinitePay (PIX ou 12x)',
                  ].map((item) => (
                    <li key={item} className="flex items-center gap-2">
                      <Check className="h-4 w-4 shrink-0 text-brand-700" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
              </div>
              <Link
                href="/cadastro"
                className="mt-6 block rounded-xl bg-brand-700 py-3 text-center text-xs font-bold text-white shadow-xs hover:bg-brand-800"
              >
                Começar 14 dias grátis agora
              </Link>
            </div>
          </div>
        </section>

        {/* FAQ */}
        <section id="faq" className="border-t border-sand-200 bg-white py-16">
          <div className="mx-auto max-w-4xl px-4 sm:px-6">
            <h2 className="text-center text-2xl font-extrabold text-slate-900">
              Dúvidas Frequentes
            </h2>
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              {FAQS.map((item) => (
                <div
                  key={item.q}
                  className="rounded-2xl border border-sand-200 bg-sand-50 p-5"
                >
                  <h3 className="text-sm font-bold text-slate-900">{item.q}</h3>
                  <p className="mt-2 text-xs leading-relaxed text-slate-600">{item.a}</p>
                </div>
              ))}
            </div>
          </div>
        </section>

        {/* CTA Final */}
        <section className="bg-brand-900 px-4 py-14 text-center text-white sm:px-6">
          <div className="mx-auto max-w-2xl">
            <Target className="mx-auto h-8 w-8 text-brand-100" />
            <h2 className="mt-3 text-2xl font-extrabold sm:text-3xl">
              Transformem o dinheiro em aliado do relacionamento
            </h2>
            <p className="mt-2 text-sm text-brand-100">
              Crie sua conta gratuita agora — sem precisar cadastrar cartão de crédito.
            </p>
            <Link
              href="/cadastro"
              className="mt-6 inline-flex items-center gap-2 rounded-xl bg-white px-6 py-3 text-sm font-extrabold text-brand-900 shadow-md transition hover:bg-brand-50"
            >
              Criar conta grátis (14 dias Trial)
              <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
        </section>
      </main>

      <footer className="border-t border-sand-200 bg-sand-50 py-8 text-xs text-slate-500">
        <div className="mx-auto flex max-w-6xl flex-wrap items-center justify-between gap-4 px-4 sm:px-6">
          <p>DuoZelo © {new Date().getFullYear()} — Gestão Financeira Casal-First</p>
          <div className="flex items-center gap-5">
            <Link href="/termos" className="hover:text-brand-700 hover:underline">
              Termos de Uso
            </Link>
            <Link href="/privacidade" className="hover:text-brand-700 hover:underline">
              Política de Privacidade (LGPD)
            </Link>
            <Link href="/login" className="hover:text-brand-700 hover:underline">
              Entrar no App
            </Link>
          </div>
        </div>
      </footer>
    </div>
  );
}
