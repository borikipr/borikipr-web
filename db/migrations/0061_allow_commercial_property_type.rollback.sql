BEGIN;

SET LOCAL lock_timeout = '5s';

-- Keep the guard and replacement under the same lock, including against INSERT.
LOCK TABLE public.propiedades IN ACCESS EXCLUSIVE MODE;

DO $$
BEGIN
  IF EXISTS (SELECT 1 FROM public.propiedades WHERE tipo_propiedad = 'Comercial') THEN
    RAISE EXCEPTION '0061 rollback blocked: existing Comercial properties are incompatible with the former constraint';
  END IF;
END;
$$;

ALTER TABLE public.propiedades
  DROP CONSTRAINT propiedades_tipo_propiedad_check,
  ADD CONSTRAINT propiedades_tipo_propiedad_check
    CHECK ((tipo_propiedad = ANY (ARRAY['Casa'::text, 'Apartamento'::text, 'Condominio'::text, 'Terreno'::text])));

COMMIT;
