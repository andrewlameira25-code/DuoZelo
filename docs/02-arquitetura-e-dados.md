# 02 — Arquitetura Técnica e Modelagem de Dados

**Versão:** 1.1 (Stack: Next.js + Node/Express + MongoDB Atlas + Upstash Redis + Vercel + Render)

---

## 1. Topologia da Arquitetura

```mermaid
flowchart LR
    User["Usuário (Mobile/Desktop PWA)"] -->|HTTPS| CF["Cloudflare DNS/CDN"]
    CF --> Web["Next.js App Router (Vercel)"]
    Web -->|REST JSON + Cookies httpOnly| API["Node.js + Express + TS (Render)"]
    API --> Mongo["MongoDB Atlas (Mongoose 8)"]
    API --> Redis["Upstash Redis (BullMQ + Rate Limit + Cache)"]
    API --> Cloud["Cloudinary (Comprovantes/Anexos)"]
    API --> Resend["Resend (E-mails Transacionais)"]
    API --> WebPush["Web Push (VAPID)"]
    Cron["Render Cron / QStash"] -->|Dispara Jobs| API
```

### Separação de Responsabilidades
- **Vercel (`apps/web`):** Frontend Next.js 14+ (App Router), Tailwind CSS, shadcn/ui, Recharts, PWA (Serwist/Workbox).
- **Render (`apps/api`):** API REST em Node 20 + TypeScript + Express, regras de domínio, autenticação, workers BullMQ e agendamentos.
- **Pacote Compartilhado (`packages/shared`):** Schemas Zod, tipos TypeScript, constantes de domínio (enums, códigos de erro) e funções puras de formatação/cálculo monetário.
- **MongoDB Atlas (M0 → M10):** Persistência principal.
- **Upstash Redis:** Filas assíncronas (BullMQ), rate limiting distribuído, blacklist/rotação de refresh tokens e cache leve.
- **Cloudinary:** Upload seguro de comprovantes (imagens/PDF).

---

## 2. Estrutura do Monorepo

```text
/
├── apps/
│   ├── web/                        # Next.js (deploy na Vercel)
│   │   ├── src/
│   │   │   ├── app/                # App Router (rotas públicas, auth, dashboard)
│   │   │   ├── components/         # UI (shadcn) + componentes de domínio
│   │   │   ├── hooks/              # React Query / Zustand / offline sync
│   │   │   ├── lib/                # API client, formatadores, VAPID
│   │   │   └── styles/
│   │   └── public/                 # manifest.json, ícones PWA, sw
│   └── api/                        # Node/Express + TS (deploy no Render)
│       ├── src/
│       │   ├── config/             # env (Zod), mongo, redis, logger
│       │   ├── middlewares/        # authGuard, tenantGuard, validate, rateLimit, errorHandler
│       │   ├── modules/
│       │   │   ├── auth/
│       │   │   ├── couples/
│       │   │   ├── accounts/
│       │   │   ├── cards/
│       │   │   ├── categories/
│       │   │   ├── transactions/
│       │   │   ├── budgets/
│       │   │   ├── goals/
│       │   │   ├── debts/
│       │   │   ├── settlements/
│       │   │   ├── notifications/
│       │   │   └── audit/
│       │   ├── jobs/               # Workers BullMQ (recorrências, alertas, digest)
│       │   ├── utils/              # money, dates, crypto
│       │   ├── app.ts
│       │   └── server.ts
│       └── tests/                  # Vitest (unitários + integração)
├── packages/
│   └── shared/                     # Schemas Zod, DTOs, enums, motor de rateio puro
├── docs/                           # Documentação viva do sistema
├── docker-compose.yml              # MongoDB 7 (replica set p/ ACID) + Redis 7
├── pnpm-workspace.yaml
└── package.json
```

---

## 3. Modelagem de Dados (MongoDB / Mongoose 8)

### 3.1 Coleções e Índices Críticos

