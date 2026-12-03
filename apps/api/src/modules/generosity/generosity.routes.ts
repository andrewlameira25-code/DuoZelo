import { Router } from 'express';
import { createGenerositySchema } from '@duozelo/shared';
import { authGuard } from '../../middlewares/authGuard.js';
import { tenantGuard } from '../../middlewares/tenantGuard.js';
import { validate } from '../../middlewares/validate.js';
import { requirePremium } from '../billing/planGuard.js';
import {
  createGenerosity,
  deleteGenerosity,
  listGenerosity,
} from './generosity.service.js';

export const generosityRouter = Router({ mergeParams: true });

generosityRouter.use(authGuard, tenantGuard);

generosityRouter.get('/', async (req, res) => {
  const competencia =
    typeof req.query.competencia === 'string' ? req.query.competencia : undefined;
  const result = await listGenerosity(req.coupleId!, req.user!.id, competencia);
  res.json(result);
});

generosityRouter.post('/', requirePremium('O Módulo Generosidade'), validate(createGenerositySchema), async (req, res) => {
  const created = await createGenerosity(req.coupleId!, req.user!.id, req.body);
  res.status(201).json(created);
});

generosityRouter.delete('/:id', async (req, res) => {
  const id = typeof req.params.id === 'string' ? req.params.id : '';
  await deleteGenerosity(req.coupleId!, id);
  res.status(204).send();
});
