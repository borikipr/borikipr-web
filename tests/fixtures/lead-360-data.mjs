import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";

export async function seedLead360(db) {
  const readMigration = (name) => readFile(new URL(`../../db/migrations/${name}`, import.meta.url), "utf8");
  const [leadsSql, typedSql, prioritySql, lead360Sql] = await Promise.all([
    readMigration("0001_create_leads.sql"),
    readMigration("0002_create_typed_lead_tables.sql"),
    readMigration("0006_link_priority_registrations_to_leads.sql"),
    readMigration("0007_create_lead_360.sql"),
  ]);
  await db.exec(leadsSql);
  await db.exec(`
    CREATE TABLE public.propiedades (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      titulo text NOT NULL,
      slug text NOT NULL UNIQUE,
      municipio text NULL
    );
    CREATE TABLE public.property_priority_registrations (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      property_id uuid NOT NULL REFERENCES public.propiedades(id) ON DELETE RESTRICT,
      property_slug text NOT NULL,
      property_title text NOT NULL,
      name text NOT NULL,
      phone text NOT NULL,
      email text NOT NULL,
      purchase_type text NOT NULL,
      prequalified_status text NULL,
      search_range text NOT NULL,
      wants_visit boolean NOT NULL,
      source text NOT NULL DEFAULT 'registro_prioritario',
      notified_at timestamptz NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      confirmation_sent_at timestamptz NULL,
      property_size text NULL,
      additional_info text NULL,
      purchase_other text NULL
    );
    CREATE TABLE public.consultas_propiedad (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      propiedad_id uuid NOT NULL REFERENCES public.propiedades(id) ON DELETE RESTRICT,
      lead_id uuid NULL REFERENCES public.leads(id) ON DELETE RESTRICT,
      nombre text NOT NULL,
      telefono text NOT NULL,
      email text NULL,
      metodo_compra text NULL,
      carta_precalificacion_url text NULL,
      evidencia_fondos text NULL,
      fondos_gastos_cierre text NULL,
      trabajando_con_corredor text NULL,
      nombre_corredor text NULL,
      telefono_corredor text NULL,
      disponibilidad_visita text NULL,
      respuestas_personalizadas jsonb NULL,
      created_at timestamptz NOT NULL DEFAULT now(),
      carta_precalificacion_key text NULL,
      idempotency_key uuid NULL,
      source_path text NULL,
      showing_at timestamptz NULL,
      showing_event_key text NULL,
      evidencia_fondos_key text NULL,
      carta_precalificacion_status text NULL,
      evidencia_fondos_status text NULL
      ,reused_property_buyer_profile_id uuid NULL
      ,workflow_source text NOT NULL DEFAULT 'open_house'
    );
    CREATE TABLE public.email_queue (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      canonical_lead_id uuid NULL REFERENCES public.leads(id) ON DELETE SET NULL,
      status text NOT NULL DEFAULT 'pending',
      sent_at timestamptz NULL,
      updated_at timestamptz NOT NULL DEFAULT now()
    );
  `);
  await db.exec(typedSql);
  await db.exec(prioritySql);
  await db.exec(lead360Sql);

  const property = await db.query(`
    INSERT INTO public.propiedades (titulo, slug, municipio)
    VALUES ('Propiedad sintética', 'propiedad-sintetica', 'Ponce')
    RETURNING id::text
  `);
  const propertyId = property.rows[0].id;

  const leads = await db.query(`
    INSERT INTO public.leads (
      name, email_original, email_normalized, phone_original, phone_normalized,
      created_at, last_activity_at
    ) VALUES
      ('Persona Sintética Uno', 'shared@example.invalid', 'shared@example.invalid',
       '787-555-0100', '+17875550100', now() - interval '2 days', now()),
      ('Persona Sintética Dos', 'shared@example.invalid', 'shared@example.invalid',
       '787-555-0100', '+17875550100', now() - interval '1 day', now())
    RETURNING id::text, name
  `);
  const primaryLeadId = leads.rows.find((row) => row.name.endsWith("Uno")).id;
  const sharedLeadId = leads.rows.find((row) => row.name.endsWith("Dos")).id;

  await db.query(`
    INSERT INTO public.property_priority_registrations (
      property_id, property_slug, property_title, name, phone, email,
      purchase_type, search_range, wants_visit, lead_id
    ) VALUES ($1::uuid, 'propiedad-sintetica', 'Propiedad sintética',
      'Persona Sintética Uno', '787-555-0100', 'shared@example.invalid',
      'Cash', 'Ponce', true, $2::uuid)
  `, [propertyId, primaryLeadId]);
  await db.query(`
    INSERT INTO public.property_buyer_profiles (
      lead_id, property_id, name_snapshot, phone_snapshot, purchase_method,
      financial_institution, document_status, idempotency_key, source_path
    ) VALUES ($1::uuid, $2::uuid, 'Persona Sintética Uno', '787-555-0100',
      'Financiamiento', 'Banco Sintético', 'none', $3::uuid,
      '/listados/propiedad-sintetica/perfil-comprador')
  `, [primaryLeadId, propertyId, randomUUID()]);
  await db.query(`
    INSERT INTO public.buyer_tenant_inquiries (
      lead_id, name_snapshot, phone_snapshot, primary_interest, municipalities,
      idempotency_key, source_path
    ) VALUES ($1::uuid, 'Persona Sintética Uno', '787-555-0100', 'Comprar',
      'Ponce', $2::uuid, '/contact/compradores-arrendatarios')
  `, [primaryLeadId, randomUUID()]);
  await db.query(`
    INSERT INTO public.seller_landlord_inquiries (
      lead_id, name_snapshot, email_snapshot, phone_snapshot, property_type,
      location, primary_reason, idempotency_key, source_path
    ) VALUES ($1::uuid, 'Persona Sintética Uno', 'shared@example.invalid',
      '787-555-0100', 'Casa', 'Ponce', 'Vender', $2::uuid,
      '/contact/vendedor-arrendador')
  `, [primaryLeadId, randomUUID()]);
  await db.query(`
    INSERT INTO public.consultas_propiedad (
      propiedad_id, lead_id, nombre, telefono, metodo_compra, showing_at,
      showing_event_key, carta_precalificacion_status, evidencia_fondos_status
    ) VALUES ($1::uuid, $2::uuid, 'Persona Sintética Uno', '787-555-0100',
      'Cash', now() + interval '3 days', 'synthetic-open-house', 'none', 'none')
  `, [propertyId, primaryLeadId]);
  await db.query(`
    INSERT INTO public.consultas_propiedad (
      propiedad_id, lead_id, nombre, telefono, metodo_compra,
      workflow_source, source_path, carta_precalificacion_status,
      evidencia_fondos_status
    ) VALUES ($1::uuid, $2::uuid, 'Persona Sintética Uno', '787-555-0100',
      'Otro', 'private_showing', '/listados/propiedad-sintetica/visita',
      'none', 'none')
  `, [propertyId, primaryLeadId]);
  await db.query(`
    INSERT INTO public.email_queue (canonical_lead_id, status, sent_at)
    VALUES ($1::uuid, 'sent', now())
  `, [primaryLeadId]);
  return { primaryLeadId, sharedLeadId, propertyId };
}
