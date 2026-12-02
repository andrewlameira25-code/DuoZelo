import { Router } from 'express';
import { authGuard } from '../../middlewares/authGuard.js';
import { tenantGuard } from '../../middlewares/tenantGuard.js';
import {
  listNotifications,
  markAllNotificationsRead,
  markNotificationRead,
} from './notifications.service.js';

export const notificationsRouter = Router({ mergeParams: true });

notificationsRouter.use(authGuard, tenantGuard);

notificationsRouter.get('/', async (req, res) => {
  const result = await listNotifications(req.coupleId!, req.user!.id);
  res.json(result);
});

notificationsRouter.patch('/:id/read', async (req, res) => {
  const id = typeof req.params.id === 'string' ? req.params.id : '';
  await markNotificationRead(req.coupleId!, req.user!.id, id);
  res.status(204).send();
});

notificationsRouter.post('/read-all', async (req, res) => {
  await markAllNotificationsRead(req.coupleId!, req.user!.id);
  res.status(204).send();
});
