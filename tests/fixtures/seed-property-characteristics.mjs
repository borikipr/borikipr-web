import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { PGlite } from "@electric-sql/pglite";

// A new local PGlite database for each run. No env file or remote connection.
const directory = await mkdtemp(join(tmpdir(), "boriki-property-fixture-"));
const db = new PGlite(directory);
try {
  await db.exec(`
    CREATE TABLE admin_users (
      id uuid PRIMARY KEY, username text NOT NULL, display_name text, email text, professional_title text,
      professional_roles text[], professional_license_number text, profile_image_url text,
      professional_email text, professional_phone_e164 text, professional_phone_whatsapp_enabled boolean DEFAULT false,
      professional_bio text, public_profile_enabled boolean DEFAULT false, public_profile_approval_state text DEFAULT 'draft',
      password_hash text, activo boolean DEFAULT true, account_state text DEFAULT 'active', system_role text DEFAULT 'admin',
      session_version int DEFAULT 1, password_changed_at timestamptz
    );
    CREATE TABLE admin_module_access (admin_user_id uuid, module_key text, access_level text);
    INSERT INTO admin_users (id,username,display_name,professional_roles,professional_license_number)
      VALUES ('10000000-0000-4000-8000-000000000001','property-fixture','Admin de prueba',ARRAY['real_estate_broker'],'FIXTURE');
    CREATE TABLE propiedades (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), slug text NOT NULL UNIQUE, titulo text NOT NULL,
      descripcion text NOT NULL, municipio text NOT NULL, sector_comunidad text, precio numeric NOT NULL,
      tipo_negocio text NOT NULL CHECK (tipo_negocio IN ('venta','renta')), tipo_propiedad text NOT NULL,
      habitaciones integer NOT NULL DEFAULT 0, banos integer NOT NULL DEFAULT 0,
      estacionamientos integer NOT NULL DEFAULT 0, metros_cuadrados integer NOT NULL DEFAULT 0,
      estado text NOT NULL CHECK (estado IN ('disponible','coming_soon','bajo_contrato','vendida','rentada')),
      destacado boolean NOT NULL DEFAULT false, origen_listado text NOT NULL DEFAULT 'propio',
      corredor_colaborador_nombre text, corredor_colaborador_empresa text, corredor_colaborador_contacto text,
      enlace_original text, permiso_publicar_web boolean NOT NULL DEFAULT false, permiso_usar_fotos boolean NOT NULL DEFAULT false,
      notas_internas text, configuracion_formulario jsonb DEFAULT '{}', tiene_placas_solares boolean DEFAULT false,
      cantidad_placas integer, placas_en_lease boolean, requiere_precalificacion boolean, acepta_cdbg boolean,
      fecha_showing timestamp, pregunta_personalizada text, formulario_showing_activo boolean DEFAULT false,
      open_house_solar_question_enabled boolean DEFAULT false, private_showing_token text NOT NULL DEFAULT repeat('x',43),
      created_at timestamp DEFAULT now(), updated_at timestamp DEFAULT now(),
      CONSTRAINT propiedades_tipo_propiedad_check CHECK (tipo_propiedad IN ('Casa','Apartamento','Condominio','Terreno'))
    );
    CREATE TABLE propiedad_imagenes (propiedad_id uuid REFERENCES propiedades(id), url text, orden int);
    CREATE TABLE testimonios (id uuid PRIMARY KEY);
    INSERT INTO propiedades (id,slug,titulo,descripcion,municipio,precio,tipo_negocio,tipo_propiedad,
      habitaciones,banos,estacionamientos,metros_cuadrados,estado,origen_listado,corredor_colaborador_nombre)
    VALUES
      ('20000000-0000-4000-8000-000000000001','casa-fixture-desktop','Casa histórica de prueba',
       'Descripción de prueba','Ponce',100000,'venta','Casa',2,1,2,149,'vendida','co_broke','Corredor de prueba'),
      ('20000000-0000-4000-8000-000000000002','casa-fixture-mobile','Casa histórica de prueba',
       'Descripción de prueba','Ponce',100000,'venta','Casa',2,1,2,149,'vendida','co_broke','Corredor de prueba'),
      ('20000000-0000-4000-8000-000000000003','terreno-fixture','Terreno histórico de prueba',
       'Aproximadamente 21 cuerdas','Guayanilla',100000,'venta','Terreno',0,0,0,0,'disponible','co_broke','Corredor de prueba');
  `);
  for (const file of [
    "0019_create_translation_persistence", "0020_add_translation_regeneration_authorization",
    "0050_add_property_listing_responsibility", "0061_allow_commercial_property_type", "0062_add_property_characteristics",
  ]) {
    await db.exec(await readFile(new URL(`../../db/migrations/${file}.sql`, import.meta.url), "utf8"));
  }
} finally {
  await db.close();
}
console.log(directory);
