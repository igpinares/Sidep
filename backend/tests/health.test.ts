import { describe, it, expect } from 'vitest';
import request from 'supertest';
import app from '../app';

describe('GET /api/health', () => {
  it('responde con estructura esperada', async () => {
    const res = await request(app).get('/api/health');
    expect([200, 503]).toContain(res.status);
    expect(res.body).toHaveProperty('servicio', 'SIDEP API');
    expect(res.body).toHaveProperty('baseDatos');
    expect(res.body).toHaveProperty('latenciaMs');
  });
});
