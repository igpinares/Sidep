-- Edad de paciente en columna dedicada
ALTER TABLE "paciente_emergencia" ADD COLUMN IF NOT EXISTS "edad" SMALLINT;

-- Tokens de sesión (access/refresh) y revocación
CREATE TABLE IF NOT EXISTS "token_sesion" (
  "id" VARCHAR(36) NOT NULL,
  "usuario_rut" VARCHAR(20) NOT NULL,
  "jti" VARCHAR(64) NOT NULL,
  "tipo" VARCHAR(20) NOT NULL,
  "expira_en" TIMESTAMPTZ(6) NOT NULL,
  "revocado_en" TIMESTAMPTZ(6),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "token_sesion_pkey" PRIMARY KEY ("id")
);
CREATE UNIQUE INDEX IF NOT EXISTS "token_sesion_jti_key" ON "token_sesion"("jti");
CREATE INDEX IF NOT EXISTS "token_sesion_usuario_rut_tipo_idx" ON "token_sesion"("usuario_rut", "tipo");
CREATE INDEX IF NOT EXISTS "token_sesion_expira_en_idx" ON "token_sesion"("expira_en");
ALTER TABLE "token_sesion" DROP CONSTRAINT IF EXISTS "token_sesion_usuario_rut_fkey";
ALTER TABLE "token_sesion" ADD CONSTRAINT "token_sesion_usuario_rut_fkey"
  FOREIGN KEY ("usuario_rut") REFERENCES "usuario"("rut") ON DELETE CASCADE ON UPDATE CASCADE;

-- Registro de acceso a datos sensibles
CREATE TABLE IF NOT EXISTS "acceso_dato_sensible" (
  "id" VARCHAR(36) NOT NULL,
  "usuario_rut" VARCHAR(20) NOT NULL,
  "tipo_dato" VARCHAR(50) NOT NULL,
  "entidad_id" VARCHAR(36),
  "ruta" VARCHAR(255),
  "ip_origen" VARCHAR(45),
  "created_at" TIMESTAMPTZ(6) NOT NULL DEFAULT CURRENT_TIMESTAMP,
  CONSTRAINT "acceso_dato_sensible_pkey" PRIMARY KEY ("id")
);
CREATE INDEX IF NOT EXISTS "acceso_dato_sensible_usuario_rut_created_at_idx"
  ON "acceso_dato_sensible"("usuario_rut", "created_at");
CREATE INDEX IF NOT EXISTS "acceso_dato_sensible_tipo_dato_created_at_idx"
  ON "acceso_dato_sensible"("tipo_dato", "created_at");
ALTER TABLE "acceso_dato_sensible" DROP CONSTRAINT IF EXISTS "acceso_dato_sensible_usuario_rut_fkey";
ALTER TABLE "acceso_dato_sensible" ADD CONSTRAINT "acceso_dato_sensible_usuario_rut_fkey"
  FOREIGN KEY ("usuario_rut") REFERENCES "usuario"("rut") ON DELETE RESTRICT ON UPDATE CASCADE;
