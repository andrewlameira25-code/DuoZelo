import crypto from 'node:crypto';
import type { CreateCheckoutInput } from '@duozelo/shared';
import { env } from '../../config/env.js';
import { AppError } from '../../utils/appError.js';
import { logger } from '../../utils/logger.js';
import { CoupleModel } from '../couples/couple.model.js';
import { PaymentOrderModel } from './paymentOrder.model.js';
import { recordAudit } from '../audit/audit.model.js';

const PLANOS_INFINITEPAY = {
  mensal: {
    titulo: 'DuoZelo Casal Premium — Passe 30 dias',
    valorCentavos: 1990, // R$ 19,90
    dias: 30,
  },
  anual: {
    titulo: 'DuoZelo Casal Premium — Passe Anual (365 dias)',
    valorCentavos: 17900, // R$ 179,00 (~25% off, parcelável até 12x)
    dias: 365,
  },
} as const;

const INFINITEPAY_APIKEY_CHECKOUT_URL = 'https://api.checkout.infinitepay.io/links';
const INFINITEPAY_APIKEY_CHECK_URL = 'https://api.checkout.infinitepay.io/payment_check';
const INFINITEPAY_PUBLIC_CHECKOUT_URL =
  'https://api.checkout.infinitepay.io/invoices/public/checkout/links';
const INFINITEPAY_PUBLIC_CHECK_URL =
  'https://api.checkout.infinitepay.io/invoices/public/checkout/payment_check';

export function isInfinitePayConfigured(): boolean {
  return Boolean(env.INFINITEPAY_API_KEY || env.INFINITEPAY_HANDLE);
}

export async function getBillingStatus(coupleId: string) {
  const couple = await CoupleModel.findById(coupleId).lean<{
    plano: 'free' | 'premium';
    planoExpiraEm?: Date;
  } | null>();

  if (!couple) {
    throw new AppError('Espaço não encontrado', 404, 'COUPLE_NOT_FOUND');
  }

  const agora = Date.now();
  const expiraMs = couple.planoExpiraEm ? new Date(couple.planoExpiraEm).getTime() : 0;
  const premiumAtivo = couple.plano === 'premium' && (!couple.planoExpiraEm || expiraMs > agora);

  const orders = await PaymentOrderModel.find({ coupleId })
    .sort({ createdAt: -1 })
    .limit(5)
    .lean<
      Array<{
        orderNsu: string;
        planoTipo: string;
        valorCentavos: number;
        status: string;
        checkoutUrl?: string;
        pagoEm?: Date;
        createdAt: Date;
      }>
    >();

  return {
    provider: 'infinitepay',
    gatewayConfigurado: isInfinitePayConfigured(),
    plano: premiumAtivo ? 'premium' : 'free',
    planoExpiraEm: couple.planoExpiraEm ? couple.planoExpiraEm.toISOString() : null,
    ofertas: {
      mensal: PLANOS_INFINITEPAY.mensal,
      anual: PLANOS_INFINITEPAY.anual,
    },
    pedidosRecentes: orders.map((o) => ({
      orderNsu: o.orderNsu,
      planoTipo: o.planoTipo,
      valorCentavos: o.valorCentavos,
      status: o.status,
      checkoutUrl: o.checkoutUrl ?? null,
      pagoEm: o.pagoEm ?? null,
      createdAt: o.createdAt,
    })),
  };
}

