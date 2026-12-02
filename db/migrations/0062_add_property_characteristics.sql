BEGIN;

SET LOCAL lock_timeout = '5s';

-- Current application code still reads and writes the historical columns.
-- This migration does not classify historical measurements or copy old counts.
-- PostgreSQL rounds inputs to four fractional places for numeric(14,4).
-- Strict input-scale validation belongs to the future administrative writer.
ALTER TABLE public.propiedades
  ADD COLUMN caracteristicas_revisadas boolean NOT NULL DEFAULT false,
  ADD COLUMN habitaciones_confirmadas integer,
  ADD COLUMN banos_confirmados integer,
  ADD COLUMN estacionamientos_confirmados integer,
  ADD COLUMN area_construccion_valor numeric(14,4),
  ADD COLUMN area_construccion_unidad text,
  ADD COLUMN area_construccion_aproximada boolean NOT NULL DEFAULT false,
  ADD COLUMN area_terreno_valor numeric(14,4),
  ADD COLUMN area_terreno_unidad text,
  ADD COLUMN area_terreno_aproximada boolean NOT NULL DEFAULT false,
  ADD CONSTRAINT propiedades_recuentos_confirmados_check CHECK (
    (habitaciones_confirmadas IS NULL OR habitaciones_confirmadas >= 0)
    AND (banos_confirmados IS NULL OR banos_confirmados >= 0)
    AND (estacionamientos_confirmados IS NULL OR estacionamientos_confirmados >= 0)
  ) NOT VALID,
  ADD CONSTRAINT propiedades_area_construccion_check CHECK (
    (area_construccion_valor IS NULL AND area_construccion_unidad IS NULL
      AND NOT area_construccion_aproximada)
    OR
    (area_construccion_valor IS NOT NULL AND area_construccion_unidad IS NOT NULL
      AND area_construccion_valor > 0 AND area_construccion_valor < 10000000000
      AND area_construccion_unidad IN ('m2', 'ft2'))
  ) NOT VALID,
  ADD CONSTRAINT propiedades_area_terreno_check CHECK (
    (area_terreno_valor IS NULL AND area_terreno_unidad IS NULL
      AND NOT area_terreno_aproximada)
    OR
    (area_terreno_valor IS NOT NULL AND area_terreno_unidad IS NOT NULL
      AND area_terreno_valor > 0 AND area_terreno_valor < 10000000000
      AND area_terreno_unidad IN ('m2', 'ft2', 'cuerda'))
  ) NOT VALID;

COMMIT;

BEGIN;

SET LOCAL lock_timeout = '5s';

ALTER TABLE public.propiedades
  VALIDATE CONSTRAINT propiedades_recuentos_confirmados_check,
  VALIDATE CONSTRAINT propiedades_area_construccion_check,
  VALIDATE CONSTRAINT propiedades_area_terreno_check;

COMMIT;
