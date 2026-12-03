import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import cookieParser from 'cookie-parser';
import { env } from './config/env.js';
import { getDatabaseHealth } from './config/database.js';
import { apiRateLimiter } from './middlewares/rateLimit.js';
import { errorHandler } from './middlewares/errorHandler.js';
import { AppError } from './utils/appError.js';
import { authRouter } from './modules/auth/auth.routes.js';
import { couplesRouter, invitesRouter } from './modules/couples/couples.routes.js';
import { accountsRouter } from './modules/accounts/accounts.routes.js';
import { categoriesRouter } from './modules/categories/categories.routes.js';
import { transactionsRouter } from './modules/transactions/transactions.routes.js';
import { dashboardRouter } from './modules/dashboard/dashboard.routes.js';
import { settlementsRouter } from './modules/settlements/settlements.routes.js';
import { budgetsRouter } from './modules/budgets/budgets.routes.js';
import { recurringsRouter } from './modules/recurrings/recurrings.routes.js';
import { goalsRouter } from './modules/goals/goals.routes.js';
import { notificationsRouter } from './modules/notifications/notifications.routes.js';
import { meetingsRouter } from './modules/meetings/meetings.routes.js';
import { reportsRouter } from './modules/reports/reports.routes.js';
import { cardsRouter } from './modules/cards/cards.routes.js';
import { debtsRouter } from './modules/debts/debts.routes.js';
import { billingRouter, billingWebhookRouter } from './modules/billing/billing.routes.js';
import { generosityRouter } from './modules/generosity/generosity.routes.js';
import { adminRouter } from './modules/admin/admin.routes.js';

export function createApp() {
  const app = express();

  app.set('trust proxy', 1);
  app.use(helmet());
  app.use(
    cors({
      origin: (origin, callback) => {
        if (!origin || env.corsOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new AppError('Origem não autorizada pelo CORS', 403, 'CORS_FORBIDDEN'));
      },
      credentials: true,
    }),
  );
  app.use(express.json({ limit: '1mb' }));
  app.use(cookieParser());
  app.use('/api', apiRateLimiter);

  app.get('/health', (_req, res) => {
    const db = getDatabaseHealth();
    const statusCode = db.connected || env.NODE_ENV === 'test' ? 200 : 503;

    res.status(statusCode).json({
      service: 'duozelo-api',
      status: db.connected ? 'ok' : 'degraded',
      database: db,
      timestamp: new Date().toISOString(),
    });
  });

  app.get('/api/v1', (_req, res) => {
    res.json({
      nome: 'DuoZelo API',
      versao: '4.0.0-phase4',
      status: 'operacional',
    });
  });

  app.use('/api/v1/auth', authRouter);
  app.use('/api/v1/couples', couplesRouter);
  app.use('/api/v1/couples/:coupleId/accounts', accountsRouter);
  app.use('/api/v1/couples/:coupleId/categories', categoriesRouter);
  app.use('/api/v1/couples/:coupleId/transactions', transactionsRouter);
  app.use('/api/v1/couples/:coupleId/dashboard', dashboardRouter);
  app.use('/api/v1/couples/:coupleId/settlements', settlementsRouter);
  app.use('/api/v1/couples/:coupleId/budgets', budgetsRouter);
  app.use('/api/v1/couples/:coupleId/recurrings', recurringsRouter);
  app.use('/api/v1/couples/:coupleId/goals', goalsRouter);
  app.use('/api/v1/couples/:coupleId/notifications', notificationsRouter);
  app.use('/api/v1/couples/:coupleId/meetings', meetingsRouter);
  app.use('/api/v1/couples/:coupleId/reports', reportsRouter);
  app.use('/api/v1/couples/:coupleId/cards', cardsRouter);
  app.use('/api/v1/couples/:coupleId/debts', debtsRouter);
  app.use('/api/v1/couples/:coupleId/billing', billingRouter);
  app.use('/api/v1/couples/:coupleId/generosity', generosityRouter);
  app.use('/api/v1/webhooks', billingWebhookRouter);
  app.use('/api/v1/invites', invitesRouter);
  app.use('/api/v1/admin', adminRouter);

  app.use((_req, _res, next) => {
    next(new AppError('Rota não encontrada', 404, 'NOT_FOUND'));
  });

  app.use(errorHandler);

  return app;
}
