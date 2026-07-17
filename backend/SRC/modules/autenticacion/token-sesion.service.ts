import { randomUUID } from 'crypto';
import prisma from '../../prisma';
import {
  emitirAccessToken,
  emitirRefreshToken,
  type TokenEmitido,
  verifyRefreshToken,
} from '../../utils/security/jwt';

export async function registrarTokensEmitidos(
  usuarioRut: string,
  access: TokenEmitido,
  refresh: TokenEmitido,
): Promise<void> {
  await prisma.tokenSesion.createMany({
    data: [
      {
        id: randomUUID(),
        usuarioRut,
        jti: access.jti,
        tipo: 'access',
        expiraEn: access.expiraEn,
      },
      {
        id: randomUUID(),
        usuarioRut,
        jti: refresh.jti,
        tipo: 'refresh',
        expiraEn: refresh.expiraEn,
      },
    ],
  });
}

export async function tokenEstaRevocado(jti: string | undefined | null): Promise<boolean> {
  if (!jti?.trim()) return false;
  const row = await prisma.tokenSesion.findUnique({ where: { jti } });
  return row?.revocadoEn != null;
}

export async function revocarPorJti(jti: string | undefined | null): Promise<void> {
  if (!jti?.trim()) return;
  await prisma.tokenSesion.updateMany({
    where: { jti, revocadoEn: null },
    data: { revocadoEn: new Date() },
  });
}

export async function revocarTodasSesionesUsuario(usuarioRut: string): Promise<void> {
  await prisma.tokenSesion.updateMany({
    where: { usuarioRut, revocadoEn: null },
    data: { revocadoEn: new Date() },
  });
}

export async function emitirParTokens(usuarioRut: string) {
  const access = emitirAccessToken(usuarioRut);
  const refresh = emitirRefreshToken(usuarioRut);
  await registrarTokensEmitidos(usuarioRut, access, refresh);
  return { accessToken: access.token, refreshToken: refresh.token, accessJti: access.jti, refreshJti: refresh.jti };
}

export async function refrescarSesion(refreshToken: string) {
  const payload = verifyRefreshToken(refreshToken);
  if (!payload?.jti) {
    throw new Error('Refresh token inválido o expirado.');
  }
  if (await tokenEstaRevocado(payload.jti)) {
    throw new Error('Sesión revocada. Inicie sesión nuevamente.');
  }
  const row = await prisma.tokenSesion.findUnique({ where: { jti: payload.jti } });
  if (!row || row.tipo !== 'refresh' || row.expiraEn < new Date()) {
    throw new Error('Refresh token inválido o expirado.');
  }
  await revocarPorJti(payload.jti);
  return emitirParTokens(payload.rut);
}

export async function limpiarTokensExpirados(): Promise<number> {
  const result = await prisma.tokenSesion.deleteMany({
    where: { expiraEn: { lt: new Date(Date.now() - 7 * 86_400_000) } },
  });
  return result.count;
}
