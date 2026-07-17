import jwt, { type SignOptions } from 'jsonwebtoken';
import { randomUUID } from 'crypto';

const JWT_SECRET_ENV = process.env.JWT_SECRET?.trim();
const JWT_REFRESH_SECRET_ENV = process.env.JWT_REFRESH_SECRET?.trim() || JWT_SECRET_ENV;

if (!JWT_SECRET_ENV && process.env.NODE_ENV === 'production') {
  throw new Error('JWT_SECRET es obligatorio en producción.');
}
if (!JWT_SECRET_ENV) {
  console.warn('[SIDEP] JWT_SECRET no configurado — solo válido para desarrollo local.');
}

const JWT_SECRET = JWT_SECRET_ENV || 'default_secret_key_change_me_in_prod';
const JWT_REFRESH_SECRET = JWT_REFRESH_SECRET_ENV || JWT_SECRET;

export type TokenTipo = 'access' | 'refresh';

export type TokenPayload = {
  rut: string;
  jti: string;
  type: TokenTipo;
};

export type TokenEmitido = {
  token: string;
  jti: string;
  tipo: TokenTipo;
  expiraEn: Date;
};

const ACCESS_TTL = process.env.JWT_ACCESS_TTL || '8h';
const REFRESH_TTL = process.env.JWT_REFRESH_TTL || '7d';

function expiraEnDesdeTtl(ttl: string): Date {
  const match = ttl.match(/^(\d+)([smhd])$/);
  if (!match) return new Date(Date.now() + 8 * 3600_000);
  const n = Number(match[1]);
  const unit = match[2];
  const mult = unit === 's' ? 1000 : unit === 'm' ? 60_000 : unit === 'h' ? 3_600_000 : 86_400_000;
  return new Date(Date.now() + n * mult);
}

export function emitirAccessToken(rut: string): TokenEmitido {
  const jti = randomUUID();
  const expiraEn = expiraEnDesdeTtl(ACCESS_TTL);
  const token = jwt.sign({ rut, type: 'access' }, JWT_SECRET, {
    expiresIn: ACCESS_TTL,
    jwtid: jti,
  } as SignOptions);
  return { token, jti, tipo: 'access', expiraEn };
}

export function emitirRefreshToken(rut: string): TokenEmitido {
  const jti = randomUUID();
  const expiraEn = expiraEnDesdeTtl(REFRESH_TTL);
  const token = jwt.sign({ rut, type: 'refresh' }, JWT_REFRESH_SECRET, {
    expiresIn: REFRESH_TTL,
    jwtid: jti,
  } as SignOptions);
  return { token, jti, tipo: 'refresh', expiraEn };
}

/** @deprecated Usar emitirAccessToken */
export function generateToken(payload: Record<string, unknown>): string {
  return emitirAccessToken(String(payload.rut)).token;
}

export function verifyToken(token: string): TokenPayload | null {
  try {
    const decoded = jwt.verify(token, JWT_SECRET) as jwt.JwtPayload & {
      rut?: string;
      type?: TokenTipo;
    };
    if (!decoded?.rut) return null;
    return {
      rut: decoded.rut,
      jti: decoded.jti || '',
      type: decoded.type || 'access',
    };
  } catch {
    return null;
  }
}

export function verifyRefreshToken(token: string): TokenPayload | null {
  try {
    const decoded = jwt.verify(token, JWT_REFRESH_SECRET);
    if (!decoded || typeof decoded !== 'object') return null;
    const d = decoded as jwt.JwtPayload & { rut?: string; type?: TokenTipo };
    if (!d.rut || d.type !== 'refresh') return null;
    return { rut: d.rut, jti: d.jti || '', type: 'refresh' };
  } catch {
    return null;
  }
}