| Coleção | Campos Chave | Índices Obrigatórios |
|---|---|---|
| `users` | `nome`, `email`, `senhaHash (select:false)`, `rendaMensal`, `diaRecebimento`, `f2aAtivo`, `timezone`, `quietStart/End`, `verificadoEm`, `deletadoEm` | `{ email: 1 }` (unique) |
| `couples` | `nome`, `modeloDivisao`, `dataInicio`, `plano`, `status`, `acordo { tetoConsultaPrevia, valorLivreIndividual, regras }` | `{ status: 1 }` |
| `couple_users` | `coupleId`, `userId`, `papel`, `cotaPercentual`, `rendaConfirmadaPorAmbos`, `ativo` | `{ coupleId: 1, userId: 1 }` (unique), `{ userId: 1 }` |
| `invites` | `coupleId`, `token`, `email`, `expiraEm`, `status` | `{ token: 1 }` (unique), `{ expiraEm: 1 }` (TTL opcional) |
| `accounts` | `coupleId`, `donoId`, `nome`, `tipo`, `saldoInicial`, `saldoAtual`, `visibilidade`, `cor`, `ativa` | `{ coupleId: 1, ativa: 1 }` |
| `cards` | `coupleId`, `accountId`, `donoId`, `nome`, `bandeira`, `ultimosDigitos`, `limite`, `diaFechamento`, `diaVencimento` | `{ coupleId: 1 }` |
| `invoices` | `coupleId`, `cardId`, `competencia (YYYY-MM)`, `valor`, `status`, `vencimento` | `{ cardId: 1, competencia: 1 }` (unique), `{ coupleId: 1, status: 1 }` |
| `categories` | `coupleId`, `nome`, `icone`, `tipo`, `paiId`, `sistema` | `{ coupleId: 1, nome: 1 }` (unique) |
| `transactions` | `coupleId`, `contaId`, `cartaoId`, `faturaId`, `autorId`, `pagadorId`, `tipo`, `escopo`, `valor (centavos)`, `data`, `competencia`, `categoriaId`, `descricao`, `tags`, `anexoUrl`, `recorrenciaId`, `parcelaN/Total`, `visibilidade`, `deletedAt` | `{ coupleId: 1, data: -1 }`, `{ coupleId: 1, competencia: 1 }`, `{ contaId: 1, data: -1 }` |
| `recurrings` | `coupleId`, `contaId`, `cartaoId`, `tipo`, `escopo`, `valor`, `frequencia`, `dia`, `proximaData`, `ativa` | `{ ativa: 1, proximaData: 1 }` |
| `budgets` | `coupleId`, `mes (YYYY-MM)`, `categoriaId`, `teto`, `rollover` | `{ coupleId: 1, mes: 1, categoriaId: 1 }` (unique) |
| `goals` | `coupleId`, `nome`, `fotoUrl`, `valorAlvo`, `prazo`, `prioridade`, `status` | `{ coupleId: 1, status: 1 }` |
| `contributions` | `coupleId`, `goalId`, `userId`, `valor`, `data` | `{ goalId: 1, data: -1 }` |
| `debts` | `coupleId`, `credor`, `saldo`, `jurosAm`, `parcelas`, `parcelasRestantes`, `estrategia` | `{ coupleId: 1 }` |
| `settlements` | `coupleId`, `deUserId`, `paraUserId`, `valor`, `competencia`, `status`, `pagoEm` | `{ coupleId: 1, competencia: 1 }` |
| `notifications` | `userId`, `coupleId`, `tipo`, `titulo`, `corpo`, `canal`, `idempotencyKey`, `enviadaEm`, `lidaEm` | `{ userId: 1, lidaEm: 1 }`, `{ idempotencyKey: 1 }` (unique, sparse) |
| `notification_prefs` | `userId`, `evento`, `canal`, `ativo`, `ocultarValorTelaBloqueio` | `{ userId: 1, evento: 1, canal: 1 }` (unique) |
| `audits` (capped) | `coupleId`, `userId`, `entidade`, `entidadeId`, `acao`, `diff`, `ip`, `ua` | `{ coupleId: 1, createdAt: -1 }` |

