# 01 — Requisitos e Domínio de Negócio (DuoZelo)

**Versão:** 1.0  
**Nome oficial do produto:** **DuoZelo**

---

## 1. Visão do Produto

- **Problema:** Casais brigam por dinheiro, não enxergam o gasto consolidado do "nós", misturam contas sem critério e não acompanham metas comuns de forma transparente.
- **Proposta de Valor:** Um único ambiente onde o casal enxerga **o todo**, divide **com justiça** e planeja **o futuro** — sem planilhas e sem constrangimento.
- **Diferencial:** Arquitetura **casal-first** (rateio nativo, acordos, privacidade granular e reuniões financeiras), em contraste com apps pessoais adaptados.
- **Público-alvo:** Casais de 20–45 anos, classes C/B, renda dupla ou única, noivos, casados ou em união estável, com ou sem filhos.
- **Plataforma:** Web responsivo + PWA (instalável, Web Push e operação offline).

---

## 2. Personas e Dores

| Persona | Contexto | Dor Principal | Solução no Sistema |
|---|---|---|---|
| **Noivos planejando casamento** | Contas separadas, meta grande, prazo curto | "Quanto falta e quem já pagou o quê?" | Metas compartilhadas + rateio + histórico de aportes |
| **Casado com filhos, renda dupla desigual** | Um ganha 2x o outro | "50/50 é injusto" | Divisão proporcional à renda |
| **Casado, renda única** | Um trabalha fora, outro cuida da casa | "Quem não gera renda se sente sem voz" | Visão 100% conjunta + valor livre igual para ambos |
| **Endividado** | Cartão rotativo, empréstimos | "Não sei o tamanho do buraco" | Módulo de dívidas + estratégias bola de neve / avalanche |
| **Empreendedor / autônomo** | Renda variável, PF e PJ misturados | "Não sei meu salário real" | Contas PF/PJ separadas + pró-labore + orçamento por média móvel |

---

## 3. Papéis, Permissões e Privacidade

### 3.1 Papéis
| Papel | Permissões |
|---|---|
| **Titular A / Titular B** | Direitos simétricos; nenhum cônjuge é "admin do dinheiro" (evita assimetria no relacionamento). |
| **Convidado (contador/consultor)** | Somente leitura, escopo delimitado e acesso temporário com expiração. |
| **Admin da Plataforma** | Métricas e suporte operacional com dados financeiros mascarados + trilha de auditoria. |

### 3.2 Níveis de Visibilidade (por conta/cartão/transação)
1. **`privada`** — Apenas o dono visualiza (padrão para conta individual).
2. **`agregada`** — O parceiro vê apenas o saldo consolidado, sem detalhamento de transações.
3. **`compartilhada`** — Saldo e transações totalmente visíveis para o casal.

> **Requisito crítico de adoção:** Privacidade granular é inegociável; sem ela, há sensação de vigilância e abandono.

---

## 4. Modelos de Divisão Financeira (Domínio Central)

Configurável no onboarding e alterável a qualquer momento (afetando lançamentos futuros, com opção de recálculo do mês corrente):

| Código | Modelo | Regra de Cálculo |
|---|---|---|
| `junto` | Tudo junto | 100% das receitas e despesas no bolo comum. |
| `50-50` | 50/50 | Despesas comuns divididas igualmente (50% cada). |
| `proporcional` | Proporcional à renda | `cota_A = renda_A / (renda_A + renda_B)` (requer confirmação de ambos). |
| `por-categoria` | Por categoria | Cada cônjuge assume categorias específicas (ex.: A moradia, B alimentação). |
| `mesada` | Mesada / valor livre | Cada um recebe valor X livre igual; o restante compõe o orçamento comum. |
| `hibrido` | Híbrido | Comum para despesas essenciais + individual para discricionárias. |

---

## 5. Catálogo de Requisitos Funcionais (MoSCoW)

### 5.1 Autenticação, Perfil e Vínculo do Casal
- **Must:** `RF01` Cadastro e-mail/senha + confirmação; `RF04` Recuperação de senha com token expirável; `RF05` Perfil completo (renda, dia de recebimento); `RF06` Convite de vínculo (link/QR/e-mail, uso único, validade 7 dias); `RF07` Aceite explícito com tela "o que você vai compartilhar"; `RF08` Onboarding em 5 passos; `RF09` Dissolução do vínculo (manter privados / exportar / excluir); `RF10` Modo solo funcional.
- **Should:** `RF02` Login social (Google) e magic link; `RF03` 2FA opcional (TOTP/e-mail).
- **Could:** `RF11` Data de início do casal para marcos afetivos.
- **Won't (v1):** `RF12` Múltiplos espaços (ex.: Casal + Negócio).

