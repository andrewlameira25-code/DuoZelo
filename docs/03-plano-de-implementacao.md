# 03 — Plano de Implementação por Fases

**Versão:** 1.0  
**Metodologia:** Entregas incrementais verticalizadas (Back + Front + Testes + Deploy contínuo em cada fase).  
**Regra de Governança:** Nenhuma fase inicia implementação sem revisão/aprovação do Gerente do Projeto (Andrew). Toda entrega concluída passa por testes automatizados, documentação atualizada, `commit` e `push`.

---

## Visão Geral do Roadmap

| Fase | Nome | Foco Principal | Duração Estimada | Critério de Saída (Milestone) |
|---|---|---|---|---|
| **F0** | Fundação & Infraestrutura | Monorepo, CI/CD, Auth, Casal/Convite, Contas, Categorias, Lançamentos manuais, Dashboard base | 3–4 semanas | Casal cria conta, vincula parceiro, lança receitas/despesas e vê dashboard ao vivo (Vercel + Render). |
| **F1** | Valor Real do Casal | Motor de divisão, Acertos ("quem deve quem"), Orçamentos, Metas + Aportes, Recorrências | 3 semanas | Casal divide despesas automaticamente, acompanha teto mensal e simula/aporta em metas. |
| **F2** | Retenção & Relacionamento | Motor de alertas (Push/E-mail/In-app), Reunião Mensal, Acordo do Casal, Fluxo de caixa, Relatórios | 3 semanas | Sistema retém o casal ativamente via alertas inteligentes sem ruído e relatórios claros. |
| **F3** | Escala, Cartões & Monetização | Cartões/Faturas/Parcelamento, CSV/OFX, Dívidas (Bola de Neve/Avalanche), PWA Offline, Plano Premium | 4 semanas | Produto pronto para cobrar assinatura única para o casal com operação offline confiável. |
| **F4** | Diferenciais & Expansão | Open Finance, IA (categorização + linguagem natural), OCR, Gamificação, Módulo Generosidade | Contínuo | Diferenciação competitiva e aumento de LTV/conversão. |

---

## FASE 0 — Fundação & MVP Funcional (3–4 semanas)

**Objetivo:** Colocar a espinha dorsal segura em produção com fluxo ponta a ponta funcionando (modo solo e modo casal).

### Sprint 0.1 — Bootstrap, Infraestrutura e Segurança Base ✅
- [x] Inicializar repositório Git (`DuoZelo`) e estrutura de monorepo (`npm workspaces`: `packages/shared`, `apps/api`, `apps/web`).
- [x] Configurar conexão direta com **MongoDB Atlas** via `.env` (ignorado no Git) + `.env.example` versionado.
- [x] Configurar TypeScript estrito, Node LTS (`.node-version` = 22), GitHub Actions CI gratuito e Vitest nos pacotes.
- [x] Implementar boilerplate `apps/api`: validação de env (Zod), conexão MongoDB Atlas (com health check `/health` validando banco), `helmet`, CORS, `rateLimit`, logger estruturado, `authGuard`, `tenantGuard` e `errorHandler` padronizado.
- [x] Deploy contínuo no **Render** (`https://duozelo.onrender.com`) conectado ao **MongoDB Atlas** validado em produção.
- [x] Implementar boilerplate `apps/web` (Next.js 15 App Router + Tailwind CSS + PWA Manifest) consumindo `/health` da API em tempo real, pronto para deploy na **Vercel**.

