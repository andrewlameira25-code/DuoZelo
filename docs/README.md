# Documentação do Sistema — DuoZelo

> **Propósito:** Repositório central de especificação, arquitetura e planejamento do **DuoZelo** (Sistema Web de Gestão Financeira para Casais). Estruturado de forma modular para consulta rápida pelo Gerente do Projeto (Andrew), desenvolvedores e ferramentas de IA para análise técnica ou auditoria.

---

## Mapa da Documentação

| Arquivo | Conteúdo | Público-alvo |
|---|---|---|
| [01-requisitos-e-dominio.md](./01-requisitos-e-dominio.md) | Visão do produto, personas, papéis/permissões, modelos de divisão financeira, requisitos funcionais (RF01–RF70), regras de negócio (RN01–RN10), alertas e RNFs. | Produto, Negócio, QA, IA |
| [02-arquitetura-e-dados.md](./02-arquitetura-e-dados.md) | Stack aprovada (Next.js + Node/Express + MongoDB Atlas + Upstash Redis + Vercel + Render), topologia, modelagem Mongoose, segurança multi-tenant (`tenantGuard`), transações ACID e parecer arquitetural sênior. | Engenharia, Segurança, DevOps, IA |
| [03-plano-de-implementacao.md](./03-plano-de-implementacao.md) | Roadmap executivo fatiado em 5 fases (F0 a F4), detalhamento de módulos, entregas, critérios de aceite (DoD), estratégia de testes, pipeline de deploy e pontos de decisão. | Gerente do Projeto, Engenharia |
| [04-deploy-e-infraestrutura.md](./04-deploy-e-infraestrutura.md) | Guia operacional de configuração do MongoDB Atlas, Render (API), Vercel (Web), variáveis de ambiente e checklist de segurança. | DevOps, Engenharia, Gerente do Projeto |
| [05-checklist-pre-lancamento.md](./05-checklist-pre-lancamento.md) | Checklist executivo de pré-lançamento beta: rotação de credenciais, LGPD, UptimeRobot, validação InfinitePay e marcos de escala. | Gerente do Projeto, Segurança, Produto |
| [06-kit-marketing-e-modelo-de-negocio.md](./06-kit-marketing-e-modelo-de-negocio.md) | Dossiê completo de modelo de negócio, preços, 4 personas, catálogo de funcionalidades, quebra de objeções, roteiros de anúncios, compliance CVM/LGPD e ativos oficiais. | Marketing, Tráfego, Copywriter, IA |
| [07-requisitos-painel-admin.md](./07-requisitos-painel-admin.md) | Especificação do Painel Administrativo (`/admin`): controle de acesso `ADMIN_EMAILS`, métricas de cadastros/logins (DAU/WAU/MAU/Trimestre), funil/MRR, adoção, ações manuais e blindagem LGPD. | Gerente do Projeto, Engenharia, Produto |

---

## Convenções do Projeto

- **Produto:** DuoZelo
- **Repositório:** `https://github.com/andrewlameira25-code/DuoZelo.git`
- **Idioma da documentação e domínio:** Português (PT-BR).
- **Monorepo (npm workspaces):** `apps/web` (Next.js PWA → Vercel), `apps/api` (Node/Express → Render), `packages/shared` (schemas Zod, tipos e utilitários compartilhados).
- **Moeda e precisão:** Valores monetários armazenados sempre como inteiros em **centavos** (`BRL`). Nunca utilizar ponto flutuante (`float`) em cálculos financeiros.
- **Datas e fuso:** Persistência em **UTC**; exibição configurável em `America/Sao_Paulo` / `America/Belem`.
- **Segurança Multi-Tenant:** Isolamento obrigatório por `coupleId` via middleware `tenantGuard` + filtro de privacidade granular (`privada` | `agregada` | `compartilhada`).
- **Controle de versão:** Alterações só são executadas após aprovação do plano; cada entrega concluída deve ser versionada (`commit` + `push`) para validação imediata em ambiente de homologação/produção.
