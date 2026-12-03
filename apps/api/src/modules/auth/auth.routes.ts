import { Router, type Response } from 'express';
import { loginSchema, registerSchema, updateProfileSchema } from '@duozelo/shared';
import { env } from '../../config/env.js';
import { authGuard } from '../../middlewares/authGuard.js';
import { authRateLimiter } from '../../middlewares/rateLimit.js';
import { validate } from '../../middlewares/validate.js';
import {
  deleteAuthenticatedAccount,
  getAuthenticatedProfile,
  loginUser,
  registerUser,
  revokeRefreshToken,
  rotateRefreshToken,
  updateAuthenticatedProfile,
} from './auth.service.js';

const REFRESH_COOKIE_NAME = 'duozelo_refresh';
const REFRESH_MAX_AGE_MS = 7 * 24 * 60 * 60 * 1000;

function setRefreshCookie(res: Response, token: string) {
  const isProd = env.NODE_ENV === 'production';
  res.cookie(REFRESH_COOKIE_NAME, token, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/api/v1/auth',
    maxAge: REFRESH_MAX_AGE_MS,
  });
}

function clearRefreshCookie(res: Response) {
  const isProd = env.NODE_ENV === 'production';
  res.clearCookie(REFRESH_COOKIE_NAME, {
    httpOnly: true,
    secure: isProd,
    sameSite: isProd ? 'none' : 'lax',
    path: '/api/v1/auth',
  });
}

export const authRouter = Router();

authRouter.post(
  '/register',
  authRateLimiter,
  validate(registerSchema),
  async (req, res) => {
    const result = await registerUser(req.body, {
      ip: req.ip,
      ua: req.headers['user-agent'],
    });
    setRefreshCookie(res, result.refreshToken);
    res.status(201).json({
      user: result.user,
      couples: result.couples,
      accessToken: result.accessToken,
    });
  },
);

authRouter.post(
  '/login',
  authRateLimiter,
  validate(loginSchema),
  async (req, res) => {
    const result = await loginUser(req.body, {
      ip: req.ip,
      ua: req.headers['user-agent'],
    });
    setRefreshCookie(res, result.refreshToken);
    res.json({
      user: result.user,
      couples: result.couples,
      accessToken: result.accessToken,
    });
  },
);

authRouter.post('/refresh', async (req, res) => {
  const rawRefresh = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
  const result = await rotateRefreshToken(rawRefresh, {
    ip: req.ip,
    ua: req.headers['user-agent'],
  });
  setRefreshCookie(res, result.refreshToken);
  res.json({
    user: result.user,
    couples: result.couples,
    accessToken: result.accessToken,
  });
});

authRouter.post('/logout', async (req, res) => {
  const rawRefresh = req.cookies?.[REFRESH_COOKIE_NAME] as string | undefined;
  await revokeRefreshToken(rawRefresh);
  clearRefreshCookie(res);
  res.status(204).send();
});

authRouter.get('/me', authGuard, async (req, res) => {
  const profile = await getAuthenticatedProfile(req.user!.id);
  res.json(profile);
});

authRouter.patch('/me', authGuard, validate(updateProfileSchema), async (req, res) => {
  const profile = await updateAuthenticatedProfile(req.user!.id, req.body);
  res.json(profile);
});

authRouter.delete('/me', authGuard, async (req, res) => {
  await deleteAuthenticatedAccount(req.user!.id);
  clearRefreshCookie(res);
  res.status(204).send();
});
