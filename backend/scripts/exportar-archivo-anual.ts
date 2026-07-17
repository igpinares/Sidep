/**
 * Exportación anual para archivo histórico (JSON en stdout o archivo).
 * Uso: npx ts-node -r dotenv/config scripts/exportar-archivo-anual.ts 2025 > archivo-2025.json
 */
import fs from 'node:fs';
import prisma from '../SRC/prisma';

const anio = Number(process.argv[2]) || new Date().getFullYear() - 1;
const inicio = new Date(Date.UTC(anio, 0, 1));
const fin = new Date(Date.UTC(anio, 11, 31, 23, 59, 59, 999));

async function main() {
  const [partes, licencias, auditoria] = await Promise.all([
    prisma.parteEmergencia.findMany({
      where: { fechaEmergencia: { gte: inicio, lte: fin } },
      include: {
        estado: true,
        clave: true,
        pacientes: { include: { triage: true } },
        unidades: { include: { carro: true } },
      },
      orderBy: { fechaEmergencia: 'asc' },
    }),
    prisma.licenciaMedica.findMany({
      where: { fechaInicio: { gte: inicio, lte: fin } },
      include: { estado: true, usuario: { select: { rut: true, nombres: true, apellidoPaterno: true } } },
    }),
    prisma.auditoriaUsuario.findMany({
      where: { createdAt: { gte: inicio, lte: fin } },
      orderBy: { createdAt: 'asc' },
      take: 50_000,
    }),
  ]);

  const payload = {
    generadoEn: new Date().toISOString(),
    anio,
    resumen: {
      partes: partes.length,
      licencias: licencias.length,
      eventosAuditoria: auditoria.length,
    },
    partes,
    licencias,
    auditoria,
  };

  const out = process.env.ARCHIVO_SALIDA;
  const json = JSON.stringify(payload, null, 2);
  if (out) {
    fs.writeFileSync(out, json, 'utf8');
    console.log(`Archivo escrito: ${out}`);
  } else {
    process.stdout.write(json);
  }
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
