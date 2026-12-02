BEGIN;

SET LOCAL lock_timeout = '5s';

-- Block concurrent writes before checking whether any new data would be lost.
LOCK TABLE public.propiedades IN ACCESS EXCLUSIVE MODE;

DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM public.propiedades
    WHERE caracteristicas_revisadas
      OR habitaciones_confirmadas IS NOT NULL
      OR banos_confirmados IS NOT NULL
      OR estacionamientos_confirmados IS NOT NULL
      OR area_construccion_valor IS NOT NULL
      OR area_construccion_unidad IS NOT NULL
      OR area_construccion_aproximada
      OR area_terreno_valor IS NOT NULL
      OR area_terreno_unidad IS NOT NULL
      OR area_terreno_aproximada
  ) THEN
    RAISE EXCEPTION '0062 rollback blocked: properties contain reviewed or confirmed characteristics';
  END IF;
END;
$$;

ALTER TABLE public.propiedades
  DROP CONSTRAINT propiedades_recuentos_confirmados_check,
  DROP CONSTRAINT propiedades_area_construccion_check,
  DROP CONSTRAINT propiedades_area_terreno_check,
  DROP COLUMN caracteristicas_revisadas,
  DROP COLUMN habitaciones_confirmadas,
  DROP COLUMN banos_confirmados,
  DROP COLUMN estacionamientos_confirmados,
  DROP COLUMN area_construccion_valor,
  DROP COLUMN area_construccion_unidad,
  DROP COLUMN area_construccion_aproximada,
  DROP COLUMN area_terreno_valor,
  DROP COLUMN area_terreno_unidad,
  DROP COLUMN area_terreno_aproximada;

COMMIT;
