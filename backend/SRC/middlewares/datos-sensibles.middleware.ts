import { randomUUID } from 'crypto';
import { NextFunction, Request, Response } from 'express';
import prisma from '../prisma';

const RUTAS_SENSIBLES: Array<{ patron: RegExp; tipo: string }> = [
  { patron: /^\/api\/licencias\b/i, tipo: 'LICENCIA_MEDICA' },
  { patron: /^\/api\/operaciones\/partes\/[^/]+$/i, tipo: 'PARTE_PACIENTES' },
  { patron: /^\/api\/rrhh\/mi-perfil\b/i, tipo: 'PERFIL_USUARIO' },
];

function ipCliente(req: Request): string | null {
  const xf = req.headers['x-forwarded-for'];
  if (typeof xf === 'string' && xf.trim()) return xf.split(',')[0]?.trim() ?? null;
  return req.socket.remoteAddress ?? null;
}

/** Registra lecturas de datos sensibles (licencias, partes con pacientes, perfil). */
export const auditarAccesoDatosSensibles = (req: Request, res: Response, next: NextFunction) => {
  if (req.method !== 'GET') {
    next();
    return;
  }

  const ruta = req.originalUrl.split('?')[0] ?? req.path;
  const match = RUTAS_SENSIBLES.find((r) => r.patron.test(ruta));
  if (!match) {
    next();
    return;
  }

  res.on('finish', () => {
    if (res.statusCode < 200 || res.statusCode >= 300) return;
    const usuarioRut = (req as any).dbUser?.rut as string | undefined;
    if (!usuarioRut) return;
    const entidadId = typeof req.params?.id === 'string' ? req.params.id : null;
    void prisma.accesoDatoSensible
      .create({
        data: {
          id: randomUUID(),
          usuarioRut,
          tipoDato: match.tipo,
          entidadId,
          ruta,
          ipOrigen: ipCliente(req),
        },
      })
      .catch(() => {
        /* no bloquear */
      });
  });

  next();
};
