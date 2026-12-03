import { Router } from 'express';
import { createCheckoutSchema } from '@duozelo/shared';
import { authGuard } from '../../middlewares/authGuard.js';
import { tenantGuard } from '../../middlewares/tenantGuard.js';
import { validate } from '../../middlewares/validate.js';
import { logger } from '../../utils/logger.js';
import {
  createInfinitePayCheckout,
  getBillingStatus,
  verifyAndActivateOrder,
} from './infinitepay.service.js';

export const billingRouter = Router({ mergeParams: true });

billingRouter.use(authGuard, tenantGuard);

billingRouter.get('/status', async (req, res) => {
  const status = await getBillingStatus(req.coupleId!);
  res.json(status);
});

billingRouter.post('/checkout', validate(createCheckoutSchema), async (req, res) => {
  const checkout = await createInfinitePayCheckout(req.coupleId!, req.user!.id, req.body);
  res.status(201).json(checkout);
});

billingRouter.post('/verify/:orderNsu', async (req, res) => {
  const orderNsu = typeof req.params.orderNsu === 'string' ? req.params.orderNsu : '';
  const transactionNsu =
    typeof req.body?.transactionNsu === 'string' ? req.body.transactionNsu : undefined;
  const slug = typeof req.body?.slug === 'string' ? req.body.slug : undefined;

  const result = await verifyAndActivateOrder({ orderNsu, transactionNsu, slug });
  res.json(result);
});

export const billingWebhookRouter = Router();

billingWebhookRouter.post('/infinitepay', async (req, res) => {
  const orderNsu =
    typeof req.body?.order_nsu === 'string' ? req.body.order_nsu : undefined;
  const transactionNsu =
    typeof req.body?.transaction_nsu === 'string' ? req.body.transaction_nsu : undefined;
  const slug =
    typeof req.body?.invoice_slug === 'string'
      ? req.body.invoice_slug
      : typeof req.body?.slug === 'string'
        ? req.body.slug
        : undefined;

  if (!orderNsu) {
    res.status(400).json({ erro: 'order_nsu obrigatório' });
    return;
  }

  try {
    await verifyAndActivateOrder({ orderNsu, transactionNsu, slug });
    res.status(200).json({ ok: true });
  } catch (err) {
    logger.warn('Webhook InfinitePay não confirmado', {
      orderNsu,
      error: err instanceof Error ? err.message : String(err),
    });
    res.status(200).json({ ok: false });
  }
});
