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

### Sprint 0.4 — Dashboard Base e Validação de F0 (`RF53, RF55, RF58`)
- [ ] Endpoint agregado de dashboard (saldo consolidado respeitando visibilidade, resumo receitas × despesas do mês, últimas transações).
- [ ] Tela de Dashboard responsivo + tela de Extrato com filtros (período, categoria, escopo, pessoa) + histórico de auditoria por lançamento.
- [ ] Testes unitários e de integração dos middlewares (`authGuard`, `tenantGuard`, `visibilityFilter`) e transações ACID.

**Critério de Aceite (DoD — F0):**
- Zero vazamento de dados entre `coupleId` diferentes ou contas `privada` (comprovado por testes automatizados).
- Cadastro → Convite → Aceite → Lançamento → Dashboard funcionando em produção (Vercel + Render).

---

## FASE 1 — Valor Real do Casal (3 semanas)

**Objetivo:** Entregar o diferencial "casal-first": divisão justa, acerto sem atrito, orçamento e metas.

### Sprint 1.1 — Motor de Divisão e Acertos (`RF48–RF51, RN04–RN05`)
- [ ] Implementar `split-engine` em `packages/shared` cobrindo os 6 modelos (`junto`, `50-50`, `proporcional`, `por-categoria`, `mesada`, `hibrido`) com cobertura de testes ≥ 90%.
- [ ] Fluxo de confirmação mútua de renda para o modelo `proporcional` (`RN04`).
- [ ] Módulo `settlements`: cálculo automático de "quem deve quem" no mês, botão **Acertar Contas** (gera transferência vinculada) e histórico imutável de fechamentos mensais.

### Sprint 1.2 — Orçamento Mensal e Recorrências (`RF19, RF28, RF31, RF34`)
- [ ] Módulo `budgets`: orçamento mensal por categoria, cálculo de percentual consumido, semáforo (verde/amarelo/vermelho) e **valor diário disponível**.
- [ ] Módulo `recurrings`: cadastro de receitas/despesas fixas e assinaturas + job diário (BullMQ/Cron) que materializa os lançamentos com idempotência.
- [ ] Telas de Orçamento e Recorrências no frontend.

### Sprint 1.3 — Metas e Sonhos do Casal (`RF35–RF39, RF41`)
- [ ] Módulo `goals` + `contributions`: CRUD de metas com templates pré-definidos (reserva 6 meses `RN10`, casamento, casa, viagem, etc.), cálculo automático de aporte mensal necessário e histórico de quem aportou quanto.
- [ ] Simulador interativo ("e se guardarmos R$ X a mais?") e celebração visual ao atingir 100%.

**Critério de Aceite (DoD — F1):**
- Motor de rateio validado com casos de borda (divisão de centavos ímpares sem perda de 1 centavo).
- Fechamento mensal + acerto funcionando ponta a ponta com histórico imutável.

---

## FASE 2 — Retenção, Alertas & Relacionamento (3 semanas)

**Objetivo:** Transformar o app em hábito semanal do casal, com comunicação não acusatória (`RF62`).

### Sprint 2.1 — Motor de Notificações Inteligente (`Seção 7, RN-N1 a RN-N7`)
- [ ] Infraestrutura BullMQ + Web Push (VAPID) + Resend (React Email) + Central In-app.
- [ ] Regras obrigatórias: *quiet hours*, *digest* diário (máx. 1 push não crítico/dia), opt-in granular por evento/canal, mascaramento na tela de bloqueio (`RN-N4`) e idempotência (`RN-N6`).
- [ ] Gatilhos prioritários: vencimentos (5d/2d/dia), orçamento 80%/100%, risco de saldo negativo, marco de meta, resumo semanal (domingo 19h) e alertas críticos de segurança.

### Sprint 2.2 — Acordo do Casal e Reunião Financeira Mensal (`RF59, RF61, RF66`)
- [ ] Módulo **Acordo do Casal**: teto de consulta prévia, valor livre individual e regras combinadas com aceite digital dos dois titulares.
- [ ] Módulo **Reunião Financeira Mensal**: geração automática da pauta (3 vitórias, 2 alertas, 1 decisão) + registro de ata e agendamento no **Calendário Financeiro**.

