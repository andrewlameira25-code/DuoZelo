export const MODELOS_DIVISAO = [
  'junto',
  '50-50',
  'proporcional',
  'por-categoria',
  'mesada',
  'hibrido',
] as const;

export type ModeloDivisao = (typeof MODELOS_DIVISAO)[number];

export const VISIBILIDADES = ['privada', 'agregada', 'compartilhada'] as const;
export type Visibilidade = (typeof VISIBILIDADES)[number];

export const PAPEIS_CASAL = ['titular', 'convidado'] as const;
export type PapelCasal = (typeof PAPEIS_CASAL)[number];

export const TIPOS_CONTA = [
  'corrente',
  'poupanca',
  'dinheiro',
  'digital',
  'pj',
  'investimento',
] as const;
export type TipoConta = (typeof TIPOS_CONTA)[number];

export const TIPOS_TRANSACAO = ['receita', 'despesa', 'transferencia'] as const;
export type TipoTransacao = (typeof TIPOS_TRANSACAO)[number];

export const ESCOPOS_TRANSACAO = ['comum', 'individual', 'reembolso'] as const;
export type EscopoTransacao = (typeof ESCOPOS_TRANSACAO)[number];
