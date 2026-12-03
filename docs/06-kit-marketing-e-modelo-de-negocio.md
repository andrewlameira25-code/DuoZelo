# 06 — Kit de Marketing, Produto & Modelo de Negócio (DuoZelo)

**Versão:** 1.0  
**Público-alvo deste documento:** Time de Marketing, Gestor de Tráfego, Social Media, Copywriter, Comercial e Ferramentas de IA para criação de campanhas.  
**Produto:** **DuoZelo** — Gestão Financeira para Casais (Web & PWA Mobile)  
**URL Oficial:** `https://duo-zelo.vercel.app`

---

## 1. Resumo Executivo & Posicionamento de Marca

### O que é o DuoZelo?
O **DuoZelo** é um aplicativo Web/PWA (funciona direto no navegador e instala na tela inicial do Android e iPhone sem precisar de loja) criado especificamente para **casais organizarem a vida financeira juntos — sem planilhas, sem vigilância e sem brigas por dinheiro**.

Diferente de apps financeiros individuais (feitos para 1 pessoa) ou planilhas complexas que ninguém atualiza, o DuoZelo nasce **couple-first** (feito para dois), mas também funciona no **Modo Solo** para quem quer começar a se organizar hoje e convidar o parceiro depois.

### Proposta Única de Valor (UVP)
> **"Um único lugar onde o casal enxerga o todo, divide com justiça e combina o futuro — sem planilha e sem constrangimento."**

### Pilares de Tom de Voz (Brand Voice)
- **Acolhedor e humano:** dinheiro de casal é emocional; nunca usamos tom de cobrança, culpa ou julgamento.
- **Justo e transparente:** respeita a individualidade (privacidade granular) e a realidade de rendas diferentes (divisão proporcional).
- **Simples e direto:** zero economês, zero jargão de banco; qualquer pessoa lança um gasto em 5 segundos escrevendo como fala.
- **Anti-vigilância:** o app **não** serve para "espionar" o parceiro — serve para alinhar acordos com clareza.

### Identidade Visual Oficial
- **Cor Primária (Verde Esmeralda):** `#047857` (confiança, calma financeira e prosperidade)
- **Cor de Fundo Suave (Areia/Off-white):** `#FAF8F5` / `#FFFFFF`
- **Tipografia:** `Plus Jakarta Sans`
- **Símbolo oficial:** Coração + aperto de mãos branco em quadrado arredondado verde (`#047857`)
- **Logo pronta em alta resolução (900×900 PNG, fundo transparente):** `docs/logo-duozelo-900x900.png`

---

## 2. Modelo de Negócio & Monetização

### Arquitetura do Funil (PLG — Product-Led Growth)
1. **Aquisição (Topo):** Visitante entra em `https://duo-zelo.vercel.app/` e cai direto na **Página de Vendas comercial** (proposta de valor, dores, 3 passos, funcionalidades, preços e FAQ).
2. **Ativação (Meio):** Cria conta grátis em `/cadastro` (em menos de 30 segundos, sem pedir cartão de crédito) e recebe automaticamente **14 dias de Trial Premium completo**.
3. **Viralidade Orgânica (Loop de Convite):** Quem entra sozinho usa no **Modo Solo**. Todas as abas exclusivas de casal (*Acerto do Mês*, *Metas do Casal*, *Reunião & Acordo*, *Divisão em Casal*) aparecem com efeito visual borrado (50% opacidade) e um botão direto **"Convidar parceiro pelo WhatsApp"** — transformando 1 usuário em 2 de forma natural.
4. **Monetização (Fundo):** Ao fim do Trial de 14 dias, o usuário pode continuar no **Plano Grátis** (com limites) ou assinar o **Passe Casal Premium** via **InfinitePay** (Pix ou Cartão).

### Tabela Oficial de Planos & Preços

