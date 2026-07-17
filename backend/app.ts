import express from 'express';
import cors from 'cors';
import helmet from 'helmet';
import rateLimit from 'express-rate-limit';
import authRoutes from './SRC/modules/autenticacion/autenticacion.routes';
import logisticaRoutes from './SRC/modules/logistica/logistica.routes';
import operacionesRoutes from './SRC/modules/operaciones/operaciones.routes';
import rrhhRoutes from './SRC/modules/rrhh/routes/rrhh.routes';
import usuariosRoutes from './SRC/modules/rrhh/routes/usuarios.routes';
import licenciasRoutes from './SRC/modules/rrhh/routes/licencias.routes';
import auditoriaRoutes from './SRC/modules/auditoria/routes/auditoria.routes';
import reportesRoutes from './SRC/modules/analitica/routes/reportes.routes';
import dashboardRoutes from './SRC/modules/analitica/routes/dashboard.routes';
import { protect } from './SRC/middlewares/auth.middleware';
import { requireRoles } from './SRC/middlewares/role.middleware';
import prisma from './SRC/prisma';
import { auditoriaMiddleware } from './SRC/modules/auditoria/middlewares/auditoria.middleware';
import { auditarAccesoDatosSensibles } from './SRC/middlewares/datos-sensibles.middleware';

const app = express();
app.disable('x-powered-by');

const esProd = process.env.NODE_ENV === 'production';

app.use(
  helmet({
    contentSecurityPolicy: esProd
      ? {
          directives: {
            defaultSrc: ["'self'"],
            scriptSrc: ["'self'"],
            styleSrc: ["'self'", "'unsafe-inline'"],
            imgSrc: ["'self'", 'data:', 'https:'],
            connectSrc: ["'self'"],
            fontSrc: ["'self'"],
            objectSrc: ["'none'"],
            frameAncestors: ["'none'"],
            upgradeInsecureRequests: [],
          },
        }
      : false,
    hsts: esProd ? { maxAge: 31_536_000, includeSubDomains: true, preload: true } : false,
    frameguard: { action: 'deny' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
  }),
);
app.use(cors({
  origin: process.env.FRONTEND_URL || 'http://localhost:4200',
  credentials: true,
}));

const apiLimiter = rateLimit({
  windowMs: 60 * 1000,
  max: 300,
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: 'Demasiadas solicitudes. Intente de nuevo en un momento.' },
});
app.use('/api', apiLimiter);

app.use(express.json({ limit: '20mb' })); // Permite recibir información en JSON
app.use(express.urlencoded({ limit: '20mb', extended: true }));

// --- RUTAS DE LA API (MODULARES) ---

// 1. Ruta de estado (Healthcheck)
app.get('/api/health', async (req, res) => {
  const inicio = Date.now();
  let dbOk = false;
  try {
    await prisma.$queryRaw`SELECT 1`;
    dbOk = true;
  } catch {
    dbOk = false;
  }
  const status = dbOk ? 200 : 503;
  res.status(status).json({
    status: dbOk ? 'ok' : 'degraded',
    servicio: 'SIDEP API',
    baseDatos: dbOk ? 'conectada' : 'sin conexion',
    latenciaMs: Date.now() - inicio,
    entorno: process.env.NODE_ENV || 'development',
    timestamp: new Date().toISOString(),
  });
});

// 2. Ruta de Branding Público (Configuración básica)
app.get('/api/branding-public', async (req, res) => {
  try {
    const config = await prisma.configuracionSistema.findUnique({ where: { id: 1 } });
    res.status(200).json({ nombreCompania: config?.nombreCompania || '1ª Compañía Santa Juana' });
  } catch (error) {
    res.status(200).json({ nombreCompania: '1ª Compañía Santa Juana' });
  }
});

// 3. Ruta de Navegación del Usuario (Basada en roles)
app.get('/api/auth/mi-navegacion', protect, async (req, res) => {
  try {
    const user = (req as any).user;

    // Buscar el rol real del usuario en la base de datos
    const dbUser = await prisma.usuario.findUnique({
      where: { rut: user.rut },
      include: { rol: true }
    });

    const rol = (dbUser?.rol?.codigo || '').trim().toUpperCase();

    // Intentar leer la configuración dinámica primero
    try {
      const config = await prisma.configuracionSistema.findUnique({ where: { id: 1 } });
      if (config && config.navegacionPorRol) {
        const navMap = JSON.parse(config.navegacionPorRol);
        if (navMap[rol]) {
          return res.status(200).json({ paths: navMap[rol] });
        }
      }
    } catch (err) {
      console.error('No se pudo parsear navegacionPorRol dinámica, usando fallback');
    }

    const OPCIONES_MENU_SIDEP = [
      '/',
      '/partes',
      '/catalogo-emergencias',
      '/carros',
      '/checklist',
      '/checklist-era',
      '/bolso-trauma',
      '/licencias-medicas',
      '/analitica-operacional',
      '/usuarios',
      '/configuraciones',
      '/perfil'
    ];

    const sinCatalogoNiAdmin = OPCIONES_MENU_SIDEP.filter(
      (path) =>
        path !== '/usuarios' &&
        path !== '/configuraciones' &&
        path !== '/catalogo-emergencias'
    );

    const operativesAdminCapitan = OPCIONES_MENU_SIDEP.filter(
      (path) => path !== '/usuarios' && path !== '/configuraciones'
    );

    let paths: string[] = [];

    if (rol === 'ADMIN') {
      paths = OPCIONES_MENU_SIDEP;
    } else if (rol === 'CAPITAN') {
      paths = [...operativesAdminCapitan, '/usuarios'];
    } else if (rol === 'TENIENTE') {
      paths = [...sinCatalogoNiAdmin, '/usuarios'];
    } else {
      paths = sinCatalogoNiAdmin;
    }

    res.set('Cache-Control', 'private, max-age=120');
    res.status(200).json({ paths });
  } catch (error) {
    console.error('🔥 ERROR EN MI-NAVEGACION:', error);
    res.status(500).json({ success: false, message: 'Error al obtener la navegación del usuario' });
  }
});

