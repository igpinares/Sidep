import request from 'supertest';
import app from '../../app';
import prisma from '../../SRC/prisma';
import { DEMO_PASSWORD, DEMO_RUT, sembrarUsuarioDemo } from '../../scripts/seed-demo-usuario';

export async function ensureDemoUser(): Promise<void> {
  await sembrarUsuarioDemo();
}

export async function loginDemo(): Promise<{ token: string; refreshToken: string }> {
  const res = await request(app).post('/api/auth/login').send({
    rut: DEMO_RUT,
    password: DEMO_PASSWORD,
  });
  if (res.status !== 200) {
    throw new Error(`Login demo falló (${res.status}): ${JSON.stringify(res.body)}`);
  }
  return {
    token: res.body.data.token as string,
    refreshToken: res.body.data.refreshToken as string,
  };
}

export async function cleanupDemoTokens(): Promise<void> {
  await prisma.tokenSesion.deleteMany({ where: { usuarioRut: DEMO_RUT } });
}
