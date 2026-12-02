BEGIN;

SET LOCAL lock_timeout = '5s';

ALTER TABLE public.propiedades
  DROP CONSTRAINT propiedades_tipo_propiedad_check,
  ADD CONSTRAINT propiedades_tipo_propiedad_check
    CHECK (tipo_propiedad IN ('Casa', 'Apartamento', 'Condominio', 'Terreno', 'Comercial'))
    NOT VALID;

COMMIT;

BEGIN;

SET LOCAL lock_timeout = '5s';

ALTER TABLE public.propiedades
  VALIDATE CONSTRAINT propiedades_tipo_propiedad_check;

COMMIT;
