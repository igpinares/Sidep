-- Índices para consultas frecuentes del dashboard y listados de partes
CREATE INDEX IF NOT EXISTS "parte_emergencia_fecha_emergencia_idx" ON "parte_emergencia"("fecha_emergencia");
CREATE INDEX IF NOT EXISTS "parte_emergencia_estado_id_fecha_emergencia_idx" ON "parte_emergencia"("estado_id", "fecha_emergencia");
CREATE INDEX IF NOT EXISTS "unidad_en_emergencia_carro_id_idx" ON "unidad_en_emergencia"("carro_id");
CREATE INDEX IF NOT EXISTS "unidad_en_emergencia_parte_id_idx" ON "unidad_en_emergencia"("parte_id");
CREATE INDEX IF NOT EXISTS "checklist_ejecucion_entidad_id_entidad_tipo_fecha_revision_idx" ON "checklist_ejecucion"("entidad_id", "entidad_tipo", "fecha_revision");