| Plano | Preço | Cobrança | Para quem serve |
|---|---|---|---|
| **Trial Automático** | **R$ 0,00** (14 dias) | Automático no cadastro (sem cartão) | Testar tudo sem risco antes de decidir |
| **Grátis (Free)** | **R$ 0,00 / mês** | Grátis para sempre | Começar a organizar gastos básicos sem pressão |
| **Casal Premium Mensal** | **R$ 19,90 / mês** | 1 assinatura cobre **os 2 parceiros** | Casais que querem liberdade total mês a mês |
| **Casal Premium Anual** | **R$ 179,00 / ano** *(R$ 14,91/mês)* | 1 assinatura cobre **os 2 parceiros** (**25% OFF**) | Melhor custo-benefício para o ano inteiro |

> **Argumento de ouro para vendas:** *Uma única assinatura de R$ 19,90/mês (menos de R$ 10 por pessoa — ou R$ 7,45/pessoa no anual) libera o Premium para o casal inteiro. Ninguém paga dobrado.*

### Matriz Free vs. Casal Premium (O que está bloqueado e o que é liberado)

| Recurso | Grátis (R$ 0) | Casal Premium (14d Trial / Pago) |
|---|---|---|
| Contas bancárias / carteiras | Até 2 contas | **Ilimitadas** |
| Cartões de crédito & faturas | 1 cartão | **Ilimitados** |
| Lançamentos mensais | Até 40/mês | **Ilimitados** |
| Lançamento rápido por texto (PT-BR) | Incluso | **Incluso** |
| Divisão 50/50, Proporcional à Renda e Personalizada | Incluso | **Incluso** |
| Privacidade granular (`Privada`, `Agregada`, `Compartilhada`) | Incluso | **Incluso** |
| Acerto do Mês em 1 clique ("quem transfere quanto") | Incluso | **Incluso** |
| Metas do Casal (viagem, casa, reserva) | 1 meta | **Ilimitadas** |
| Plano de Saída das Dívidas (Bola de Neve × Avalanche) | Bloqueado | **Liberado** |
| Reunião Mensal & Acordo do Casal (regras combinadas) | Bloqueado | **Liberado** |
| Raio-X Financeiro (Score 0–100) + Projeção 30/60/90 dias | Bloqueado | **Liberado** |
| Importação e Exportação CSV | Bloqueado | **Liberado** |
| Recorrências automáticas & Orçamentos por categoria | Incluso | **Incluso** |

---

## 3. Público-Alvo & 4 Personas (Para Segmentação de Anúncios)

### Persona 1 — Casal que acabou de morar junto / Recém-casados (24–35 anos)
- **Dor real:** As contas da casa começaram a chegar (aluguel, mercado, luz, internet) e tudo virou uma confusão de Pix solto e "acho que paguei mais esse mês".
- **Desejo:** Ter paz, clareza e sentir que estão construindo uma vida juntos sem clima chato.
- **Gatilho de compra:** *"Acerto do Mês em 1 clique: o DuoZelo diz exatamente quem transfere quanto para quem."*

### Persona 2 — Casal com rendas desiguais (26–45 anos)
- **Dor real:** Um ganha R$ 6.000 e o outro ganha R$ 3.000; dividir tudo 50/50 sufoca quem ganha menos e gera ressentimento silencioso.
- **Desejo:** Dividir as contas de forma justa sem precisar fazer regra de três todo mês na calculadora.
- **Gatilho de compra:** *"Divisão Proporcional automática: quem ganha 65% paga 65%, quem ganha 35% paga 35%."*

### Persona 3 — Casal no aperto / Querendo sair das dívidas (25–50 anos)
- **Dor real:** Faturas de cartão acumulando, juros rotativos comendo o salário e medo de abrir a fatura ou conversar sobre dinheiro.
- **Desejo:** Um plano prático, sem julgamento, mostrando em quantos meses saem do vermelho.
- **Gatilho de compra:** *"Simulador Bola de Neve × Avalanche: veja na hora quantos meses e quanto de juros vocês economizam."*

