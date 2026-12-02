import { Router } from 'express';
import { upsertBudgetSchema } from '@duozelo/shared';
import { authGuard } from '../../middlewares/authGuard.js';
import { tenantGuard } from '../../middlewares/tenantGuard.js';
import { validate } from '../../middlewares/validate.js';
import { deleteBudget, listBudgets, upsertBudget } from './budgets.service.js';

export const budgetsRouter = Router({ mergeParams: true });

budgetsRouter.use(authGuard, tenantGuard);

budgetsRouter.get('/', async (req, res) => {
  const mes = typeof req.query.mes === 'string' ? req.query.mes : undefined;
  const result = await listBudgets(req.coupleId!, req.user!.id, mes);
  res.json(result);
});

budgetsRouter.put('/', validate(upsertBudgetSchema), async (req, res) => {
  const saved = await upsertBudget(req.coupleId!, req.body);
  res.json(saved);
});

budgetsRouter.delete('/:budgetId', async (req, res) => {
  const budgetId = typeof req.params.budgetId === 'string' ? req.params.budgetId : '';
  await deleteBudget(req.coupleId!, budgetId);
  res.status(204).send();
});