### Sprint 0.2 — Autenticação, Perfil e Vínculo do Casal (`RF01, RF04–RF10`)
- [x] Módulo `auth`: cadastro com hash bcrypt (custo 12), login, JWT (15m) + refresh rotativo (`httpOnly` com detecção de reuso), logout e `/me`.
- [x] Módulo `couples`: criação automática de espaço solo no cadastro (`RF10`) em transação ACID, convite por link/token único válido por 7 dias (`RF06`), tela de aceite com resumo de privacidade (`RF07`) e alteração do modelo de divisão (`RN05`).
- [x] `tenantGuard` e trilha de `audit` imutável (`capped`) para eventos críticos (`login`, `create`, `update`, `invite_accept`).
- [x] Telas Web (`/cadastro`, `/login`, `/convite/[token]`, `/app`) integradas à API com refresh automático de sessão.
- [ ] Confirmação de e-mail / recuperação de senha via Resend (`RF01`/`RF04`), onboarding guiado em 5 passos (`RF08`) e dissolução de vínculo (`RF09`) — *próxima iteração / após contas e transações*.

### Sprint 0.3 — Contas, Categorias e Lançamentos Manuais (`RF13, RF15–RF17, RF26, RN01–RN02, RN06, RN08–RN09`) ✅
- [x] Módulo `accounts`: CRUD de contas com privacidade granular (`privada | agregada | compartilhada`) e saldo inicial/atual em centavos inteiros.
- [x] Módulo `categories`: seed automático de categorias padrão (PT-BR) + CRUD customizado com reatribuição ACID para "Outros" na exclusão (`RN09`).
- [x] Módulo `transactions`: criação e estorno de receita, despesa e transferência neutra (`RN02`) usando **MongoDB Transactions (ACID)**; soft delete (`deletedAt`); filtro rigoroso de privacidade (`RN06`).
- [x] UI Mobile-First em `/app`: resumo mensal (saldo consolidado, receitas, despesas, balanço), gestão de contas, extrato filtrável por mês/escopo e modal de lançamento rápido em **≤ 3 toques** (`RF15`).

### Sprint 0.4 — Dashboard Base e Validação de F0 (`RF53, RF55, RF58`) ✅
- [x] Endpoint agregado `/dashboard/analytics`: despesas por categoria no mês + linha do tempo de auditoria recente (`RF55, RF58`).
- [x] Tela de Dashboard responsivo + Extrato filtrável + barras de Despesas por Categoria + gestão rápida de categorias + Auditoria visível.
- [x] Testes unitários e de integração dos middlewares (`authGuard`, `tenantGuard`, `visibilityFilter`) e regras financeiras.

**Critério de Aceite (DoD — F0):** ✅ Atingido em produção (Vercel + Render + MongoDB Atlas).

---

## FASE 1 — Valor Real do Casal (3 semanas) ✅

**Objetivo:** Entregar o diferencial "casal-first": divisão justa, acerto sem atrito, orçamento e metas.

### Sprint 1.1 — Motor de Divisão e Acertos (`RF48–RF51, RN04–RN05`) ✅
- [x] Implementar `split-engine` em `packages/shared/src/domain/split-engine.ts` cobrindo os 6 modelos (`junto`, `50-50`, `proporcional`, `por-categoria`, `mesada`, `hibrido`) com testes unitários cobrindo centavos ímpares e todos os cenários.
- [x] Edição de renda mensal em `PATCH /api/v1/auth/me` para cálculo proporcional.
- [x] Módulo `settlements`: cálculo automático de "quem deve quem" no mês, botão **Acertar Contas** e histórico imutável de acertos (`Settlement`).

### Sprint 1.2 — Orçamento Mensal e Recorrências (`RF19, RF28, RF31, RF34`) ✅
- [x] Módulo `budgets`: orçamento mensal por categoria, cálculo de percentual consumido, semáforo (verde/amarelo/laranja/vermelho) e **valor diário disponível**.
- [x] Módulo `recurrings`: cadastro de receitas/despesas fixas + processamento idempotente do mês (`POST /recurrings/process`) — custo R$ 0 (sem depender de Cron pago).
- [x] Aba **Orçamento & Fixas** no frontend.

### Sprint 1.3 — Metas e Sonhos do Casal (`RF35–RF39, RF41`) ✅
- [x] Módulo `goals` + `contributions`: CRUD de metas com templates pré-definidos (reserva 6 meses `RN10`, casamento, casa, viagem), cálculo automático de aporte mensal necessário e histórico de quem aportou quanto.
- [x] Simulador interativo ("e se guardarmos R$ X a mais?") e celebração visual ao atingir 100%.