### Persona 4 — Solteiro(a) organizado(a) ou quem quer testar primeiro (22–38 anos)
- **Dor real:** Quer organizar as próprias finanças agora (ou testar o app antes de convencer o parceiro que "odeia planilha").
- **Desejo:** Começar sozinho hoje em 30 segundos e, quando fizer sentido, mandar o convite pelo WhatsApp.
- **Gatilho de compra:** *"Comece no Modo Solo grátis hoje e convide seu par pelo WhatsApp quando estiverem prontos."*

---

## 4. Catálogo Completo de Funcionalidades (Traduzido em Benefícios)

| Módulo no App | O que faz na prática | Benefício para o Marketing |
|---|---|---|
| **Lançamento Rápido em PT-BR** | O usuário digita `"mercado 180 dividido"` ou `"uber 32"` e o sistema reconhece valor, categoria e divisão automaticamente. | *"Lançar um gasto leva 5 segundos — tão fácil quanto mandar mensagem no WhatsApp."* |
| **Privacidade Granular (3 níveis)** | Cada conta pode ser **Privada** (só o dono vê), **Agregada** (parceiro vê só o saldo total) ou **Compartilhada** (extrato completo). | *"Transparência sem perder sua liberdade: você escolhe o que compartilhar."* |
| **Motor de Divisão Justa** | Divide gastos por **50/50**, **Proporcional à Renda**, **Percentual Personalizado** ou **100% Individual**. | *"Acabou a injustiça de dividir tudo ao meio quando as rendas são diferentes."* |
| **Acerto do Mês (1 clique)** | Calcula automaticamente o saldo líquido entre os dois no mês e mostra: *"Fulano transfere R$ X para Ciclano"*. | *"Chega de somar notinha no fim do mês — 1 número, 1 Pix, tudo quitado."* |
| **Cartões & Faturas + Parcelamento** | Controla limite, dia de fechamento, vencimento e compras parceladas em até 48x com visão de faturas futuras. | *"Nunca mais leve susto com a fatura do cartão."* |
| **Orçamentos + Alertas Gentis** | Define limites por categoria (ex.: Delivery, Mercado) e emite avisos educativos em 80% e 100%, sem tom acusatório. | *"Alertas que ajudam o casal a ajustar a rota antes do mês acabar."* |
| **Metas do Casal** | Sonhos compartilhados (viagem, entrada do apê, reserva de emergência) com barra de progresso, aportes de cada um e projeção de data. | *"Transformem sonhos em datas reais acompanhando juntos cada aporte."* |
| **Plano de Saída das Dívidas** | Cadastra dívidas com juros e simula lado a lado **Bola de Neve** (menor saldo primeiro) × **Avalanche** (maior juro primeiro) com slider de valor extra mensal. | *"Saia das dívidas mais rápido sabendo exatamente qual pagar primeiro."* |
| **Reunião Mensal & Acordo do Casal** | Espaço para registrar combinados (ex.: teto de gasto sem aviso prévio, dia da reunião mensal) e ata da conversa do mês. | *"15 minutos por mês que evitam 12 meses de estresse financeiro."* |
| **Raio-X Financeiro (Score 0–100)** | Nota de saúde financeira do casal + fluxo de caixa projetado para 30, 60 e 90 dias. | *"Saiba hoje se o próximo mês vai fechar no azul."* |
| **Importação & Exportação CSV** | Importa extratos CSV evitando duplicatas e exporta os dados do casal quando quiser. | *"Seus dados são seus — leve ou traga em 1 clique."* |
| **Modo Solo + Convite WhatsApp** | Adapta automaticamente o texto para solteiro e mostra as funções de casal prontas para desbloquear ao convidar o parceiro. | *"Não espere seu par topar para começar — organize sua parte hoje."* |
| **Modo Generosidade (Opcional)** | Recurso opcional (desligado por padrão) para casais que praticam dízimo, doações ou contribuições voluntárias. | *"Respeita os valores de cada casal — você liga só se fizer sentido para vocês."* |

