import { describe, it, expect } from 'vitest';
import { emitirAccessToken, verifyToken, verifyRefreshToken, emitirRefreshToken } from '../SRC/utils/security/jwt';

describe('JWT SIDEP', () => {
  it('emite y verifica access token con jti', () => {
    const { token, jti } = emitirAccessToken('12345678-9');
    expect(jti).toBeTruthy();
    const payload = verifyToken(token);
    expect(payload?.rut).toBe('12345678-9');
    expect(payload?.type).toBe('access');
  });

  it('emite y verifica refresh token', () => {
    const { token } = emitirRefreshToken('12345678-9');
    const payload = verifyRefreshToken(token);
    expect(payload?.rut).toBe('12345678-9');
    expect(payload?.type).toBe('refresh');
  });

  it('rechaza token inválido', () => {
    expect(verifyToken('token.invalido')).toBeNull();
  });
});