**Critério de Aceite (DoD — F1):** ✅ Motor de rateio validado com casos de borda; fechamento mensal + orçamento + recorrências + metas operando ponta a ponta.

---

## FASE 2 — Retenção, Alertas & Relacionamento (3 semanas) ✅

**Objetivo:** Transformar o app em hábito semanal do casal, com comunicação não acusatória (`RF62`).

### Sprint 2.1 — Motor de Notificações Inteligente (`Seção 7, RN-N5, RN-N6`) ✅
- [x] Central de Notificações In-App (custo R$ 0,00) com avaliação automática idempotente (`idempotencyKey`) e linguagem não acusatória (`RN-N5`).
- [x] Gatilhos ativos: orçamento em 80% e 100% (`RF34`), lançamento comum acima do teto do Acordo do Casal (`RF52`) e marcos positivos de metas (50% e 100%).
- [ ] Web Push (VAPID) + Resend (e-mail) — *pronto para plugar quando ativarmos credenciais VAPID/Resend Free*.

### Sprint 2.2 — Acordo do Casal e Reunião Financeira Mensal (`RF59, RF61`) ✅
- [x] Módulo **Acordo do Casal**: teto de consulta prévia, valor livre individual, dia da reunião e compromisso com assinatura digital de ambos os titulares.
- [x] Módulo **Reunião Financeira Mensal**: geração automática da pauta (3 vitórias, 2 pontos de atenção, 1 decisão sugerida) + registro de ata e histórico mensal.

### Sprint 2.3 — Fluxo de Caixa Projetado e Relatórios (`RF54, RF56–RF57`) ✅
- [x] Projeção de fluxo de caixa (30/60/90 dias) baseada em saldo atual + recorrências fixas, com alerta de risco de saldo negativo.
- [x] Relatório "Raio-X do Casal" (taxa de poupança, carga de fixos, total em metas) + **Semáforo da Saúde Financeira (0–100)**.
- [x] Exportação **CSV UTF-8 (Excel PT-BR)** + impressão/PDF nativo.

**Critério de Aceite (DoD — F2):** ✅ Alertas idempotentes sem ruído, acordo assinado, reunião mensal com ata e exportação CSV operando a custo R$ 0,00.

---

## FASE 3 — Escala, Cartões, Dívidas, Importação CSV & InfinitePay ✅

**Objetivo:** Fechar lacunas de uso diário real no Brasil (cartão de crédito, parcelamento, dívidas, CSV) e habilitar monetização via InfinitePay (custo fixo R$ 0).

### Sprint 3.1 — Cartões de Crédito, Faturas e Parcelamento (`RF14, RF18, RF27, RN03`) ✅
- [x] Motor puro `invoice-engine.ts` em `@duozelo/shared` (fechamento, virada de ano/fevereiro, parcelamento em centavos inteiros) com testes unitários.
- [x] Módulo `cards` + `invoices`: compras no crédito (1x a 48x) sem debitar saldo bancário no ato (`RN03`) + conciliação/pagamento de fatura em transação ACID (`RF27`).

### Sprint 3.2 — Importação CSV, Dívidas e Otimização (`RF21, RF42–RF44, RNF04`) ✅
- [x] Importador CSV (`POST /transactions/import`) com detecção automática de duplicatas via hash determinístico (`importHash`).
- [x] Módulo `debts` + motor puro `debt-engine.ts`: comparativo matemático **Bola de Neve × Avalanche** + alerta contra pagamento mínimo do cartão.
- [x] Endpoint unificado `GET /dashboard/bootstrap` reduzindo 14+ requisições do `/app` para 1 única chamada HTTP (`RNF04`).

