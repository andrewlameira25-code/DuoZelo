import { Router } from 'express';
import { createTransactionSchema, listTransactionsQuerySchema } from '@duozelo/shared';
import { authGuard } from '../../middlewares/authGuard.js';
import { tenantGuard } from '../../middlewares/tenantGuard.js';
import { validate } from '../../middlewares/validate.js';
import {
  createTransaction,
  deleteTransaction,
  listTransactions,
} from './transactions.service.js';

export const transactionsRouter = Router({ mergeParams: true });

transactionsRouter.use(authGuard, tenantGuard);

transactionsRouter.get('/', validate(listTransactionsQuerySchema, 'query'), async (req, res) => {
  const result = await listTransactions(req.coupleId!, req.user!.id, req.query);
  res.json(result);
});

transactionsRouter.post('/', validate(createTransactionSchema), async (req, res) => {
  const created = await createTransaction(req.coupleId!, req.user!.id, req.body, {
    ip: req.ip,
    ua: req.headers['user-agent'],
  });
  res.status(201).json(created);
});

transactionsRouter.delete('/:transactionId', async (req, res) => {
  const txId = typeof req.params.transactionId === 'string' ? req.params.transactionId : '';
  await deleteTransaction(req.coupleId!, txId, req.user!.id, {
    ip: req.ip,
    ua: req.headers['user-agent'],
  });
  res.status(204).send();
});
