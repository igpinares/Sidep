import type { Response } from 'express';

/** Respuesta JSON de error uniforme en toda la API SIDEP. */
export function enviarErrorJson(res: Response, statusCode: number, message: string, errors?: string[]) {
  return res.status(statusCode).json({
    success: false,
    message,
    ...(errors?.length ? { errors } : {}),
  });
}
