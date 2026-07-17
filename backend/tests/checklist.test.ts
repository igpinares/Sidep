import { beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../app';
import { ensureDemoUser, loginDemo } from './helpers/auth.helper';

describe('API Checklist', () => {
  let token = '';

  beforeAll(async () => {
    await ensureDemoUser();
    ({ token } = await loginDemo());
  });

  it('lista plantillas de checklist', async () => {
    const res = await request(app)
      .get('/api/logistica/checklist/plantillas')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(Array.isArray(res.body.data)).toBe(true);
  });

  it('historial de checklist responde estructura esperada', async () => {
    const res = await request(app)
      .get('/api/logistica/checklist/historial')
      .set('Authorization', `Bearer ${token}`);

    expect(res.status).toBe(200);
    expect(res.body).toHaveProperty('data');
    expect(Array.isArray(res.body.data)).toBe(true);
  });
});
