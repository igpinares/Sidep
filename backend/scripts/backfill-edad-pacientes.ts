/**
 * Copia edad desde metadata de partes a paciente_emergencia.edad.
 * Uso: npx ts-node -r dotenv/config scripts/backfill-edad-pacientes.ts
 */
import prisma from '../SRC/prisma';

function parseMetadata(raw: string | null): Record<string, unknown> | null {
  if (!raw?.trim()) return null;
  try {
    const parsed = JSON.parse(raw) as unknown;
    return parsed && typeof parsed === 'object' ? (parsed as Record<string, unknown>) : null;
  } catch {
    return null;
  }
}

async function main() {
  const pacientes = await prisma.pacienteEmergencia.findMany({
    where: { edad: null },
    include: { parte: { select: { metadata: true } } },
  });

  let actualizados = 0;
  for (const paciente of pacientes) {
    const metadata = parseMetadata(paciente.parte.metadata);
    const lista = Array.isArray(metadata?.pacientes)
      ? (metadata!.pacientes as Record<string, unknown>[])
      : [];
    const metaPac = lista.find((p) => {
      const nombre = String(p['nombre'] ?? '').trim().toLowerCase();
      return nombre && nombre === paciente.nombre.trim().toLowerCase();
    });
    const edadRaw = metaPac?.['edad'];
    const edad =
      edadRaw != null && edadRaw !== '' && Number.isFinite(Number(edadRaw)) ? Number(edadRaw) : null;
    if (edad == null || edad < 0 || edad > 150) continue;

    await prisma.pacienteEmergencia.update({
      where: { id: paciente.id },
      data: { edad },
    });
    actualizados += 1;
  }

  console.log(`Backfill edad: ${actualizados} paciente(s) actualizado(s) de ${pacientes.length} sin columna.`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
