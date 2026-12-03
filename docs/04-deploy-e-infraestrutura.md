# 04 — Guia de Deploy e Infraestrutura (DuoZelo)

**Repositório:** `https://github.com/andrewlameira25-code/DuoZelo.git`  
**Stack de Produção:** Vercel (`apps/web`) + Render (`apps/api`) + MongoDB Atlas + Upstash Redis

---

## 1. MongoDB Atlas (Banco de Dados Principal)

### 1.1 Obter a Connection String
1. Na tela **Connect to DuoZelo**, clique em **Choose a connection method**.
2. Selecione **Drivers** → **Node.js**.
3. Copie a string no formato:
   ```text
   mongodb+srv://<usuario>:<senha>@<cluster>.mongodb.net/duozelo?retryWrites=true&w=majority&appName=DuoZelo
   ```
   > Atenção: adicione `/duozelo` antes do `?` para definir explicitamente o nome do banco de dados.

### 1.2 Liberação de Rede (Network Access) para o Render
Por padrão, o Atlas libera apenas o IP local da sua máquina. Como o Render utiliza IPs dinâmicos no plano Free/Starter:
1. No menu lateral do Atlas, acesse **Network Access**.
2. Clique em **Add IP Address** → **Allow Access from Anywhere** (`0.0.0.0/0`).
3. Confirme (descrição sugerida: `Render API + Dev`).

### 1.3 Segurança de Credenciais (Obrigatório)
- **Nunca** commite arquivos `.env` nem senhas no GitHub.
- Como o usuário inicial criado pelo Atlas tem permissão `Atlas Admin`, recomenda-se em produção criar um usuário dedicado com role restrita **`readWrite`** apenas no banco `duozelo` (menor privilégio).
- Caso uma senha tenha sido exibida em print/chat, recomenda-se rotacioná-la no Atlas (**Database Access → Edit → Edit Password**) antes de entrar em produção com dados reais.

---

## 2. Render (`apps/api` — Backend Node.js)

### Configuração do Web Service (Live ✅)
- **URL de Produção:** `https://duozelo.onrender.com`
- **Health Check:** `https://duozelo.onrender.com/health`
- **Repository:** `andrewlameira25-code/DuoZelo`
- **Branch:** `main`
- **Root Directory:** *(raiz do monorepo — ou configurado via `render.yaml`)*
- **Runtime:** Node (versão 20+)
- **Build Command:** `npm ci --include=dev && npm run build`
- **Start Command:** `npm run start:api`
- **Health Check Path:** `/health`

### Variáveis de Ambiente no Render
| Variável | Descrição | Exemplo |
|---|---|---|
| `NODE_ENV` | Ambiente de execução | `production` |
| `PORT` | Porta HTTP (injetada pelo Render) | `10000` |
| `MONGO_URI` | Connection string completa do MongoDB Atlas | `mongodb+srv://...` |
| `CORS_ORIGIN` | URL(s) autorizadas do frontend (separadas por vírgula) | `https://duozelo.vercel.app` |
| `JWT_ACCESS_SECRET` | Segredo aleatório (≥ 32 chars) para Access Token | *(gerar com `openssl rand -hex 32`)* |
| `JWT_REFRESH_SECRET` | Segredo aleatório (≥ 32 chars) para Refresh Token | *(gerar com `openssl rand -hex 32`)* |
| `REDIS_URL` | URL do Upstash Redis (opcional na Sprint 0.1, obrigatório a partir da F1) | `rediss://...` |

---

## 3. Vercel (`apps/web` — Frontend Next.js — Tier Hobby Free R$ 0)

### Configuração do Projeto (Live ✅)
- **URL de Produção:** `https://duo-zelo.vercel.app`
- **Repository:** `andrewlameira25-code/DuoZelo`
- **Framework Preset:** Next.js
- **Root Directory:** `apps/web`
- **Build Command:** *(padrão `npm run build` — o `prebuild` compila `@duozelo/shared` automaticamente)*
- **Variável de ambiente:** `NEXT_PUBLIC_API_URL=https://duozelo.onrender.com`

### CORS Configurado no Render ✅
```text
CORS_ORIGIN=http://localhost:3000,https://duo-zelo.vercel.app
```

---

## 4. Gateway de Pagamentos — InfinitePay (Opcional / Custo Fixo R$ 0)

A integração usa o **Checkout Integrado da InfinitePay** no modelo **Passe Mensal (30d — R$ 19,90)** e **Passe Anual (365d — R$ 179,00, parcelável em até 12x)** com PIX taxa zero.

### Variáveis de Ambiente no Render para ativar o checkout real
| Variável | Descrição | Exemplo |
|---|---|---|
| `INFINITEPAY_API_KEY` | Chave do Checkout Integrado (`inchk_...`) enviada no header `X-Api-Key` | `inchk_...` |
| `INFINITEPAY_HANDLE` | *(Opcional quando usa `inchk_`)* Sua InfiniteTag sem o `$` | `duozelo` |
| `APP_PUBLIC_URL` | URL pública do frontend para retorno pós-pagamento | `https://duo-zelo.vercel.app` |
| `API_PUBLIC_URL` | URL pública da API para receber webhooks | `https://duozelo.onrender.com` |

### Segurança do Webhook InfinitePay
- Endpoint configurado automaticamente nos links gerados: `POST https://duozelo.onrender.com/api/v1/webhooks/infinitepay`.
- Como a InfinitePay não assina criptograficamente o webhook, nossa API **sempre** faz validação ativa em `POST https://api.checkout.infinitepay.io/invoices/public/checkout/payment_check` confirmando `paid: true` antes de liberar o plano `premium` para o casal.
