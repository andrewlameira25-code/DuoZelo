import { Router } from 'express';
import { z } from 'zod';
import { authGuard } from '../../middlewares/authGuard.js';
import { adminGuard, isAdminEmail } from '../../middlewares/adminGuard.js';
import { validate } from '../../middlewares/validate.js';
import { AppError } from '../../utils/appError.js';
import { getAdminOverview, updateCouplePlanAsAdmin } from './admin.service.js';

export const adminRouter = Router();

adminRouter.get('/me', authGuard, (req, res) => {
  res.json({
    isAdmin: isAdminEmail(req.user?.email),
    email: req.user?.email ?? null,
  });
});

adminRouter.get('/overview', authGuard, adminGuard, async (req, res) => {
  const period = typeof req.query.period === 'string' ? req.query.period : undefined;
  const from = typeof req.query.from === 'string' ? req.query.from : undefined;
  const to = typeof req.query.to === 'string' ? req.query.to : undefined;

  const data = await getAdminOverview({ period, from, to });
  res.json(data);
});

const adminPlanActionSchema = z.object({
  action: z.enum(['grant_lifetime', 'revoke_lifetime', 'extend_trial_14d']),
});

adminRouter.patch(
  '/couples/:coupleId/plan',
  authGuard,
  adminGuard,
  validate(adminPlanActionSchema),
  async (req, res) => {
    const coupleId = typeof req.params.coupleId === 'string' ? req.params.coupleId : '';
    if (!coupleId) {
      throw new AppError('coupleId obrigatório', 400, 'INVALID_ID');
    }

    const result = await updateCouplePlanAsAdmin(coupleId, req.body.action, req.user!.id);
    res.json(result);
  },
);
