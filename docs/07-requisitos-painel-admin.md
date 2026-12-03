# 07 — Requisitos do Painel Administrativo (Backoffice DuoZelo)

**Versão:** 1.0  
**Rota Web:** `/admin`  
**Prefixo API:** `/api/v1/admin/*`  
**Objetivo:** Permitir ao Gerente do Projeto / Operação acompanhar em tempo real o crescimento de cadastros, frequência de logins por período (Dia, Semana, Mês, Trimestre, Semestre, Ano e intervalo personalizado), conversão Trial → Casal Premium, saúde do produto e gestão de cortesias/suporte — com **privacidade LGPD absoluta** (sem expor valores financeiros pessoais dos usuários).

---

## 1. Requisitos Não-Funcionais & Segurança

- **RNF-ADM01 — Controle de Acesso por Lista de Administradores (`adminGuard`):**
  - Middleware dedicado `adminGuard` (executado após `authGuard`) valida se `req.auth.email` está contido na lista `ADMIN_EMAILS` configurada via variável de ambiente no backend (padrão inicial: `andrewlameira30@gmail.com`).
  - Qualquer usuário fora dessa lista recebe `403 Forbidden` (`ADMIN_FORBIDDEN`).
  - Nenhum usuário comum pode se autopromover a administrador via API.
- **RNF-ADM02 — Privacidade LGPD Zero-Extrato:**
  - O painel **NUNCA** retorna saldos, extratos, valores de transações, dívidas ou nomes de credores/metas.
  - Retorna exclusivamente métricas agregadas e metadados cadastrais/operacionais (nome, e-mail, datas de criação/login, modo solo/casal, status de plano e contagens de registros).
- **RNF-ADM03 — Trilha de Auditoria Administrativa:**
  - Ações manuais (ex.: conceder/revogar Premium Vitalício ou estender trial) gravam registro em `AuditModel`.
- **RNF-ADM04 — Performance & Custo R$ 0,00:**
  - Consultas executadas via agregações otimizadas no MongoDB Atlas com índices em `User.ultimoLoginEm` e `Audit.{ acao, createdAt }`.

---

## 2. Requisitos Funcionais (RF-ADM01 a RF-ADM08)

| ID | Requisito | Descrição |
|---|---|---|
| **RF-ADM01** | **Base de Usuários & Espaços** | Total de usuários cadastrados (ativos × excluídos via LGPD), novos cadastros no período, espaços em Modo Solo × Casais Vinculados (2 titulares) e taxa de conversão Solo → Casal (%). |
| **RF-ADM02** | **Logins & Usuários Ativos por Período** | Filtro de período (`Hoje`, `7d`, `30d`, `90d / Trimestre`, `180d`, `365d` e `Personalizado De/Até`) exibindo **DAU (Dia)**, **WAU (Semana)**, **MAU (Mês)**, **QAU (Trimestre)**, **Total de logins no período**, **Usuários únicos logados no período**, **Stickiness (DAU/MAU %)** e **Inativos há >14 dias / >30 dias**. |
| **RF-ADM03** | **Evolução Temporal (Série Diária)** | Gráfico comparando **Novos Cadastros × Usuários Únicos com Login** ao longo do período filtrado. |
| **RF-ADM04** | **Funil Comercial, Planos & MRR** | Distribuição de espaços por status (`Trial Ativo`, `Free / Trial Expirado`, `Premium Mensal`, `Premium Anual`, `Vitalício`), cálculo de **MRR estimado**, taxa de conversão Trial → Pago e lista de **Trials expirando nos próximos 3 dias**. |
| **RF-ADM05** | **Adoção por Módulo (Sem Valores)** | Contagem agregada de lançamentos no período, contas, cartões, metas, dívidas e reuniões de casal para medir engajamento real por recurso. |
| **RF-ADM06** | **Tabela Pesquisável de Usuários & Espaços** | Busca por nome/e-mail e filtros por status (`Todos`, `Ativos`, `Inativos >14d`, `Solo`, `Casal`, `Trial`, `Premium`, `Vitalício`, `Excluídos LGPD`), exibindo nome, e-mail, cadastro, último login, modo, plano e qtd. de lançamentos. |
| **RF-ADM07** | **Ações Administrativas Rápidas** | Conceder/Revogar **Premium Vitalício** e **Estender Trial (+14 dias)** em 1 clique diretamente sobre um espaço, com confirmação e auditoria. |
| **RF-ADM08** | **Exportação CSV** | Download em `.csv` da lista filtrada de usuários e métricas operacionais para análise externa. |

---

## 3. Contratos da API Administrativa (`/api/v1/admin`)

- `GET /api/v1/admin/overview?period=30d&from=YYYY-MM-DD&to=YYYY-MM-DD`
  - Retorna: `kpis` (usuários, espaços, logins DAU/WAU/MAU/QAU, stickiness, inativos, planos, MRR), `series` (evolução diária de cadastros e logins únicos), `adoption` (uso por módulo), `expiringTrials` (próximos 3 dias) e `users` (lista detalhada com metadados de conta e plano).
- `PATCH /api/v1/admin/couples/:coupleId/plan`
  - Body: `{ action: 'grant_lifetime' | 'revoke_lifetime' | 'extend_trial_14d' }`
  - Atualiza `plano`, `planoVitalicio` ou `trialExpiraEm` com registro em `AuditModel`.
- `GET /api/v1/admin/me`
  - Retorna `{ isAdmin: true | false, email }` para verificação administrativa quando necessário (o acesso ao painel `/admin` é feito exclusivamente por URL direta, sem botão visível no `/app`).

---

## 4. Variável de Ambiente

- `ADMIN_EMAILS`: lista separada por vírgula de e-mails autorizados (ex.: `andrewlameira30@gmail.com`). Valor padrão no backend: `andrewlameira30@gmail.com`.