### Sprint 3.3 — Monetização via InfinitePay, Feature Gating & Trial 14d (`RF67–RF68, RF70`) ✅
- [x] Módulo `billing` integrado ao Checkout Integrado da **InfinitePay** (Passe Mensal 30d e Passe Anual 365d em PIX taxa zero ou Cartão 12x), com webhook + validação ativa obrigatória em `/payment_check` e liberação simultânea para ambos os titulares (`planoExpiraEm`).
- [x] **Trial grátis de 14 dias (`trialExpiraEm`)** automático para novos espaços + **Feature Gating no backend (`planGuard.ts`)** impondo limites do Plano Free (2 contas, 1 cartão, 3 orçamentos, 1 meta, modelos básicos) e protegendo recursos Premium com HTTP `402`.
- [x] Banner dinâmico de Trial/Free no `/app` + tabela comparativa **Free × Casal Premium** no `BillingCard` + suporte a `planoVitalicio` (Fundador).
- [ ] PWA Offline com IndexedDB (`RNF07`), Login Google / 2FA (`RF02–RF03`) e Painel Admin SaaS (`RF69`) — *backlogged para pós-validação comercial*.

**Critério de Aceite (DoD — F3):** ✅ Parcelamento, faturas, bola de neve/avalanche, CSV e integração InfinitePay validados em build e testes automatizados a custo R$ 0,00.

---

## FASE 4 — Diferenciais & Expansão Contínua (Escopo R$ 0 ✅)

### Entregue a Custo R$ 0,00 ✅
- [x] **Módulo Generosidade & Mordomia (`RF65` — desativado por padrão, ativável em 1 clique):** dízimos com sugestão de 10% sobre receitas, ofertas, doações e princípio/versículo do mês.
- [x] **Entrada por Linguagem Natural + Auto-Categorização Local (`RF24–RF25`):** motor `nl-parser.ts` em PT-BR (sem custo de API de LLM) + barra interativa na Visão Geral.
- [x] **Comentários & Emojis por Transação (`RF60`):** conversa contextual direto no extrato.
- [x] **Gamificação Positiva + Trilha Educativa Curta (`RF63–RF64`):** selos dinâmicos do casal e pílulas de 2 min.
- [x] **Ícones PWA oficiais (`/icon.svg`) + Detalhamento de compras por fatura.**

### Itens Pagos / Pós-Tração (Não contratados — aguardam orçamento/validação comercial)
- [ ] **Open Finance (`RF22` — Pluggy/Belvo):** contratação somente após validação de unit economics.
- [ ] **OCR de Cupom Fiscal via Vision API / LLM paga (`RF23`):** ativar apenas com base pagante no Casal Premium.

---

## Estratégia de Qualidade, Testes e CI/CD

- **Testes Unitários (Vitest):** ≥ 80% de cobertura nas regras de negócio (`split-engine`, cálculo de faturas, bola de neve/avalanche, projeção de metas).
- **Testes de Integração:** rotas críticas da API rodando contra MongoDB em memória/container, validando especialmente `tenantGuard` e privacidade granular.
- **Testes E2E (Playwright — a partir da F1):** fluxos críticos (cadastro, convite/aceite, lançamento, acerto).
- **Pipeline GitHub Actions:** lint + typecheck + testes automatizados em todo push/PR; deploy automático na Vercel e Render somente se o CI passar.

---

## Decisões Pendentes para Iniciar a Fase 0

1. **Nome oficial do produto:** *Dois por Um*, *Nossa Conta*, *Aliança Financeira* ou outro?
2. **Repositório remoto (GitHub):** Já existe um repositório criado para configurarmos `git remote` e CI/CD, ou devemos inicializar localmente agora?
3. **Contas de infraestrutura:** Já possui contas prontas (MongoDB Atlas, Upstash, Vercel, Render, Resend) ou vamos rodar 100% local (Docker) primeiro na Sprint 0.1 e conectar a nuvem na sequência?
4. **Módulo Generosidade (`RF65`):** Manter na Fase 4 ou antecipar uma versão enxuta já na Fase 1/2 como diferencial de posicionamento?