### 3.2 Regras Arquiteturais de Dados
1. **Centavos Inteiros:** Todo valor financeiro (`valor`, `saldoInicial`, `saldoAtual`, `teto`, `limite`, `rendaMensal`) é inteiro representando centavos (`R$ 143,50` → `14350`). Evita erro de arredondamento IEEE-754.
2. **Transações ACID (`session.withTransaction`):** Obrigatório sempre que uma operação alterar mais de uma coleção (ex.: criar transação + atualizar `saldoAtual` da conta ou `valor` da fatura; quitar acerto + gerar transferência).
3. **Replica Set Local:** O `docker-compose.yml` de desenvolvimento deve subir o MongoDB 7 como **single-node Replica Set (`rs0`)**, pois transações ACID no MongoDB exigem Replica Set (no Atlas M0 isso já vem nativo).
4. **Soft Delete:** Transações nunca são removidas fisicamente (`deletedAt`). Consultas padrão filtram `deletedAt: { $exists: false }`.

---

## 4. Segurança e Isolamento Multi-Tenant

Como o MongoDB não possui Row Level Security (RLS) nativo, a segurança é garantida por defesa em profundidade:

1. **Autenticação JWT + Refresh Rotativo:**
   - Access Token: curta duração (`15 min`), trafegado via header `Authorization: Bearer` ou cookie seguro.
   - Refresh Token: duração `7 dias`, armazenado exclusivamente em cookie `httpOnly`, `Secure`, `SameSite=Lax/None` (conforme domínio), com rotação a cada uso e detecção de reutilização (revoga toda a família de tokens em caso de roubo).
2. **`tenantGuard` Obrigatório:**
   - Toda rota sob `/api/v1/couples/:coupleId/*` valida se existe vínculo ativo em `couple_users` para `(coupleId, req.user.id)`.
   - Injeta `req.coupleId` e `req.papel` no contexto da requisição; controllers **nunca** confiam em `coupleId` vindo livremente do body sem validação.
3. **Filtro de Privacidade Granular (`visibilityFilter`):**
   - Helper centralizado aplicado em consultas de contas e transações:
     ```ts
     // Transações visíveis para req.user.id:
     {
       coupleId: req.coupleId,
       deletedAt: { $exists: false },
       $or: [
         { visibilidade: 'compartilhada' },
         { autorId: req.user.id }
       ]
     }
     ```
   - Contas `agregada` retornam apenas `{ _id, nome, tipo, saldoAtual, visibilidade, donoId }` para o parceiro, bloqueando listagem de transações.
4. **Proteção de API:**
   - Validação dupla: `Zod` no middleware de entrada + Schema `Mongoose` no banco.
   - `helmet`, CORS estrito apontando apenas para a URL da Vercel, rate limiting por IP e por `userId` via Upstash Redis.
   - Sanitização contra NoSQL Injection (proibir operadores `$` em payloads de usuário via Zod estrito).

---

## 5. Parecer Arquitetural do Desenvolvedor Sênior (Riscos e Mitigações)

| Ponto de Atenção | Risco Técnico | Decisão Recomendada |
|---|---|---|
| **Render Free Tier (Cold Start)** | O plano gratuito do Render hiberna após 15 min de inatividade (~30–50s de cold start), violando `RNF04` (TTFB < 400ms) e impedindo workers contínuos. | Usar Free Tier apenas em dev/validação inicial; migrar para **Render Starter ($7/mês)** assim que iniciar testes com casais reais. |
| **Cookies cross-site (Vercel × Render)** | Domínios diferentes (`vercel.app` vs `onrender.com`) sofrem bloqueio de cookies `SameSite=None` em Safari/iOS. | Usar subdomínios sob o mesmo domínio raiz via Cloudflare (`app.dominio.com.br` → Vercel e `api.dominio.com.br` → Render) para cookies `first-party` (`SameSite=Lax`). |
| **MongoDB Atlas M0 (512 MB)** | Sem PITR real e limite de 500 conexões. | Suficiente para MVP (~100 casais). Configurar `maxPoolSize: 10` no Mongoose e planejar migração para M10 ao atingir receita. |
| **Sincronização Offline (PWA)** | Conflito de saldo e duplicidade de lançamento ao reconectar. | Implementar `clientMutationId` (UUID gerado no front) com índice único esparso em `transactions` para garantir idempotência na Fase 3. |
| **Motor de Rateio** | Regras complexas (proporcional, por categoria, mesada, híbrido) misturadas em controllers geram bugs graves. | Isolar o motor de rateio em `packages/shared/src/domain/split-engine.ts` como **funções puras**, com ≥ 90% de cobertura de testes unitários antes de plugar na UI. |
