import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../app';
import { ensureDemoUser, loginDemo } from './helpers/auth.helper';

describe('API Partes', () => {
  let token = '';

  beforeAll(async () => {
    await ensureDemoUser();
    ({ token } = await loginDemo());
  });

  it('lista partes paginados con autenticación', async () => {
    const res = await request(app)
      .get('/api/operaciones/partes/pagina')
      .query({ page: 1, pageSize: 5 })
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('items');
    expect(Array.isArray(res.body.items)).toBe(true);
  });

  it('sin token responde 401 con message', async () => {
    const res = await request(app).get('/api/operaciones/partes/pagina');
    expect(res.status).toBe(401);
    expect(res.body.message).toBeTruthy();
  });
});
