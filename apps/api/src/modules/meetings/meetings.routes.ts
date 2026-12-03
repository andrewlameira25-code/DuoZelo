import { Router } from 'express';
import { saveMeetingSchema, updateAgreementSchema } from '@duozelo/shared';
import { authGuard } from '../../middlewares/authGuard.js';
import { tenantGuard } from '../../middlewares/tenantGuard.js';
import { validate } from '../../middlewares/validate.js';
import { requirePremium } from '../billing/planGuard.js';
import {
  generateMonthlyAgenda,
  getAgreement,
  listMeetings,
  saveMeetingMinute,
  signAgreement,
  updateAgreement,
} from './meetings.service.js';

export const meetingsRouter = Router({ mergeParams: true });

meetingsRouter.use(authGuard, tenantGuard);

meetingsRouter.get('/agreement', async (req, res) => {
  const agreement = await getAgreement(req.coupleId!);
  res.json(agreement);
});

meetingsRouter.patch(
  '/agreement',
  requirePremium('O Acordo do Casal'),
  validate(updateAgreementSchema),
  async (req, res) => {
    const agreement = await updateAgreement(req.coupleId!, req.user!.id, req.body, {
      ip: req.ip,
      ua: req.headers['user-agent'],
    });
    res.json(agreement);
  },
);

meetingsRouter.post('/agreement/sign', requirePremium('A assinatura do Acordo'), async (req, res) => {
  const agreement = await signAgreement(req.coupleId!, req.user!.id);
  res.json(agreement);
});

meetingsRouter.get('/agenda', async (req, res) => {
  const competencia =
    typeof req.query.competencia === 'string' ? req.query.competencia : undefined;
  const agenda = await generateMonthlyAgenda(req.coupleId!, req.user!.id, competencia);
  res.json(agenda);
});

meetingsRouter.get('/', async (req, res) => {
  const atas = await listMeetings(req.coupleId!);
  res.json({ atas });
});

meetingsRouter.post('/', requirePremium('O registro de atas mensais'), validate(saveMeetingSchema), async (req, res) => {
  const saved = await saveMeetingMinute(req.coupleId!, req.user!.id, req.body);
  res.status(201).json(saved);
});
