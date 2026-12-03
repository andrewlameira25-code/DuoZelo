import Link from 'next/link';
import { HeartHandshake, ShieldCheck } from 'lucide-react';

export default function PrivacidadePage() {
  return (
    <div className="min-h-screen bg-sand-50 px-4 py-10 sm:px-6">
      <div className="mx-auto max-w-3xl rounded-2xl border border-sand-200 bg-white p-6 shadow-xs sm:p-10">
        <Link href="/" className="inline-flex items-center gap-2 text-brand-700">
          <span className="flex h-8 w-8 items-center justify-center rounded-xl bg-brand-700 text-white">
            <HeartHandshake className="h-4 w-4" />
          </span>
          <span className="text-base font-bold text-slate-900">DuoZelo</span>
        </Link>

        <div className="mt-6 flex items-center gap-2 text-brand-700">
          <ShieldCheck className="h-5 w-5" />
          <span className="text-xs font-bold uppercase tracking-wide">Conformidade LGPD</span>
        </div>
        <h1 className="mt-1 text-2xl font-extrabold text-slate-900">
          Política de Privacidade
        </h1>
        <p className="mt-1 text-xs text-slate-500">Última atualização: Dezembro de 2026</p>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-slate-700">
          <section>
            <h2 className="font-bold text-slate-900">1. Dados Coletados e Minimização</h2>
            <p className="mt-1">
              Coletamos apenas os dados estritamente necessários para o funcionamento do
              DuoZelo: nome, e-mail, senha (armazenada com hash criptográfico irreversível
              bcrypt) e os registros financeiros cadastrados voluntariamente por você. Nunca
              solicitamos nem armazenamos senhas bancárias.
            </p>
          </section>

          <section>
            <h2 className="font-bold text-slate-900">2. Privacidade Granular no Casal</h2>
            <p className="mt-1">
              Contas marcadas como <strong>Privadas</strong> são isoladas no servidor e
              jamais são exibidas em extratos, totais ou alertas do parceiro. Contas{' '}
              <strong>Agregadas</strong> exibem apenas o saldo consolidado, mantendo o
              extrato restrito ao titular dono da conta.
            </p>
          </section>

          <section>
            <h2 className="font-bold text-slate-900">3. Segurança e Pagamentos</h2>
            <p className="mt-1">
              Toda comunicação trafega criptografada via HTTPS/TLS. Pagamentos do plano
              Premium são processados em ambiente seguro pela <strong>InfinitePay</strong>;
              o DuoZelo não armazena números completos de cartão de crédito.
            </p>
          </section>

          <section>
            <h2 className="font-bold text-slate-900">
              4. Seus Direitos (LGPD — Lei nº 13.709/2018)
            </h2>
            <p className="mt-1">
              Você tem direito a acessar, corrigir, exportar (CSV) e excluir sua conta a
              qualquer momento diretamente na aba <strong>Contas & Casal</strong> do
              aplicativo. Ao excluir a conta, seus dados pessoais são anonimizados e todas
              as sessões são revogadas imediatamente.
            </p>
          </section>

          <section>
            <h2 className="font-bold text-slate-900">5. Encarregado de Dados (DPO)</h2>
            <p className="mt-1">
              Para exercer qualquer direito previsto na LGPD, escreva para:{' '}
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
