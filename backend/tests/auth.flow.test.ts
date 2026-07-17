import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import request from 'supertest';
import app from '../app';
import { cleanupDemoTokens, ensureDemoUser, loginDemo } from './helpers/auth.helper';

describe('Flujo de autenticación', () => {
  beforeAll(async () => {
    await ensureDemoUser();
  });

  it('login devuelve access y refresh token', async () => {
    const res = await request(app).post('/api/auth/login').send({
      rut: '12.345.678-5',
      password: 'SidepDemo2026!',
    });
    expect(res.status).toBe(200);
    expect(res.body.success).toBe(true);
    expect(res.body.data.token).toBeTruthy();
    expect(res.body.data.refreshToken).toBeTruthy();
    expect(res.body.data.usuario.rol).toBe('ADMIN');
  });

  it('refresh renueva tokens y logout revoca sesión', async () => {
    const { token, refreshToken } = await loginDemo();

    const refreshRes = await request(app).post('/api/auth/refresh').send({ refreshToken });
    expect(refreshRes.status).toBe(200);
    expect(refreshRes.body.data.token).toBeTruthy();
    expect(refreshRes.body.data.refreshToken).toBeTruthy();

    const nuevoToken = refreshRes.body.data.token as string;

    const meRes = await request(app).get('/api/auth/me').set('Authorization', `Bearer ${nuevoToken}`);
    expect(meRes.status).toBe(200);
    expect(meRes.body.rut).toBe('12.345.678-5');

    const logoutRes = await request(app)
      .post('/api/auth/logout')
      .set('Authorization', `Bearer ${nuevoToken}`)
      .send({});
    expect(logoutRes.status).toBe(200);
    expect(logoutRes.body.success).toBe(true);

    const meTrasLogout = await request(app)
      .get('/api/auth/me')
      .set('Authorization', `Bearer ${nuevoToken}`);
    expect(meTrasLogout.status).toBe(401);
    expect(meTrasLogout.body.message).toBeTruthy();
  });

  it('credenciales inválidas devuelven message uniforme', async () => {
    const res = await request(app).post('/api/auth/login').send({
      rut: '12.345.678-5',
      password: 'incorrecta',
    });
    expect(res.status).toBe(401);
    expect(res.body.success).toBe(false);
    expect(res.body.message).toBeTruthy();
    expect(res.body.error).toBeUndefined();
  });

  afterAll(async () => {
    await cleanupDemoTokens();
  });
});
