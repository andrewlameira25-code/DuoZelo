# 05 — Checklist de Pré-Lançamento (DuoZelo Beta → Produção)

**Versão:** 1.0  
**Objetivo:** Garantir segurança, conformidade LGPD, estabilidade operacional e experiência impecável antes de abrir o **DuoZelo** para os primeiros casais reais.

---

## 1. Segurança & Rotação de Credenciais (Obrigatório antes de divulgar)

> Como as credenciais iniciais foram manipuladas durante o setup, rotacione os 3 itens abaixo antes de convidar casais externos:

- [ ] **MongoDB Atlas (Menor Privilégio):**
  1. Em **Database Access**, crie um novo usuário (ex.: `duozelo_prod`) com permissão restrita **`readWrite`** somente no banco **`duozelo`** (não usar `Atlas Admin` em produção).
  2. Gere uma senha forte nova e atualize `MONGO_URI` no **Render → Environment**.
  3. Remova o usuário antigo após confirmar `/health` retornando `"connected": true`.
- [ ] **Chaves JWT no Render:**
  1. Substitua `JWT_ACCESS_SECRET` e `JWT_REFRESH_SECRET` no Render por novas strings aleatórias de ≥ 48 caracteres.
  2. Salve e aguarde o redeploy (sessões antigas serão invalidadas com segurança).
- [ ] **Chave InfinitePay:**
  1. No app/painel da InfinitePay (*Vendas → Checkout → Configurações*), gere uma nova chave `inchk_...`, atualize `INFINITEPAY_API_KEY` no Render e revogue a chave antiga.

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
- [x] **Exclusão de conta em 1 clique (`DELETE /api/v1/auth/me`):** anonimização/exclusão lógica imediata do titular, desativação de vínculos e revogação de todas as sessões, acessível na aba `Contas & Casal` → `Privacidade & LGPD`.

---

## 3. Confiabilidade & Validação Ponta a Ponta (Custo R$ 0)

- [ ] **Monitoramento UptimeRobot (Free):**
  - Criar conta gratuita em `uptimerobot.com` e adicionar monitor HTTP(s) em `https://duozelo.onrender.com/health` (intervalo 5 min).
  - Benefício duplo: alerta por e-mail se cair + reduz hibernação do Render Free durante o dia.
- [ ] **Teste real do Checkout InfinitePay + Webhook:**
  - Realizar 1 pagamento de teste (ou verificar webhook no log do Render) confirmando que `POST /api/v1/webhooks/infinitepay` → `/payment_check` ativa `plano: "premium"` e `planoExpiraEm` automaticamente.
- [ ] **Teste Mobile (Android + iPhone):**
  - Instalar o PWA na tela inicial pelo Chrome/Safari e validar lançamento rápido, cartões, metas, modo solo e convite via WhatsApp.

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
