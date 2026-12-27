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
    -- Empty relational fixtures for the inventory's two count queries.
    CREATE TABLE lead_events (id uuid, propiedad_slug text);
    CREATE TABLE leads (
      id uuid PRIMARY KEY, name text, email_original text, phone_original text,
      email_normalized text, phone_normalized text, status text, next_follow_up_at timestamptz,
      last_activity_at timestamptz, created_at timestamptz, merged_into_lead_id uuid
    );
    CREATE TABLE lead_groups (
      id uuid PRIMARY KEY, title text, primary_property_id uuid, status text,
      next_follow_up_at timestamptz, created_at timestamptz, updated_at timestamptz, archived_at timestamptz
    );
    CREATE TABLE lead_group_members (
      group_id uuid, lead_id uuid, role text, is_primary_contact boolean, removed_at timestamptz
    );
    CREATE TABLE lead_group_events (group_id uuid, created_at timestamptz);
    CREATE TABLE lead_group_notes (group_id uuid, created_at timestamptz);
    CREATE TABLE property_priority_registrations (
      lead_id uuid, created_at timestamptz, property_id uuid, property_title text, property_slug text
    );
    CREATE TABLE property_buyer_profiles (lead_id uuid, created_at timestamptz, property_id uuid);
    CREATE TABLE seller_landlord_inquiries (lead_id uuid, created_at timestamptz, location text);
    CREATE TABLE buyer_tenant_inquiries (lead_id uuid, created_at timestamptz, municipalities text);
    CREATE TABLE consultas_propiedad (lead_id uuid, created_at timestamptz, propiedad_id uuid, workflow_source text);
    CREATE TABLE testimonios (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), nombre text, texto text, ubicacion text, foto_url text,
      activo boolean, destacado boolean, orden integer, tipo text, created_at timestamptz
    );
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
  if (process.argv.includes("--public")) {
    // Synthetic records with the relevant historical characteristics, plus reviewed variants.
    const fixtures = [
      ["hacienda-monte-carmelo-cascadas-cafe-guayanilla", "Hacienda Monte Carmelo", "Terreno", "disponible", [0, 0, 0, 0], null, null, null],
      ["casa-cotolaurel-ponce", "Coto Laurel", "Casa", "vendida", [2, 1, 2, 0], null, null, null],
      ["fase6-casa", "Casa Fase 6", "Casa", "disponible", [0, 0, 0, 0], [3, 2, 2], ["1500", "ft2", false], ["500", "m2", false]],
      ["fase6-apartamento", "Apartamento Fase 6", "Apartamento", "disponible", [8, 8, 8, 300], [0, 1, null], ["42.5", "m2", false], null],
      ["fase6-condominio", "Condominio Fase 6", "Condominio", "disponible", [0, 0, 9, 0], [2, 2, 0], ["139.35", "m2", false], null],
      ["fase6-terreno", "Terreno Fase 6", "Terreno", "disponible", [4, 0, 0, 0], [4, null, null], null, ["2.5", "cuerda", false]],
      ["fase6-hacienda-revisada", "Hacienda revisada Fase 6", "Terreno", "disponible", [0, 0, 0, 0], [null, null, null], null, ["21", "cuerda", true]],
      ["fase6-mejoras", "Terreno con mejoras Fase 6", "Terreno", "disponible", [0, 0, 0, 0], [null, 1, null], ["850", "ft2", false], ["21", "cuerda", false]],
      ["fase6-comercial", "Comercial Fase 6", "Comercial", "disponible", [7, 0, 0, 0], [7, 2, 6], ["2400", "ft2", false], null],
      ["fase6-omitidas", "Características desconocidas Fase 6", "Casa", "disponible", [6, 5, 4, 1234], [null, null, null], null, null],
      ["fase6-cero-banos", "Cero baños Fase 6", "Apartamento", "bajo_contrato", [2, 3, 0, 0], [null, 0, null], null, null],
      ["fase6-historica-positiva", "Histórica positiva Fase 6", "Casa", "disponible", [2, 1, 0, 123], null, null, null],
      ["fase6-proximamente", "Próximamente Fase 6", "Casa", "coming_soon", [0, 0, 0, 0], null, null, null],
      ["fase6-larga", "Medición larga Fase 6", "Terreno", "vendida", [0, 0, 0, 0], [null, null, null], null, ["9999999999.9999", "m2", true]],
    ];
    await db.exec(`
      UPDATE admin_users SET public_profile_enabled=true, public_profile_approval_state='approved';
    `);
    for (const [slug, title, type, status, legacy, confirmed, construction, land] of fixtures) {
      await db.query(`
        INSERT INTO propiedades (
          slug,titulo,descripcion,municipio,precio,tipo_negocio,tipo_propiedad,estado,destacado,listing_responsible_user_id,
          habitaciones,banos,estacionamientos,metros_cuadrados,caracteristicas_revisadas,
          habitaciones_confirmadas,banos_confirmados,estacionamientos_confirmados,
          area_construccion_valor,area_construccion_unidad,area_construccion_aproximada,
          area_terreno_valor,area_terreno_unidad,area_terreno_aproximada
        ) VALUES ($1,$2,'Descripción sintética. Aproximadamente 21 cuerdas.','Ponce',250000,'venta',$3,$4,$5,
          '10000000-0000-4000-8000-000000000001',$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,$19)
      `, [
        slug, title, type, status, ["fase6-apartamento", "fase6-casa", "fase6-omitidas"].includes(slug),
        ...legacy, confirmed !== null,
        ...(confirmed ?? [null, null, null]), ...(construction ?? [null, null, false]), ...(land ?? [null, null, false]),
      ]);
    }
  }
  if (process.argv.includes("--brochure")) {
    await db.exec(`
      INSERT INTO admin_users (id, username, system_role)
      VALUES ('10000000-0000-4000-8000-000000000002', 'brochure-without-access', 'member');

      UPDATE propiedades SET id = '20000000-0000-4000-8000-000000000010' WHERE slug = 'fase6-casa';

      INSERT INTO propiedades (id, slug, titulo, descripcion, municipio, precio, tipo_negocio, tipo_propiedad, estado)
      VALUES ('20000000-0000-4000-8000-000000000011', repeat('a', 5000),
        'Fixture con URL superior a la capacidad del QR', 'Prueba de error', 'Ponce', 100000, 'venta', 'Casa', 'rentada');
    `);
  }
  if (process.argv.includes("--dashboard")) {
    // This fixture owns a freshly created PGlite directory. Keep the inventory
    // empty to exercise the actual zero-count query with different access levels.
    await db.exec(`
      DELETE FROM propiedades;
      INSERT INTO admin_users (id, username, display_name, system_role) VALUES
        ('10000000-0000-4000-8000-000000000003', 'dashboard-super', 'Administración de prueba', 'super_admin'),
        ('10000000-0000-4000-8000-000000000004', 'dashboard-view', 'Colaborador con nombre profesional de prueba para verificar el ajuste en pantallas estrechas', 'member'),
        ('10000000-0000-4000-8000-000000000005', 'dashboard-member', 'Colaborador de prueba', 'member');
      INSERT INTO admin_module_access VALUES ('10000000-0000-4000-8000-000000000004', 'properties', 'view');
      CREATE TABLE translation_provider_usage_buckets (
        period_kind text, period_start date, attempted_characters integer, provider_attempts integer
      );
      INSERT INTO translation_provider_usage_buckets VALUES
        ('month', date_trunc('month', now() AT TIME ZONE 'UTC')::date, 250000, 100);
    `);
  }
} finally {
  await db.close();
}
console.log(directory);
