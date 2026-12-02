import { Router } from 'express';
import { settleSchema } from '@duozelo/shared';
import { authGuard } from '../../middlewares/authGuard.js';
import { tenantGuard } from '../../middlewares/tenantGuard.js';
import { validate } from '../../middlewares/validate.js';
import { createSettlement, getSettlementSummary } from './settlements.service.js';

export const settlementsRouter = Router({ mergeParams: true });

settlementsRouter.use(authGuard, tenantGuard);

settlementsRouter.get('/summary', async (req, res) => {
  const competencia = typeof req.query.competencia === 'string' ? req.query.competencia : undefined;
  const summary = await getSettlementSummary(req.coupleId!, competencia);
  res.json(summary);
});

settlementsRouter.post('/settle', validate(settleSchema), async (req, res) => {
  const updated = await createSettlement(req.coupleId!, req.user!.id, req.body, {
    ip: req.ip,
    ua: req.headers['user-agent'],
  });
  res.status(201).json(updated);
});