### 5.2 Contas, Cartões e Lançamentos
- **Must:** `RF13` CRUD de contas (corrente, poupança, dinheiro, digital, PJ, investimento); `RF15` Lançamento em ≤ 3 toques; `RF16` Campos completos (valor, data, categoria, conta/cartão, pagador, beneficiário, tags, obs, anexo); `RF17` Escopo `comum | individual | reembolso`; `RF19` Recorrências; `RF26` Transferências neutras (não contam como receita/despesa).
- **Should:** `RF14` CRUD de cartões (limite, fechamento, vencimento); `RF18` Parcelamento vinculado à fatura; `RF20` Anexo de comprovante (imagem/PDF); `RF21` Importação CSV/OFX com detecção de duplicatas; `RF27` Conciliação de fatura.
- **Could:** `RF22` Open Finance (Pluggy/Belvo); `RF23` OCR de cupom fiscal; `RF24` Categorização por IA + regras; `RF25` Entrada por linguagem natural.

### 5.3 Orçamento
- **Must:** `RF28` Orçamento mensal por categoria; `RF31` Barras de progresso (verde/amarelo/vermelho) + valor diário disponível; `RF34` Alertas em 50% / 80% / 100%.
- **Should:** `RF29` Sugestão automática por histórico/renda; `RF30` Método 50/30/20 ou base zero; `RF33` Orçamento anual sazonal (IPTU, IPVA, Natal).
- **Could:** `RF32` Rollover de sobra da categoria.

### 5.4 Metas e Sonhos
- **Must:** `RF35` CRUD de metas (nome, foto, alvo, prazo, prioridade); `RF36` Cálculo automático de aporte mensal necessário; `RF37` Histórico de aportes por pessoa; `RF39` Templates de metas (reserva 6 meses, casamento, casa, viagem, bebê, etc.).
- **Should:** `RF38` Simulador ("e se guardarmos R$ X a mais?"); `RF41` Celebração ao bater meta.
- **Could:** `RF40` Cofrinhos com bloqueio simbólico.

### 5.5 Dívidas e Patrimônio
- **Should:** `RF42` CRUD de dívidas (credor, saldo, juros a.m., parcelas); `RF43` Estratégias bola de neve e avalanche com comparativo de juros; `RF44` Simulador de quitação e alerta contra pagamento mínimo; `RF46` Evolução mensal do patrimônio líquido.
- **Could:** `RF45` Painel de patrimônio (imóveis, veículos, previdência); `RF47` Registro informativo de investimentos (sem recomendação — compliance CVM).

### 5.6 Divisão, Acertos e "Quem Deve Quem"
- **Must:** `RF48` Aplicação automática do modelo de divisão em despesas comuns.
- **Should:** `RF49` Saldo de acerto ("B deve R$ X a A") + botão acertar contas; `RF50` Fechamento mensal; `RF51` Histórico imutável de acertos.
- **Could:** `RF52` Fluxo de aprovação para compras acima do teto do acordo.

### 5.7 Relatórios e Visão Conjunta
- **Must:** `RF53` Dashboard consolidado (saldo, a pagar em 7 dias, orçamento, metas, acerto); `RF55` Despesas por categoria, pessoa, tag e período; `RF58` Linha do tempo / auditoria de lançamentos.
- **Should:** `RF54` Fluxo de caixa projetado (30/60/90 dias); `RF56` Relatório "Raio-X do Casal"; `RF57` Exportação PDF/CSV e resumo anual para IR.

### 5.8 Relacionamento, Educação e Diferenciais
- **Must (UX):** `RF62` Modo "sem briga" (linguagem neutra, zero ranking acusatório).
- **Should:** `RF59` Reunião Financeira Mensal (pauta automática + ata); `RF61` Acordo do Casal assinado no app; `RF66` Calendário financeiro.
- **Could:** `RF60` Comentários/emojis por transação; `RF63` Trilha educativa (pílulas 2 min); `RF64` Gamificação positiva; `RF65` Módulo Generosidade opcional (dízimo, ofertas, mordomia).

