import Link from 'next/link';
import { HeartHandshake } from 'lucide-react';

export default function TermosPage() {
  return (
    <div className="min-h-screen bg-sand-50 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-3xl rounded-2xl border border-sand-200 bg-white p-6 shadow-xs sm:p-10">
        <Link href="/" className="inline-flex items-center gap-2 text-brand-700">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-700 text-white">
            <HeartHandshake className="h-4 w-4" />
          </span>
          <span className="text-base font-bold text-slate-900">DuoZelo</span>
        </Link>

        <h1 className="mt-6 text-2xl font-extrabold text-slate-900">Termos de Uso</h1>
        <p className="mt-1 text-xs text-slate-500">Última atualização: Dezembro de 2026</p>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-700">
          <section>
            <h2 className="font-bold text-slate-900">1. Natureza do Serviço</h2>
            <p className="mt-1">
              O <strong>DuoZelo</strong> é uma plataforma web/PWA de{' '}
              <strong>organização e planejamento financeiro pessoal e para casais</strong>.
              O sistema não executa transações bancárias, não solicita senhas bancárias e{' '}
              <strong>não presta consultoria ou recomendação de investimentos</strong>{' '}
              (conforme normas da CVM). Todas as decisões financeiras são de responsabilidade
              exclusiva dos usuários.
            </p>
          </section>

          <section>
            <h2 className="font-bold text-slate-900">2. Conta, Modo Solo e Vínculo do Casal</h2>
            <p className="mt-1">
              Cada titular é responsável pela veracidade das informações inseridas e pela
              guarda de sua senha. Ao aceitar um convite de vínculo, ambos os titulares
              passam a ter direitos simétricos no espaço compartilhado, respeitando os níveis
              de privacidade definidos em cada conta (<em>privada</em>, <em>agregada</em> ou{' '}
              <em>compartilhada</em>).
            </p>
          </section>

          <section>
            <h2 className="font-bold text-slate-900">3. Planos, Trial e Pagamentos</h2>
            <p className="mt-1">
              Novos espaços recebem <strong>14 dias de Trial grátis</strong> sem necessidade
              de cartão. Após esse período, o casal pode continuar gratuitamente no{' '}
              <strong>Plano Free</strong> (dentro dos limites vigentes) ou adquirir o{' '}
              <strong>Passe Casal Premium</strong> (Mensal ou Anual) via{' '}
              <strong>InfinitePay</strong> — uma única cobrança que libera acesso completo
              para os dois titulares do espaço durante o período contratado.
            </p>
          </section>

          <section>
            <h2 className="font-bold text-slate-900">4. Encerramento e Portabilidade</h2>
            <p className="mt-1">
              Você pode exportar seus dados em formato CSV ou solicitar a exclusão da sua
              conta a qualquer momento diretamente dentro do aplicativo, sem burocracia.
            </p>
          </section>

          <section>
            <h2 className="font-bold text-slate-900">5. Contato</h2>
            <p className="mt-1">
              Dúvidas ou solicitações:{' '}
              <a
                href="mailto:andrewlameira30@gmail.com"
                className="font-semibold text-brand-700 hover:underline"
              >
                andrewlameira30@gmail.com
              </a>
              .
            </p>
          </section>
        </div>

        <div className="mt-8 border-t border-sand-200 pt-5 text-xs">
          <Link href="/" className="font-semibold text-brand-700 hover:underline">
            ← Voltar para a página inicial
          </Link>
        </div>
      </div>
    </div>
  );
}