### Sprint 2.3 — Fluxo de Caixa Projetado e Relatórios (`RF54, RF56–RF57`)
- [ ] Projeção de fluxo de caixa (30/60/90 dias) baseada em saldo atual + recorrências + faturas futuras.
- [ ] Relatório "Raio-X do Casal" (% de contribuição, carga de fixos, taxa de poupança) com linguagem neutra.
- [ ] Exportação CSV e PDF (via `pdfkit` no backend, leve para o Render).

**Critério de Aceite (DoD — F2):**
- Zero alertas duplicados e respeito comprovado a *quiet hours* e privacidade na tela de bloqueio.
- Exportação PDF/CSV validada em produção.

---

## FASE 3 — Escala, Cartões, Dívidas, PWA Offline & Monetização (4 semanas)

**Objetivo:** Fechar lacunas de uso diário real no Brasil (cartão de crédito, parcelamento, dívidas) e habilitar receita recorrente.

### Sprint 3.1 — Cartões de Crédito, Faturas e Parcelamento (`RF14, RF18, RF27, RN03`)
- [ ] Módulo `cards` + `invoices`: cálculo automático da competência da fatura com base no `diaFechamento`.
- [ ] Parcelamento gerando N lançamentos vinculados às faturas futuras em transação ACID.
- [ ] Conciliação/pagamento de fatura gerando transferência automática da conta escolhida.

### Sprint 3.2 — Importação CSV/OFX, Anexos e Dívidas (`RF20–RF21, RF42–RF44, RF46`)
- [ ] Upload de comprovantes via Cloudinary (signed URLs) com limite de tamanho/tipo.
- [ ] Importador CSV e OFX (`ofx-js`) com mapeamento de colunas e detecção de duplicatas por hash `(coupleId, contaId, data, valor, descricao)`.
- [ ] Módulo `debts`: cadastro de dívidas + comparativo matemático **Bola de Neve × Avalanche** + gráfico de evolução do patrimônio líquido.

### Sprint 3.3 — PWA Offline e Segurança Avançada (`RF02–RF03, RNF07`)
- [ ] Service Worker (Serwist) + fila offline em IndexedDB para registrar lançamentos sem internet com `clientMutationId` idempotente.
- [ ] Login Google + 2FA opcional (TOTP).

### Sprint 3.4 — Monetização e Painel Admin (`RF67–RF70`)
- [ ] Integração de assinatura única por casal (Stripe / Asaas / Mercado Pago) com webhooks idempotentes e feature gating (Free × Premium).
- [ ] Painel Admin com métricas de ativação a dois (D7), retenção, churn e suporte com dados financeiros mascarados.

**Critério de Aceite (DoD — F3):**
- Parcelamento e fechamento de fatura auditados por testes unitários (incluindo virada de ano e fevereiro).
- Lançamento offline sincroniza sem duplicidade ao reconectar.
- Assinatura única libera acesso Premium para ambos os titulares.

---

## FASE 4 — Diferenciais & Expansão Contínua (Pós-Tração)

Escopo priorizado conforme feedback real dos primeiros 100 casais:
1. **Módulo Generosidade (opcional, ativável — `RF65`):** dízimo/ofertas como primeira linha do orçamento, metas de doação e princípios de mordomia.
2. **IA de Categorização e Entrada por Linguagem Natural (`RF24–RF25`):** regras aprendidas + parser via LLM com cache no Redis.
3. **OCR de Cupom Fiscal (`RF23`):** leitura automatizada via Vision API / Cloudinary AI.
4. **Open Finance (`RF22`):** integração Pluggy/Belvo exclusiva para plano Premium (após validação de unit economics).
5. **Engajamento (`RF60, RF63–RF64`):** comentários/emojis por transação, trilha educativa (pílulas de 2 min), gamificação positiva e Cofre de Documentos / Plano de Sucessão.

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
