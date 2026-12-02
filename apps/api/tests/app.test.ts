import { describe, expect, it } from 'vitest';
import request from 'supertest';

process.env.NODE_ENV = 'test';
process.env.MONGO_URI = 'mongodb://localhost:27017/duozelo_test';
process.env.JWT_ACCESS_SECRET = 'test-access-secret-com-mais-de-32-caracteres-123';
process.env.JWT_REFRESH_SECRET = 'test-refresh-secret-com-mais-de-32-caracteres-123';

const { createApp } = await import('../src/app.js');
const { buildVisibilityFilter } = await import('../src/middlewares/tenantGuard.js');

describe('DuoZelo API — Fundação (Sprint 0.1)', () => {
  const app = createApp();

  it('responde em GET /health com metadados do serviço', async () => {
    const res = await request(app).get('/health');
    expect(res.status).toBe(200);
    expect(res.body.service).toBe('duozelo-api');
    expect(res.body.database).toBeDefined();
  });

  it('responde em GET /api/v1 com informações da API', async () => {
    const res = await request(app).get('/api/v1');
    expect(res.status).toBe(200);
    expect(res.body.nome).toBe('DuoZelo API');
  });

  it('retorna 404 padronizado para rotas inexistentes', async () => {
    const res = await request(app).get('/api/v1/rota-que-nao-existe');
    expect(res.status).toBe(404);
    expect(res.body.codigo).toBe('NOT_FOUND');
  });

  it('buildVisibilityFilter garante isolamento por coupleId, soft delete e privacidade', () => {
    const filter = buildVisibilityFilter('couple-1', 'user-1');
    expect(filter).toEqual({
      coupleId: 'couple-1',
      deletedAt: { $exists: false },
      $or: [{ visibilidade: 'compartilhada' }, { autorId: 'user-1' }],
    });
  });
});
