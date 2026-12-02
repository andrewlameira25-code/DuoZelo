import { Router } from 'express';
import { createRecurringSchema, updateRecurringSchema } from '@duozelo/shared';
import { authGuard } from '../../middlewares/authGuard.js';
import { tenantGuard } from '../../middlewares/tenantGuard.js';
import { validate } from '../../middlewares/validate.js';
import {
  createRecurring,
  deleteRecurring,
  listRecurrings,
  processRecurringsForMonth,
  updateRecurring,
} from './recurrings.service.js';

export const recurringsRouter = Router({ mergeParams: true });

recurringsRouter.use(authGuard, tenantGuard);

recurringsRouter.get('/', async (req, res) => {
  const items = await listRecurrings(req.coupleId!);
  res.json({ recorrencias: items });
});

recurringsRouter.post('/', validate(createRecurringSchema), async (req, res) => {
  const created = await createRecurring(req.coupleId!, req.user!.id, req.body);
  res.status(201).json(created);
});

recurringsRouter.post('/process', async (req, res) => {
  const competencia =
    typeof req.body?.competencia === 'string' ? req.body.competencia : undefined;
  const result = await processRecurringsForMonth(req.coupleId!, req.user!.id, competencia, {
    ip: req.ip,
    ua: req.headers['user-agent'],
  });
  res.json(result);
});

recurringsRouter.patch(
  '/:recurringId',
  validate(updateRecurringSchema),
  async (req, res) => {
    const recId = typeof req.params.recurringId === 'string' ? req.params.recurringId : '';
    const updated = await updateRecurring(req.coupleId!, recId, req.body);
    res.json(updated);
  },
);

recurringsRouter.delete('/:recurringId', async (req, res) => {
  const recId = typeof req.params.recurringId === 'string' ? req.params.recurringId : '';
  await deleteRecurring(req.coupleId!, recId);
  res.status(204).send();
});
