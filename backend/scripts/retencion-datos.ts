/**
 * Política de retención: elimina registros antiguos según RETENCION_*_ANIOS en .env
 * Uso: npx ts-node -r dotenv/config scripts/retencion-datos.ts
 */
import prisma from '../SRC/prisma';

const ANIOS_PARTES = Number(process.env.RETENCION_PARTES_ANIOS || 10);
const ANIOS_AUDITORIA = Number(process.env.RETENCION_AUDITORIA_ANIOS || 5);

async function main() {
  const cortePartes = new Date();
  cortePartes.setFullYear(cortePartes.getFullYear() - ANIOS_PARTES);

  const corteAuditoria = new Date();
  corteAuditoria.setFullYear(corteAuditoria.getFullYear() - ANIOS_AUDITORIA);

  const corteTokens = new Date(Date.now() - 30 * 86_400_000);

  const [partes, auditoria, tokens, accesos] = await Promise.all([
    prisma.parteEmergencia.deleteMany({
      where: {
        fechaEmergencia: { lt: cortePartes },
        estado: { codigo: 'ANULADO' },
      },
    }),
    prisma.auditoriaUsuario.deleteMany({
      where: { createdAt: { lt: corteAuditoria } },
    }),
    prisma.tokenSesion.deleteMany({
      where: { OR: [{ expiraEn: { lt: corteTokens } }, { revocadoEn: { not: null } }] },
    }),
    prisma.accesoDatoSensible.deleteMany({
      where: { createdAt: { lt: corteAuditoria } },
    }),
  ]);

  console.log('Retención aplicada:', {
    partesAnuladosEliminados: partes.count,
    auditoriaEliminada: auditoria.count,
    tokensLimpiados: tokens.count,
    accesosSensiblesLimpiados: accesos.count,
  });
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
