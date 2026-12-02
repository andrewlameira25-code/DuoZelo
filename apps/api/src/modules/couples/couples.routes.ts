import { Router } from 'express';
import { createInviteSchema, updateCoupleSchema } from '@duozelo/shared';
import { authGuard } from '../../middlewares/authGuard.js';
import { tenantGuard } from '../../middlewares/tenantGuard.js';
import { validate } from '../../middlewares/validate.js';
import {
  acceptCoupleInvite,
  createCoupleInvite,
  getCoupleDetails,
  getInvitePreview,
  updateCouple,
} from './couples.service.js';

export const couplesRouter = Router();

couplesRouter.get('/:coupleId', authGuard, tenantGuard, async (req, res) => {
  const details = await getCoupleDetails(req.coupleId!);
  res.json(details);
});

couplesRouter.patch(
  '/:coupleId',
  authGuard,
  tenantGuard,
  validate(updateCoupleSchema),
  async (req, res) => {
    const details = await updateCouple(req.coupleId!, req.user!.id, req.body, {
      ip: req.ip,
      ua: req.headers['user-agent'],
    });
    res.json(details);
  },
);

couplesRouter.post(
  '/:coupleId/invites',
  authGuard,
  tenantGuard,
  validate(createInviteSchema),
  async (req, res) => {
    const invite = await createCoupleInvite(req.coupleId!, req.user!.id, req.body, {
      ip: req.ip,
      ua: req.headers['user-agent'],
    });
    res.status(201).json(invite);
  },
);

export const invitesRouter = Router();

invitesRouter.get('/:token', async (req, res) => {
  const preview = await getInvitePreview(req.params.token);
  res.json(preview);
});

invitesRouter.post('/:token/accept', authGuard, async (req, res) => {
  const rawToken = req.params.token;
  const token = typeof rawToken === 'string' ? rawToken : '';
  const couple = await acceptCoupleInvite(token, req.user!.id, {
    ip: req.ip,
    ua: req.headers['user-agent'],
  });
  res.json(couple);
});
