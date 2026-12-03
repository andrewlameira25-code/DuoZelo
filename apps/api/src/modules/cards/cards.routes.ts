import { Router } from 'express';
import {
  createCardPurchaseSchema,
  createCardSchema,
  payInvoiceSchema,
} from '@duozelo/shared';
import { authGuard } from '../../middlewares/authGuard.js';
import { tenantGuard } from '../../middlewares/tenantGuard.js';
import { validate } from '../../middlewares/validate.js';
import {
  archiveCard,
  createCard,
  createCardPurchase,
  listCardsWithInvoices,
  payInvoice,
} from './cards.service.js';

export const cardsRouter = Router({ mergeParams: true });

cardsRouter.use(authGuard, tenantGuard);

cardsRouter.get('/', async (req, res) => {
  const competencia =
    typeof req.query.competencia === 'string' ? req.query.competencia : undefined;
  const result = await listCardsWithInvoices(req.coupleId!, req.user!.id, competencia);
  res.json(result);
});

cardsRouter.post('/', validate(createCardSchema), async (req, res) => {
  const created = await createCard(req.coupleId!, req.user!.id, req.body, {
    ip: req.ip,
    ua: req.headers['user-agent'],
  });
  res.status(201).json(created);
});

cardsRouter.post(
  '/:cardId/purchases',
  validate(createCardPurchaseSchema),
  async (req, res) => {
    const cardId = typeof req.params.cardId === 'string' ? req.params.cardId : '';
    const result = await createCardPurchase(req.coupleId!, cardId, req.user!.id, req.body, {
      ip: req.ip,
      ua: req.headers['user-agent'],
    });
    res.status(201).json(result);
  },
);

cardsRouter.post(
  '/invoices/:invoiceId/pay',
  validate(payInvoiceSchema),
  async (req, res) => {
    const invoiceId = typeof req.params.invoiceId === 'string' ? req.params.invoiceId : '';
    await payInvoice(req.coupleId!, invoiceId, req.user!.id, req.body, {
      ip: req.ip,
      ua: req.headers['user-agent'],
    });
    res.status(204).send();
  },
);

cardsRouter.delete('/:cardId', async (req, res) => {
  const cardId = typeof req.params.cardId === 'string' ? req.params.cardId : '';
  await archiveCard(req.coupleId!, cardId, req.user!.id);
  res.status(204).send();
});
