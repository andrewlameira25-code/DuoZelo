import { reaisParaCentavos } from '../utils/money.js';

export interface ParsedNaturalTransaction {
  tipo: 'receita' | 'despesa';
  valorCentavos: number;
  dataIso: string; // YYYY-MM-DD
  categoriaSugerida: string;
  descricao: string;
}

const KEYWORD_CATEGORIES: Array<{ categoria: string; words: string[] }> = [
  {
    categoria: 'Mercado',
    words: ['mercado', 'supermercado', 'atacadao', 'assai', 'feira', 'acougue', 'padaria', 'hortifruti'],
  },
  {
    categoria: 'Alimentação',
    words: ['restaurante', 'lanche', 'ifood', 'delivery', 'pizza', 'hamburguer', 'cafe', 'almoco', 'jantar'],
  },
  {
    categoria: 'Transporte',
    words: ['uber', '99', 'gasolina', 'combustivel', 'posto', 'estacionamento', 'onibus', 'metro', 'pedagio'],
  },
  {
    categoria: 'Moradia',
    words: ['aluguel', 'condominio', 'luz', 'energia', 'agua', 'internet', 'gas', 'iptu', 'financiamento'],
  },
  {
    categoria: 'Saúde',
    words: ['farmacia', 'remedio', 'medico', 'consulta', 'dentista', 'exame', 'plano de saude', 'hospital'],
  },
  {
    categoria: 'Assinaturas',
    words: ['netflix', 'spotify', 'amazon', 'prime', 'disney', 'youtube', 'icloud', 'assinatura', 'academia'],
  },
  {
    categoria: 'Educação',
    words: ['curso', 'faculdade', 'escola', 'livro', 'mensalidade', 'ingles'],
  },
  {
    categoria: 'Lazer',
    words: ['cinema', 'viagem', 'show', 'bar', 'passeio', 'hotel', 'presente'],
  },
  {
    categoria: 'Salário',
    words: ['salario', 'pagamento', 'holerite', 'pro-labore', 'prolabore', '13o'],
  },
  {
    categoria: 'Renda Extra',
    words: ['freela', 'freelance', 'comissao', 'bonus', 'venda', 'rendimento', 'dividendo', 'pix recebido'],
  },
];

const RECEITA_VERBS = ['recebi', 'ganhei', 'entrou', 'salario', 'freela', 'freelance', 'reembolso', 'rendimento'];

function normalizeText(str: string): string {
  return str
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase();
}

/**
 * Interpreta uma frase em português natural (custo R$ 0, sem LLM externa)
 * ex: "gastei 87,50 no mercado ontem" -> { tipo: 'despesa', valorCentavos: 8750, ... }
 */
export function parseNaturalLanguageTransaction(
  rawText: string,
  referenceDate = new Date(),
): ParsedNaturalTransaction | null {
  const trimmed = rawText.trim();
  if (!trimmed) return null;

  const norm = normalizeText(trimmed);

  // Extrai o primeiro valor monetário (ex: 87,50 | 1.250,00 | 3500 | R$ 45)
  const valueMatch = trimmed.match(/(?:r\$\s*)?(\d{1,3}(?:\.\d{3})*(?:,\d{1,2})|\d+(?:[.,]\d{1,2})?)/i);
  if (!valueMatch) return null;

  const rawNum = valueMatch[1].replace(/\.(?=\d{3})/g, '').replace(',', '.');
  const parsedVal = Number(rawNum);
  if (!Number.isFinite(parsedVal) || parsedVal <= 0) return null;

  const valorCentavos = reaisParaCentavos(parsedVal);

  // Detecta tipo
  const isReceita = RECEITA_VERBS.some((v) => norm.includes(v));
  const tipo: 'receita' | 'despesa' = isReceita ? 'receita' : 'despesa';

  // Detecta data relativa
  const date = new Date(referenceDate);
  if (norm.includes('anteontem')) {
    date.setUTCDate(date.getUTCDate() - 2);
  } else if (norm.includes('ontem')) {
    date.setUTCDate(date.getUTCDate() - 1);
  }
  const dataIso = date.toISOString().slice(0, 10);

  // Detecta categoria por palavras-chave
  let categoriaSugerida = tipo === 'receita' ? 'Renda Extra' : 'Outros';
  for (const rule of KEYWORD_CATEGORIES) {
    if (rule.words.some((w) => norm.includes(w))) {
      categoriaSugerida = rule.categoria;
      break;
    }
  }

  // Limpa a descrição removendo verbos iniciais e o valor numérico
  const descricaoLimpa = trimmed
    .replace(valueMatch[0], '')
    .replace(/\b(gastei|paguei|comprei|recebi|ganhei|hoje|ontem|anteontem|reais|real|r\$)\b/gi, '')
    .replace(/^\s*(no|na|nos|nas|em|de|do|da|com)\s+/i, '')
    .replace(/\s+/g, ' ')
    .trim();

  const descricao =
    descricaoLimpa.length >= 2
      ? descricaoLimpa.charAt(0).toUpperCase() + descricaoLimpa.slice(1)
      : categoriaSugerida;

  return {
    tipo,
    valorCentavos,
    dataIso,
    categoriaSugerida,
    descricao: descricao.slice(0, 140),
  };
}
