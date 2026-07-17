import { Request, Response } from 'express';
import * as rrhhService from '../services/rrhh.service';
import { enviarErrorJson } from '../../../utils/api-response.util';
import { mensajeErrorCliente, statusErrorCliente } from '../../../utils/prisma-error.util';

export const getMiPerfil = async (req: Request, res: Response) => {
  try {
    const userRut = (req as any).user.rut;
    if (!userRut) {
      return res.status(401).json({ success: false, message: 'No autorizado' });
    }

    const perfil = await rrhhService.obtenerMiPerfil(userRut);
    return res.status(200).json(perfil);
  } catch (error: unknown) {
    console.error('🔥 ERROR EN GET MI PERFIL:', error);
    return enviarErrorJson(
      res,
      statusErrorCliente(error, 500),
      mensajeErrorCliente(error, 'Error al obtener el perfil'),
    );
  }
};

export const patchMiPerfil = async (req: Request, res: Response) => {
  try {
    const userRut = (req as any).user.rut;
    if (!userRut) {
      return res.status(401).json({ success: false, message: 'No autorizado' });
    }

    const perfilActualizado = await rrhhService.actualizarMiPerfil(userRut, req.body);
    return res.status(200).json(perfilActualizado);
  } catch (error: unknown) {
    console.error('🔥 ERROR EN PATCH MI PERFIL:', error);
    return enviarErrorJson(
      res,
      statusErrorCliente(error, 400),
      mensajeErrorCliente(error, 'Error al actualizar el perfil'),
    );
  }
};

export const getMiResumenOperativo = async (req: Request, res: Response) => {
  try {
    const userRut = (req as any).user.rut;
    if (!userRut) {
      return res.status(401).json({ success: false, message: 'No autorizado' });
    }

    const resumen = await rrhhService.obtenerMiResumenOperativo(userRut);
    return res.status(200).json(resumen);
  } catch (error: unknown) {
    console.error('🔥 ERROR EN GET MI RESUMEN OPERATIVO:', error);
    return enviarErrorJson(
      res,
      statusErrorCliente(error, 500),
      mensajeErrorCliente(error, 'Error al obtener el resumen operativo'),
    );
  }
};

export const subirFotoPerfil = async (req: Request, res: Response) => {
  try {
    const userRut = (req as any).user.rut;
    if (!userRut) {
      return res.status(401).json({ success: false, message: 'No autorizado' });
    }

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No se subió ningún archivo de imagen' });
    }

    const fileData = req.file as any;
    const nuevaUrl = fileData.path;
    const nuevoPublicId = fileData.filename;

    const dataDto = await rrhhService.actualizarFotoPerfil(userRut, nuevaUrl, nuevoPublicId);

    return res.status(200).json({
      success: true,
      message: 'Foto de perfil subida y actualizada con éxito',
      data: dataDto,
    });
  } catch (error: unknown) {
    console.error('🔥 ERROR EN SUBIR FOTO PERFIL:', error);
    return enviarErrorJson(
      res,
      statusErrorCliente(error, 500),
      mensajeErrorCliente(error, 'Error al subir la foto de perfil'),
    );
  }
};

export const subirArchivoLicencia = async (req: Request, res: Response) => {
  try {
    const userRut = (req as any).user.rut;
    const { licenciaId } = req.body;

    if (!userRut) {
      return res.status(401).json({ success: false, message: 'No autorizado' });
    }

    if (!licenciaId) {
      return res.status(400).json({ success: false, message: 'Se requiere el ID de la licencia' });
    }

    if (!req.file) {
      return res.status(400).json({ success: false, message: 'No se subió ningún archivo PDF' });
    }

    const fileData = req.file as any;
    const nuevaUrl = fileData.path;
    const nuevoPublicId = fileData.filename;

    const licenciaActualizada = await rrhhService.actualizarArchivoLicencia(licenciaId, nuevaUrl, nuevoPublicId);

    return res.status(200).json({
      success: true,
      message: 'Documento PDF de licencia subido correctamente',
      data: licenciaActualizada,
    });
  } catch (error: unknown) {
    console.error('🔥 ERROR EN SUBIR ARCHIVO LICENCIA:', error);
    return enviarErrorJson(
      res,
      statusErrorCliente(error, 500),
      mensajeErrorCliente(error, 'Error al subir archivo de licencia'),
    );
  }
};

export const cambiarMiPassword = async (req: Request, res: Response) => {
  try {
    const userRut = (req as any).user.rut;
    if (!userRut) {
      return res.status(401).json({ success: false, message: 'No autorizado' });
    }

    const { passwordActual, passwordNueva } = req.body;
    if (!passwordActual || !passwordNueva) {
      return enviarErrorJson(res, 400, 'Se requieren la contraseña actual y la nueva.');
    }
    if (passwordNueva.length < 8) {
      return enviarErrorJson(res, 400, 'La nueva contraseña debe tener al menos 8 caracteres.');
    }

    await rrhhService.cambiarPassword(userRut, passwordActual, passwordNueva);

    return res.status(200).json({ success: true, message: 'Contraseña actualizada correctamente.' });
  } catch (error: unknown) {
    console.error('🔥 ERROR EN CAMBIAR MI PASSWORD:', error);
    return enviarErrorJson(
      res,
      statusErrorCliente(error, 500),
      mensajeErrorCliente(error, 'Error al cambiar contraseña'),
    );
  }
};
