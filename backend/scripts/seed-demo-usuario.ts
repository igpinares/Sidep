/**
 * Usuario demo para capacitación, tests y E2E.
 * Credenciales: RUT 12.345.678-5 / contraseña SidepDemo2026!
 */
import prisma from '../SRC/prisma';
import { hashPassword } from '../SRC/utils/security/hash';

export const DEMO_RUT = '12.345.678-5';
export const DEMO_PASSWORD = 'SidepDemo2026!';
export const DEMO_EMAIL = 'demo@sidep.local';

export async function sembrarUsuarioDemo(): Promise<void> {
  const rol = await prisma.rolUsuario.findFirst({ where: { codigo: 'ADMIN' } });
  const estado = await prisma.catalogoEstadoVoluntario.findFirst({ where: { codigo: 'VIGENTE' } });
  if (!rol || !estado) {
    throw new Error('Ejecuta primero el seed de catálogos (rol ADMIN / estado VIGENTE).');
  }

  const passwordHash = await hashPassword(DEMO_PASSWORD);
  const existente = await prisma.usuario.findUnique({ where: { rut: DEMO_RUT } });

  if (existente) {
    await prisma.usuario.update({
      where: { rut: DEMO_RUT },
      data: {
        nombres: 'Usuario',
        apellidoPaterno: 'Demo',
        apellidoMaterno: 'SIDEP',
        email: DEMO_EMAIL,
        passwordHash,
        rolId: rol.id,
        estadoVoluntarioId: estado.id,
        activo: 1,
        compania: '1ª Compañía Santa Juana',
      },
    });
    console.log(`  usuario demo actualizado: ${DEMO_RUT}`);
    return;
  }

  await prisma.usuario.create({
    data: {
      rut: DEMO_RUT,
      nombres: 'Usuario',
      apellidoPaterno: 'Demo',
      apellidoMaterno: 'SIDEP',
      email: DEMO_EMAIL,
      passwordHash,
      rolId: rol.id,
      estadoVoluntarioId: estado.id,
      activo: 1,
      compania: '1ª Compañía Santa Juana',
    },
  });
  console.log(`  usuario demo creado: ${DEMO_RUT} / ${DEMO_PASSWORD}`);
}

if (require.main === module) {
  sembrarUsuarioDemo()
    .catch((e) => {
      console.error(e);
      process.exit(1);
    })
    .finally(() => prisma.$disconnect());
}
