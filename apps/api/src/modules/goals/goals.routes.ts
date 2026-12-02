import { Router } from 'express';
import { createContributionSchema, createGoalSchema, updateGoalSchema } from '@duozelo/shared';
import { authGuard } from '../../middlewares/authGuard.js';
import { tenantGuard } from '../../middlewares/tenantGuard.js';
import { validate } from '../../middlewares/validate.js';
import {
  addContribution,
  createGoal,
  deleteGoal,
  listGoals,
  updateGoal,
} from './goals.service.js';

export const goalsRouter = Router({ mergeParams: true });

goalsRouter.use(authGuard, tenantGuard);

goalsRouter.get('/', async (req, res) => {
  const metas = await listGoals(req.coupleId!);
  res.json({ metas });
});

goalsRouter.post('/', validate(createGoalSchema), async (req, res) => {
  const created = await createGoal(req.coupleId!, req.user!.id, req.body, {
    ip: req.ip,
    ua: req.headers['user-agent'],
  });
  res.status(201).json(created);
});

goalsRouter.post(
  '/:goalId/contributions',
  validate(createContributionSchema),
  async (req, res) => {
    const goalId = typeof req.params.goalId === 'string' ? req.params.goalId : '';
    const result = await addContribution(req.coupleId!, goalId, req.user!.id, req.body, {
      ip: req.ip,
      ua: req.headers['user-agent'],
    });
    res.status(201).json(result);
  },
);

goalsRouter.patch('/:goalId', validate(updateGoalSchema), async (req, res) => {
  const goalId = typeof req.params.goalId === 'string' ? req.params.goalId : '';
  const updated = await updateGoal(req.coupleId!, goalId, req.user!.id, req.body, {
    ip: req.ip,
    ua: req.headers['user-agent'],
  });
  res.json(updated);
});

goalsRouter.delete('/:goalId', async (req, res) => {
  const goalId = typeof req.params.goalId === 'string' ? req.params.goalId : '';
  await deleteGoal(req.coupleId!, goalId);
  res.status(204).send();
});
