import { Router } from 'express';
import { createDebtSchema, updateDebtSchema } from '@duozelo/shared';
import { authGuard } from '../../middlewares/authGuard.js';
import { tenantGuard } from '../../middlewares/tenantGuard.js';
import { validate } from '../../middlewares/validate.js';
import {
  createDebt,
  deleteDebt,
  listDebtsWithSimulation,
  updateDebt,
} from './debts.service.js';

export const debtsRouter = Router({ mergeParams: true });

debtsRouter.use(authGuard, tenantGuard);

debtsRouter.get('/', async (req, res) => {
  const extraRaw = Number(req.query.extraMensal ?? 0);
  const extraMensal = Number.isFinite(extraRaw) && extraRaw >= 0 ? Math.round(extraRaw) : 0;
  const result = await listDebtsWithSimulation(req.coupleId!, extraMensal);
  res.json(result);
});

debtsRouter.post('/', validate(createDebtSchema), async (req, res) => {
  const created = await createDebt(req.coupleId!, req.body);
  res.status(201).json(created);
});

debtsRouter.patch('/:debtId', validate(updateDebtSchema), async (req, res) => {
  const debtId = typeof req.params.debtId === 'string' ? req.params.debtId : '';
  const updated = await updateDebt(req.coupleId!, debtId, req.body);
  res.json(updated);
});

debtsRouter.delete('/:debtId', async (req, res) => {
  const debtId = typeof req.params.debtId === 'string' ? req.params.debtId : '';
  await deleteDebt(req.coupleId!, debtId);
  res.status(204).send();
});
