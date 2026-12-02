import rateLimit from 'express-rate-limit';

export const apiRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    erro: 'Muitas requisições em pouco tempo. Tente novamente em alguns minutos.',
    codigo: 'RATE_LIMIT_EXCEEDED',
  },
});

export const authRateLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  max: 20,
  standardHeaders: true,
  legacyHeaders: false,
  message: {
    erro: 'Muitas tentativas de autenticação. Aguarde 15 minutos.',
    codigo: 'AUTH_RATE_LIMIT_EXCEEDED',
  },
});