export async function createInfinitePayCheckout(
  coupleId: string,
  userId: string,
  input: CreateCheckoutInput,
) {
  if (!isInfinitePayConfigured()) {
    throw new AppError(
      'Gateway InfinitePay ainda não configurado. Defina INFINITEPAY_API_KEY (ou INFINITEPAY_HANDLE) nas variáveis de ambiente do Render.',
      503,
      'INFINITEPAY_NOT_CONFIGURED',
    );
  }

  const plano = PLANOS_INFINITEPAY[input.planoTipo];
  const orderNsu = `dz_${Date.now()}_${crypto.randomBytes(6).toString('hex')}`;

  const appBase = env.APP_PUBLIC_URL.replace(/\/$/, '');
  const apiBase = env.API_PUBLIC_URL.replace(/\/$/, '');

  const usingApiKey = Boolean(env.INFINITEPAY_API_KEY);
  const endpoint = usingApiKey
    ? INFINITEPAY_APIKEY_CHECKOUT_URL
    : INFINITEPAY_PUBLIC_CHECKOUT_URL;

  const payload: Record<string, unknown> = {
    order_nsu: orderNsu,
    redirect_url: `${appBase}/app?pagamento=retorno&order_nsu=${orderNsu}`,
    webhook_url: `${apiBase}/api/v1/webhooks/infinitepay`,
    items: [
      {
        quantity: 1,
        price: plano.valorCentavos,
        description: plano.titulo,
      },
    ],
  };

  if (env.INFINITEPAY_HANDLE) {
    payload.handle = env.INFINITEPAY_HANDLE;
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json',
  };
  if (env.INFINITEPAY_API_KEY) {
    headers['X-Api-Key'] = env.INFINITEPAY_API_KEY;
  }

  const response = await fetch(endpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify(payload),
  });

  const data = (await response.json().catch(() => ({}))) as {
    url?: string;
    checkout_url?: string;
    message?: string;
  };

  const checkoutUrl = data.url || data.checkout_url;
  if (!response.ok || !checkoutUrl) {
    logger.error('Erro ao criar checkout na InfinitePay', {
      status: response.status,
      body: data,
    });
    throw new AppError(
      data.message || 'Não foi possível gerar o link de pagamento na InfinitePay',
      502,
      'INFINITEPAY_CHECKOUT_ERROR',
    );
  }

  await PaymentOrderModel.create({
    coupleId,
    userId,
    provider: 'infinitepay',
    orderNsu,
    planoTipo: input.planoTipo,
    valorCentavos: plano.valorCentavos,
    checkoutUrl,
    status: 'pendente',
  });

  return {
    orderNsu,
    checkoutUrl,
    valorCentavos: plano.valorCentavos,
    planoTipo: input.planoTipo,
  };
}

/**
 * Confirma o pagamento diretamente na API oficial da InfinitePay (/payment_check)
 * antes de liberar o plano Premium (mitiga ausência de assinatura HMAC no webhook).
 */
export async function verifyAndActivateOrder(params: {
  orderNsu: string;
  transactionNsu?: string;
  slug?: string;
}) {
  const order = await PaymentOrderModel.findOne({ orderNsu: params.orderNsu });
  if (!order) {
    throw new AppError('Pedido não encontrado', 404, 'ORDER_NOT_FOUND');
  }

  if (order.status === 'pago') {
    return { paid: true, alreadyProcessed: true };
  }

  if (!isInfinitePayConfigured()) {
    throw new AppError('InfinitePay não configurada', 503, 'INFINITEPAY_NOT_CONFIGURED');
  }

  const usingApiKey = Boolean(env.INFINITEPAY_API_KEY);
  const checkEndpoint = usingApiKey
    ? INFINITEPAY_APIKEY_CHECK_URL
    : INFINITEPAY_PUBLIC_CHECK_URL;

  const checkPayload: Record<string, string> = {
    order_nsu: order.orderNsu,
  };
  if (env.INFINITEPAY_HANDLE) {
    checkPayload.handle = env.INFINITEPAY_HANDLE;
  }
  if (params.transactionNsu || order.transactionNsu) {
    checkPayload.transaction_nsu = params.transactionNsu || order.transactionNsu!;
  }
  if (params.slug || order.invoiceSlug) {
    checkPayload.slug = params.slug || order.invoiceSlug!;
  }

  const headers: Record<string, string> = { 'Content-Type': 'application/json' };
  if (env.INFINITEPAY_API_KEY) {
    headers['X-Api-Key'] = env.INFINITEPAY_API_KEY;
  }

  const res = await fetch(checkEndpoint, {
    method: 'POST',
    headers,
    body: JSON.stringify(checkPayload),
  });

  const checkData = (await res.json().catch(() => ({}))) as {
    paid?: boolean;
    success?: boolean;
  };

  if (!res.ok || !checkData.paid) {
    return { paid: false, alreadyProcessed: false };
  }

  const diasPlano = PLANOS_INFINITEPAY[order.planoTipo as 'mensal' | 'anual'].dias;
  const couple = await CoupleModel.findById(order.coupleId);
  if (couple) {
    const baseMs =
      couple.planoExpiraEm && couple.planoExpiraEm.getTime() > Date.now()
        ? couple.planoExpiraEm.getTime()
        : Date.now();
    couple.plano = 'premium';
    couple.planoExpiraEm = new Date(baseMs + diasPlano * 24 * 60 * 60 * 1000);
    await couple.save();
  }

  order.status = 'pago';
  order.pagoEm = new Date();
  if (params.transactionNsu) order.transactionNsu = params.transactionNsu;
  if (params.slug) order.invoiceSlug = params.slug;
  await order.save();

  await recordAudit({
    coupleId: order.coupleId.toString(),
    userId: order.userId.toString(),
    entidade: 'PaymentOrder',
    entidadeId: order._id.toString(),
    acao: 'update',
    diff: { status: 'pago', planoTipo: order.planoTipo, provider: 'infinitepay' },
  });

  return { paid: true, alreadyProcessed: false };
}
