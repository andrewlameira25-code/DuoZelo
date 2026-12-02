import { describe, expect, it } from 'vitest';
import request from 'supertest';
import jwt from 'jsonwebtoken';

process.env.NODE_ENV = 'test';
process.env.MONGO_URI = 'mongodb://localhost:27017/duozelo_test';
process.env.JWT_ACCESS_SECRET = 'test-access-secret-com-mais-de-32-caracteres-123';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-com-mais-de-32-caracteres-123';

const { createApp } = await import('../src/app.js');
const { hashToken } = await import('../src/modules/auth/auth.service.js');

describe('DuoZelo API — Auth & Tenant Security (Sprint 0.2)', () => {
  const app = createApp();

  it('gera hash SHA-256 determinístico para refresh tokens', () => {
    const h1 = hashToken('token-secreto');
    const h2 = hashToken('token-secreto');
    expect(h1).toBe(h2);
    expect(h1).toHaveLength(64);
    expect(h1).not.toBe('token-secreto');
  });

  it('rejeita cadastro com dados inválidos via Zod (400)', async () => {
    const res = await request(app).post('/api/v1/auth/register').send({
      nome: 'A',
      email: 'email-invalido',
      senha: '123',
    });
    expect(res.status).toBe(400);
    expect(res.body.codigo).toBe('VALIDATION_ERROR');
  });

  it('bloqueia acesso a /api/v1/auth/me sem Bearer token (401)', async () => {
    const res = await request(app).get('/api/v1/auth/me');
    expect(res.status).toBe(401);
    expect(res.body.codigo).toBe('UNAUTHORIZED');
  });

  it('bloqueia /api/v1/couples/:coupleId com coupleId inválido mesmo autenticado (400)', async () => {
    const token = jwt.sign(
      { sub: '507f1f77bcf86cd799439011', email: 'teste@duozelo.com' },
      process.env.JWT_ACCESS_SECRET!,
      { expiresIn: '5m' },
    );

    const res = await request(app)
      .get('/api/v1/couples/id-invalido')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(400);
    expect(res.body.codigo).toBe('INVALID_COUPLE_ID');
  });
});