---

## 5. Comparativo Competitivo (Pronto para Carrosséis e Anúncios)

| Critério | Planilha no Excel/Sheets | App Financeiro Individual | **DuoZelo** |
|---|---|---|---|
| Feito para 2 pessoas nativamente | ❌ Difícil no celular | ❌ Só 1 conta/login | ✅ **Sim (couple-first)** |
| Divisão proporcional automática | ❌ Fórmulas quebram | ❌ Não existe | ✅ **Automática** |
| Privacidade por conta (3 níveis) | ❌ Tudo aberto ou separado | ❌ Tudo fechado | ✅ **Privada / Agregada / Compartilhada** |
| Acerto do mês em 1 clique | ❌ Soma manual | ❌ Não calcula | ✅ **Calcula automaticamente** |
| Lançamento em 5s por texto | ❌ Digitar em células | ⚠️ Vários cliques | ✅ **Texto natural em PT-BR** |
| Acordo & Reunião do Casal | ❌ Não tem | ❌ Não tem | ✅ **Integrado no app** |
| Preço para o casal | Grátis (custa seu tempo) | 2 assinaturas (~R$ 40–60/mês) | ✅ **R$ 19,90/mês pelos DOIS** |

---

## 6. Quebra de Objeções (FAQ de Vendas & Direct/WhatsApp)

1. **"Meu parceiro(a) não gosta de planilhas e nunca preenche nada."**
   - *Resposta:* No DuoZelo ninguém abre planilha. É só digitar `"mercado 150"` em 5 segundos — e você pode começar sozinho(a) hoje no Modo Solo para mostrar como é simples.
2. **"Vou perder minha privacidade? Meu par vai ver tudo que eu compro?"**
   - *Resposta:* Não! Cada conta tem 3 níveis de privacidade (`Privada`, `Agregada` ou `Compartilhada`). Você mantém sua conta pessoal 100% privada se quiser, e compartilha só o que o casal combinar.
3. **"Preciso conectar minha senha do banco?"**
   - *Resposta:* Não! O DuoZelo não pede senha bancária nem acesso à sua conta. Você tem controle total e segurança máxima (e pode importar CSV se quiser).
4. **"Cada um precisa pagar R$ 19,90?"**
   - *Resposta:* Não! **Uma única assinatura de R$ 19,90/mês (ou R$ 179/ano) vale para o casal inteiro** — sai menos de R$ 7,50 por pessoa no plano anual.
5. **"Posso testar antes de pagar?"**
   - *Resposta:* Sim! Ao criar sua conta grátis você ganha **14 dias de Casal Premium completo**, sem cadastrar cartão de crédito.
6. **"E se um dia o casal se separar ou eu quiser sair?"**
   - *Resposta:* O DuoZelo respeita a LGPD: você pode desvincular o espaço sem perder seu histórico próprio ou excluir/anonimizar sua conta em 1 clique dentro do app.

---

## 7. Banco de Copy Pronta para Campanhas

### Headlines (Anúncios / Landing / Criativos)
- *"Parem de brigar por dinheiro por causa de planilha que ninguém atualiza."*
- *"Dividir 50/50 quando vocês ganham diferente não é justo. O DuoZelo resolve em 1 clique."*
- *"O app de finanças feito para casais: transparência sem vigilância e acerto do mês automático."*
- *"15 minutos por mês no DuoZelo evitam 12 meses de estresse financeiro no casamento."*
- *"Comece grátis por 14 dias (sem cartão) — 1 assinatura vale para os dois."*

### 3 Roteiros Curtos (Reels / TikTok / Meta Ads — 20 a 30 segundos)

**Roteiro 1 — Dor da Divisão Desigual (Hook forte)**
- **Gancho (0–3s):** *"Se um de vocês ganha R$ 5 mil e o outro ganha R$ 2.500, dividir tudo 50/50 está sufocando o relacionamento."*
- **Desenvolvimento (4–18s):** *"No DuoZelo você cadastra a renda de cada um uma única vez e o app calcula a divisão proporcional automática — e no fim do mês diz exatamente quem faz um Pix de quanto para quem."*
- **CTA (19–25s):** *"Testa grátis por 14 dias sem cartão em duo-zelo.vercel.app. Link na bio."*

