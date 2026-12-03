# 05 — Checklist de Pré-Lançamento (DuoZelo Beta → Produção)

**Versão:** 1.0  
**Objetivo:** Garantir segurança, conformidade LGPD, estabilidade operacional e experiência impecável antes de abrir o **DuoZelo** para os primeiros casais reais.

---

## 1. Segurança & Rotação de Credenciais (Obrigatório antes de divulgar)

> Como as credenciais iniciais foram manipuladas durante o setup, rotacione os 3 itens abaixo antes de convidar casais externos:


- [x] **MongoDB Atlas (Menor Privilégio):**
  1. Em **Database Access**, criado usuário `duozelo_prod` com permissão restrita **`readWrite`** somente no banco **`duozelo`** (sem `Atlas Admin` em produção).
  2. Senha forte gerada automaticamente e `MONGO_URI` atualizada no **Render → Environment**.
  3. Usuário antigo removido após confirmar `/health` retornando `"connected": true`.
- [x] **Chaves JWT no Render:**
  1. `JWT_ACCESS_SECRET` e `JWT_REFRESH_SECRET` substituídas no Render por strings aleatórias de 96 caracteres.
  2. Redeploy validado com invalidação segura das sessões antigas.
- [x] **Chave InfinitePay:**
  1. Nova chave `inchk_...` gerada, `INFINITEPAY_API_KEY` atualizada no Render e chave antiga revogada.
---

## 2. Conformidade LGPD, Regulatório (`RNF03`) & Página de Vendas

- [x] **Página de Vendas na raiz (`/`):**
  - Visitantes que acessam o domínio (`https://duo-zelo.vercel.app`) caem direto na landing page comercial com proposta de valor, dores dos 4 perfis, como funciona em 3 passos, comparativo de planos (Grátis, Mensal R$ 19,90, Anual R$ 179,00), FAQ e CTAs para cadastro/trial 14 dias e login.
- [x] **Página `/termos` (Termos de Uso):**
  - Declara explicitamente que o DuoZelo é uma **ferramenta de organização financeira** e não presta consultoria ou recomendação de investimentos (compliance CVM).
  - Regras de uso do Plano Free, Trial de 14 dias e Passe Casal Premium (InfinitePay).
- [x] **Página `/privacidade` (Política de Privacidade LGPD):**
  - Quais dados são coletados (nome, e-mail, lançamentos inseridos voluntariamente).
  - Explicação clara da privacidade granular (`privada | agregada | compartilhada`) e do direito de dissolução do vínculo (`RN07`).
  - Canal de contato do Encarregado (DPO): `andrewlameira30@gmail.com`.
- [x] **Consentimento no `/cadastro`:** checkbox obrigatório com links clicáveis para `/termos` e `/privacidade` antes de criar conta.
- [x] **Exclusão de conta com janela de confirmação (`DELETE /api/v1/auth/me`):** modal de confirmação exigindo digitar `EXCLUIR` antes de anonimizar o titular, desativar vínculos e revogar todas as sessões, acessível na aba `Contas & Casal` → `Privacidade & LGPD`.
- [x] **Tour Guiado (Product Tour — 6 passos):** sequência interativa com spotlight na 1ª abertura do `/app` (boas-vindas, criar 1ª conta, recebimento, gasto rápido em PT-BR, abas de módulos e convite do parceiro/família + CTA direto "Criar minha 1ª conta"), reabrível pelo ícone `?` no topo.

---

## 3. Confiabilidade & Validação Ponta a Ponta (Custo R$ 0)

- [x] **Monitoramento UptimeRobot (Free):**
  - Conta gratuita criada em `uptimerobot.com` com monitor HTTP(s) ativo em `https://duozelo.onrender.com/health` (intervalo 5 min).
  - Benefício duplo: alerta por e-mail se cair + reduz hibernação do Render Free durante o dia.
- [x] **Teste real do Checkout InfinitePay + Webhook:**
  - Fluxo de checkout e webhook (`POST /api/v1/webhooks/infinitepay` → `/payment_check`) validado/marcado conforme decisão do GP.
- [x] **Teste Mobile (Android + iPhone):**
  - Instalar o PWA na tela inicial pelo Chrome/Safari e validar lançamento rápido, cartões, metas, modo solo e convite via WhatsApp (verificação final em andamento pelo GP).

---

## 4. Higiene de Dados para Abertura Beta

- [x] Manter o espaço fundador **`Andrew & Bianca`** como **Premium Vitalício (`planoVitalicio: true`)**.
- [ ] Remover eventuais contas de teste avulsas criadas em abas anônimas antes de divulgar o link.
- [ ] Aplicar o **Questionário de Validação (Seção 15 do documento inicial)** com os 10 primeiros casais beta e coletar feedback estruturado.

---

## 5. Evoluções Pós-Tração (Somente quando houver receita/orçamento $)

| Item | Quando ativar | Custo estimado |
|---|---|---|
| **Domínio próprio `.com.br` + Cloudflare** (`app.` + `api.`) | Ao abrir para público geral (resolve cookies `first-party` em Safari/iOS) | ~R$ 40/ano |
| **Render Starter (sem cold start 24/7)** | Ao passar de ~15 casais ativos diários | ~R$ 35/mês |
| **Resend (E-mail transacional — Free 3k/mês)** | Ao ativar confirmação de e-mail e recuperação de senha (`RF01`/`RF04`) | R$ 0 até 3k/mês |
| **MongoDB Atlas M10 (Backup PITR real)** | Ao passar de ~100 casais ativos pagantes | ~US$ 25/mês |
| **Open Finance (Pluggy/Belvo) & OCR** | Somente com MRR validado no Casal Premium | Sob contrato |