### 5.9 Monetização e Administração
- **Should:** `RF67` Plano Free × Casal Premium; `RF68` Assinatura única para os dois acessos; `RF69` Painel admin com dados mascarados.
- **Could:** `RF70` Trial de 14 dias sem cartão.

---

## 6. Regras de Negócio Essenciais (RN)

| ID | Regra |
|---|---|
| `RN01` | Todo lançamento pertence a um `coupleId` e a um `autorId`; exclusão é sempre lógica (`deletedAt`), nunca física. |
| `RN02` | Transferências entre contas do casal não entram em totais de receita ou despesa. |
| `RN03` | Compra no crédito impacta a **fatura** (competência) e o fluxo de caixa no vencimento, não o saldo da conta no ato. |
| `RN04` | Renda declarada só altera o cálculo proporcional após confirmação de ambos os titulares. |
| `RN05` | Troca do modelo de divisão vale para lançamentos futuros (com opção explícita de recalcular o mês corrente). |
| `RN06` | Conta ou transação `privada` jamais entra em relatórios, somas ou alertas direcionados ao parceiro. |
| `RN07` | Na dissolução do vínculo, dados comuns são exportáveis por ambos; dados privados permanecem exclusivos do dono. |
| `RN08` | Valores em BRL como inteiros em centavos; datas em UTC com conversão na camada de apresentação. |
| `RN09` | Categoria excluída reatribui lançamentos para "Outros", preservando integridade histórica. |
| `RN10` | Reserva de emergência padrão = média de 6 meses de despesas essenciais. |

---

## 7. Motor de Alertas e Notificações

**Canais:** Web Push (PWA), E-mail (Resend), In-app, WhatsApp Cloud API (Fase 2+), SMS (somente segurança).

**Regras obrigatórias de produto:**
- `RN-N1`: *Quiet hours* configuráveis (padrão 22h–07h), exceto alertas críticos de segurança.
- `RN-N2`: *Digest* — no máximo 1 push não crítico por dia; demais consolidados em resumo.
- `RN-N3`: Opt-in granular por `evento × canal × usuário`.
- `RN-N4`: Privacidade na tela de bloqueio (nunca exibir valores ou categorias sensíveis sem opt-in).
- `RN-N5`: Linguagem não acusatória ("Orçamento de Lazer atingido", nunca "Fulano gastou demais").
- `RN-N6`: Idempotência (sem duplicação por reenvio), log de entrega e fallback de canal.
- `RN-N7`: Lembretes de vencimento cessam automaticamente ao marcar como pago.

---

## 8. Requisitos Não Funcionais (RNF)

| ID | Área | Meta |
|---|---|---|
| `RNF01` | Segurança | HTTPS/TLS 1.3, Argon2id/bcrypt (custo ≥ 12), JWT curto (15m) + refresh rotativo (`httpOnly`), rate limit, OWASP Top 10. |
| `RNF02` | Criptografia | Em trânsito (TLS) e repouso (Atlas AES-256); segredos em variáveis de ambiente; zero senhas bancárias armazenadas. |
| `RNF03` | LGPD | Consentimento granular, exportação e exclusão em 1 clique, minimização de dados, log de auditoria. |
| `RNF04` | Performance | Dashboard < 1,5s em 4G; TTFB < 400ms; criação de lançamento < 300ms. |
| `RNF05` | Disponibilidade | 99,5% mensal; backup diário (Atlas M0: 7 dias; PITR real ao migrar para M10+). |
| `RNF06` | Usabilidade | Mobile-first, registro em ≤ 3 toques, onboarding ≤ 3 min, WCAG 2.1 AA. |
| `RNF07` | PWA/Offline | Fila local de lançamentos offline + sincronização com resolução de conflitos. |
| `RNF08` | Isolamento Multi-Tenant | Obrigatório via middleware `tenantGuard` + índices compostos iniciando por `coupleId`. |
| `RNF09` | Observabilidade | Logs estruturados (JSON), Sentry, métricas de negócio e trilha de auditoria imutável. |
| `RNF10` | Qualidade | Cobertura ≥ 80% de testes unitários nas regras financeiras/rateio + E2E nos fluxos críticos. |
| `RNF11` | i18n | PT-BR nativo, estrutura preparada para EN/ES. |
| `RNF12` | Portabilidade | Exportação CSV/OFX/PDF sem lock-in. |