**Roteiro 2 — Anti-Planilha / 5 segundos**
- **Gancho (0–3s):** *"Você já tentou organizar as contas do casal numa planilha e abandonou na segunda semana?"*
- **Desenvolvimento (4–18s):** *"O problema não é vocês — é a planilha. No DuoZelo você digita 'mercado 180' em 5 segundos, mantém sua conta pessoal privada se quiser e acompanha faturas, metas e orçamento juntos no celular."*
- **CTA (19–25s):** *"Comece grátis agora — funciona no Android e iPhone sem ocupar espaço."*

**Roteiro 3 — Saída das Dívidas sem Brigas**
- **Gancho (0–3s):** *"Dívida de cartão não se resolve discutindo — se resolve com plano."*
- **Desenvolvimento (4–18s):** *"O DuoZelo compara automaticamente o método Bola de Neve com o Avalanche e mostra, com base no que vocês conseguem separar por mês, em quantos meses saem do vermelho e quanto economizam de juros."*
- **CTA (19–25s):** *"Crie o espaço do seu casal grátis por 14 dias em duo-zelo.vercel.app."*

### Mensagem Pronta para Disparo / Convite no WhatsApp (Beta & Indicação)
> *"Oi! Tudo bem? Lançamos o **DuoZelo**, um app feito especialmente para casais organizarem contas, cartões, divisão proporcional e metas juntos — sem planilha e mantendo a privacidade de cada um. 💚*  
> *Dá para testar **14 dias grátis sem cartão** (e funciona direto no celular):*  
> *👉 https://duo-zelo.vercel.app"*

---

## 8. Regras Obrigatórias de Compliance (CVM & LGPD)

> **Atenção Time de Marketing — O que NUNCA prometer em anúncios ou criativos:**
- ❌ **NUNCA** dizer que o DuoZelo faz *"consultoria financeira"*, *"recomendação de investimentos"*, *"onde investir seu dinheiro"* ou *"promessa de enriquecimento/lucro"* (restrição regulatória CVM).
- ✅ **SEMPRE** posicionar como **ferramenta de organização, planejamento e gestão financeira para casais**.
- ❌ **NUNCA** prometer *"conexão automática com bancos / Open Finance"* ou *"leitura automática de cupom fiscal por foto (OCR)"* nesta fase — essas são evoluções futuras de roadmap, ainda não ativas na versão atual.
- ✅ **PODE** prometer com 100% de verdade: lançamento rápido por texto em português, importação/exportação CSV, divisão proporcional, acerto do mês, cartões/faturas, metas, simulador de dívidas, reunião/acordo do casal, privacidade granular e 14 dias grátis sem cartão.
- ✅ **LGPD:** Sempre que necessário em rodapés de anúncios ou formulários, referenciar nossas páginas oficiais `/termos` e `/privacidade` (DPO: `andrewlameira30@gmail.com`).

---

## 9. Links Oficiais & Ativos Prontos para o Time

- **Página de Vendas (LP principal para anúncios):** `https://duo-zelo.vercel.app/`
- **Cadastro Direto (Trial 14 dias grátis):** `https://duo-zelo.vercel.app/cadastro`
- **Login:** `https://duo-zelo.vercel.app/login`
- **Termos de Uso:** `https://duo-zelo.vercel.app/termos`
- **Política de Privacidade (LGPD):** `https://duo-zelo.vercel.app/privacidade`
- **Logo Oficial PNG 900×900 (fundo transparente):** `docs/logo-duozelo-900x900.png`
- **Documentação Técnica Completa (para consulta):** `docs/01-requisitos-e-dominio.md` até `docs/05-checklist-pre-lancamento.md`
