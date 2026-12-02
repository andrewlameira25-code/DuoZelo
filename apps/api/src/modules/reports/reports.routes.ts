import { Router } from 'express';
import { authGuard } from '../../middlewares/authGuard.js';
import { tenantGuard } from '../../middlewares/tenantGuard.js';
import {
  exportTransactionsCsv,
  getCashflowProjection,
  getCoupleXRay,
} from './reports.service.js';

export const reportsRouter = Router({ mergeParams: true });

reportsRouter.use(authGuard, tenantGuard);

reportsRouter.get('/cashflow', async (req, res) => {
  const projection = await getCashflowProjection(req.coupleId!, req.user!.id);
  res.json(projection);
});

reportsRouter.get('/xray', async (req, res) => {
  const competencia =
    typeof req.query.competencia === 'string' ? req.query.competencia : undefined;
  const xray = await getCoupleXRay(req.coupleId!, req.user!.id, competencia);
  res.json(xray);
});

reportsRouter.get('/export.csv', async (req, res) => {
  const competencia =
    typeof req.query.competencia === 'string' ? req.query.competencia : undefined;
  const { filename, content } = await exportTransactionsCsv(
    req.coupleId!,
    req.user!.id,
    competencia,
  );
  res.setHeader('Content-Type', 'text/csv; charset=utf-8');
  res.setHeader('Content-Disposition', `attachment; filename="${filename}"`);
  res.send(content);
});
