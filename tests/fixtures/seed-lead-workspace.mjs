import { PGlite } from "@electric-sql/pglite";
import { mkdtemp, readFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { seedLead360 } from "./lead-360-data.mjs";

// A disposable local directory, independent of application connection strings.
const directory = await mkdtemp(join(tmpdir(), "boriki-leads-fixture-"));
const db = new PGlite(directory);
try {
  const ids = await seedLead360(db);
  for (const file of [
    "0008_add_lead_contacted_event", "0009_add_document_accessed_event",
    "0010_add_transactional_lead_merges", "0011_create_lead_groups", "0012_extend_lead_group_events",
  ]) {
    await db.exec(await readFile(new URL(`../../db/migrations/${file}.sql`, import.meta.url), "utf8"));
  }
  await db.exec(`
    CREATE TABLE lead_events (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      propiedad_slug text, tipo_evento text, ruta_origen text,
      created_at timestamp NOT NULL DEFAULT now()
    );
    CREATE TABLE admin_users (
      id uuid PRIMARY KEY, username text, display_name text, email text, professional_title text,
      professional_roles text[], professional_license_number text, profile_image_url text,
      professional_email text, professional_phone_e164 text, professional_phone_whatsapp_enabled boolean DEFAULT false,
      professional_bio text, public_profile_enabled boolean DEFAULT false, public_profile_approval_state text DEFAULT 'draft',
      password_hash text, activo boolean DEFAULT true, account_state text DEFAULT 'active', system_role text,
      session_version int DEFAULT 1, password_changed_at timestamptz
    );
    CREATE TABLE admin_module_access (admin_user_id uuid, module_key text, access_level text);
    INSERT INTO admin_users (id, username, display_name, system_role) VALUES
      ('10000000-0000-4000-8000-000000000001','lead-admin','Administración de prueba','admin'),
      ('10000000-0000-4000-8000-000000000002','lead-view','Consulta de prueba','member'),
      ('10000000-0000-4000-8000-000000000003','lead-denied','Prueba sin acceso','member');
    INSERT INTO admin_module_access VALUES ('10000000-0000-4000-8000-000000000002','leads','view');
    INSERT INTO leads (name,email_original,email_normalized,status,created_at,last_activity_at,next_follow_up_at)
    SELECT CASE i WHEN 1 THEN 'Marina del Valle' WHEN 2 THEN 'Luis Rivera'
      WHEN 3 THEN 'Isabel de los Ángeles Santiago del Río con nombre extenso de prueba'
      ELSE 'Contacto de muestra ' || i END,
      CASE WHEN i=3 THEN repeat('contacto',7)||'@example.invalid' ELSE 'prueba'||i||'@example.invalid' END,
      'prueba'||i||'@example.invalid',
      (ARRAY['new','active','do_not_contact','archived'])[1+(i-1)%4],
      now()-i*interval '1 day', now()-i*interval '1 day',
      CASE WHEN i%4=2 THEN now()+interval '2 days' END
    FROM generate_series(1,32) i;
    INSERT INTO lead_groups (id,title,status,primary_property_id,next_follow_up_at,created_by)
      SELECT '30000000-0000-4000-8000-000000000001','Búsqueda de residencia en Ponce','active',id,
        now()-interval '2 days','lead-admin' FROM propiedades;
    INSERT INTO lead_group_members (group_id,lead_id,role,is_primary_contact,created_by)
      SELECT '30000000-0000-4000-8000-000000000001',id,'buyer',name='Marina del Valle','lead-admin'
      FROM leads WHERE name IN ('Marina del Valle','Luis Rivera');
  `);
  await db.query("UPDATE leads SET next_follow_up_at=now()-interval '1 day' WHERE id=$1", [ids.primaryLeadId]);
  await db.query("INSERT INTO lead_notes (lead_id,body,author_username,idempotency_key) VALUES ($1,'Interés en Ponce. Visita por coordinar.','lead-admin',gen_random_uuid())", [ids.sharedLeadId]);
  console.log(JSON.stringify({ directory, ...ids }));
} finally {
  await db.close();
}