// Enchufamos los módulos con el middleware de auditoría agregado en tus rutas
app.use('/api/auth', auditoriaMiddleware, authRoutes);
app.use('/api/logistica', protect, auditarAccesoDatosSensibles, auditoriaMiddleware, logisticaRoutes);
app.use('/api/operaciones', protect, auditarAccesoDatosSensibles, auditoriaMiddleware, operacionesRoutes);
app.use('/api/rrhh', protect, auditarAccesoDatosSensibles, auditoriaMiddleware, rrhhRoutes);
app.use('/api/usuarios', protect, auditarAccesoDatosSensibles, auditoriaMiddleware, usuariosRoutes);
app.use('/api/licencias', protect, auditarAccesoDatosSensibles, auditoriaMiddleware, licenciasRoutes);
app.use('/api/auditoria', auditoriaRoutes);
app.use('/api/reportes', protect, reportesRoutes);
app.use('/api/dashboard', protect, dashboardRoutes);

app.get('/api/roles', protect, async (req, res) => {
  try {
    const activos = req.query.activos === '1';
    const where: any = {};
    if (activos) {
      where.activo = 1;
    }
    const roles = await prisma.rolUsuario.findMany({
      where,
      orderBy: { id: 'asc' }
    });
    return res.status(200).json(
      roles.map((r) => ({
        id: r.id,
        nombre: r.nombre,
        codigo: r.codigo,
        activo: r.activo === 1,
      })),
    );
  } catch (error) {
    console.error('🔥 ERROR AL LISTAR ROLES:', error);
    return enviarErrorJson(res, 500, 'Error al obtener roles');
  }
});

function normalizarCodigoRol(nombre: string): string {
  return nombre
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toUpperCase()
    .replace(/[^A-Z0-9]+/g, '_')
    .replace(/^_|_$/g, '');
}

app.post('/api/roles', protect, requireRoles('ADMIN'), async (req, res) => {
  try {
    const nombre = String(req.body?.nombre ?? '').trim();
    if (!nombre) {
      return enviarErrorJson(res, 400, 'El nombre del rol es requerido.');
    }

    let codigo = normalizarCodigoRol(nombre);
    if (!codigo) {
      codigo = `ROL_${Date.now()}`;
    }

    const duplicado = await prisma.rolUsuario.findFirst({
      where: { OR: [{ codigo }, { nombre }] },
    });
    if (duplicado) {
      return enviarErrorJson(res, 409, 'Ya existe un rol con ese nombre o código.');
    }

    const activo = req.body?.activo === false ? 0 : 1;
    const created = await prisma.rolUsuario.create({
      data: { codigo, nombre, activo },
    });

    return res.status(201).json({
      id: created.id,
      nombre: created.nombre,
      codigo: created.codigo,
      activo: created.activo === 1,
    });
  } catch (error) {
    console.error('🔥 ERROR AL CREAR ROL:', error);
    return enviarErrorJson(res, 500, 'Error al crear rol');
  }
});

app.patch('/api/roles/:id', protect, requireRoles('ADMIN'), async (req, res) => {
  try {
    const id = Number(req.params.id);
    if (!Number.isFinite(id)) {
      return enviarErrorJson(res, 400, 'ID de rol inválido.');
    }
    const { activo, nombre } = req.body ?? {};
    const data: { activo?: number; nombre?: string } = {};
    if (activo !== undefined) {
      data.activo = activo ? 1 : 0;
    }
    if (nombre !== undefined) {
      data.nombre = String(nombre).trim();
    }
    if (Object.keys(data).length === 0) {
      return enviarErrorJson(res, 400, 'Nada que actualizar.');
    }
    const updated = await prisma.rolUsuario.update({ where: { id }, data });
    return res.status(200).json({
      id: updated.id,
      nombre: updated.nombre,
      codigo: updated.codigo,
      activo: updated.activo === 1,
    });
  } catch (error) {
    console.error('🔥 ERROR AL ACTUALIZAR ROL:', error);
    return enviarErrorJson(res, 500, 'Error al actualizar rol');
  }
});

import { errorHandler } from './SRC/middlewares/error-handler';
import { enviarErrorJson } from './SRC/utils/api-response.util';

// Exportamos 'app' pero NO lo encendemos aquí
app.use(errorHandler);

export default app;