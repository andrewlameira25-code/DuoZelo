import { Router } from 'express';
import { createAccountSchema, updateAccountSchema } from '@duozelo/shared';
import { authGuard } from '../../middlewares/authGuard.js';
import { tenantGuard } from '../../middlewares/tenantGuard.js';
import { validate } from '../../middlewares/validate.js';
import {
  archiveAccount,
  createAccount,
  listAccounts,
  updateAccount,
} from './accounts.service.js';

export const accountsRouter = Router({ mergeParams: true });

accountsRouter.use(authGuard, tenantGuard);

accountsRouter.get('/', async (req, res) => {
  const result = await listAccounts(req.coupleId!, req.user!.id);
  res.json(result);
});

accountsRouter.post('/', validate(createAccountSchema), async (req, res) => {
  const account = await createAccount(req.coupleId!, req.user!.id, req.body, {
    ip: req.ip,
    ua: req.headers['user-agent'],
  });
  res.status(201).json(account);
});

accountsRouter.patch('/:accountId', validate(updateAccountSchema), async (req, res) => {
  const accountId = typeof req.params.accountId === 'string' ? req.params.accountId : '';
  const updated = await updateAccount(req.coupleId!, accountId, req.user!.id, req.body, {
    ip: req.ip,
    ua: req.headers['user-agent'],
  });
  res.json(updated);
});

accountsRouter.delete('/:accountId', async (req, res) => {
  const accountId = typeof req.params.accountId === 'string' ? req.params.accountId : '';
  await archiveAccount(req.coupleId!, accountId, req.user!.id, {
    ip: req.ip,
    ua: req.headers['user-agent'],
  });
  res.status(204).send();
});
