import { mkdir, readFile, rm } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import bcrypt from "bcryptjs";
import { PGlite } from "@electric-sql/pglite";

const root = path.dirname(fileURLToPath(new URL("../../package.json", import.meta.url)));
const approvedRoot = path.resolve(root, "tmp", "signatures", "isolated-pglite");
const approvedStorageRoot = path.resolve(root, "tmp", "signatures", "isolated-r2");
const databasePath = path.resolve(process.env.SIGNING_ISOLATED_DATABASE_DIR || approvedRoot);

if (
  process.env.SIGNING_ISOLATED_ENVIRONMENT !== "true" ||
  process.env.NODE_ENV === "production" ||
  (databasePath !== approvedRoot && !databasePath.startsWith(`${approvedRoot}${path.sep}`) && !databasePath.startsWith(`${approvedRoot}-`))
) {
  throw new Error("signature_isolated_database_forbidden");
}
const password = process.env.E2E_SIGNING_ADMIN_PASSWORD;
if (!password || password.length < 16) throw new Error("signature_isolated_admin_password_missing");

if (process.argv.includes("--reset")) {
  await rm(databasePath, { recursive: true, force: true });
  await rm(approvedStorageRoot, { recursive: true, force: true });
}
await mkdir(path.dirname(databasePath), { recursive: true });
const db = new PGlite(databasePath);
await db.waitReady;

if (process.argv.includes("--recover-deliveries")) {
  const recovered = await db.query(
    `UPDATE public.signature_delivery_intents
        SET status='pending', locked_at=NULL, locked_by=NULL
      WHERE status='processing'
      RETURNING id`
  );
  console.log(JSON.stringify({ recoveredSyntheticDeliveries: recovered.rows.length }));
}

const existing = await db.query(`SELECT to_regclass('public.signature_documents')::text AS relation`);
if (!existing.rows[0]?.relation) {
  await db.exec(`
    CREATE TABLE public.admin_users (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      username text NOT NULL UNIQUE,
      password_hash text NOT NULL,
      activo boolean NOT NULL DEFAULT true,
      created_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE public.leads (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      name text NOT NULL,
      email_normalized text NULL,
      status text NOT NULL DEFAULT 'new',
      merged_into_lead_id uuid NULL,
      last_activity_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE public.lead_groups (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      title text NOT NULL,
      status text NOT NULL DEFAULT 'active',
      updated_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE public.admin_module_access (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      admin_user_id uuid NOT NULL REFERENCES public.admin_users(id) ON DELETE RESTRICT,
      module_key text NOT NULL,
      access_level text NOT NULL,
      granted_by_admin_id uuid NULL REFERENCES public.admin_users(id) ON DELETE RESTRICT,
      created_at timestamptz NOT NULL DEFAULT now(),
      UNIQUE (admin_user_id, module_key)
    );
  `);
  const names = [
    "0013_extend_admin_authentication.sql",
    "0017_create_public_rate_limits.sql",
    "0022_create_signature_foundation.sql",
    "0023_extend_signature_signer_evidence.sql",
    "0024_add_signature_delivery_governance.sql",
    "0025_bind_signature_privacy_disclosure.sql",
    "0026_preserve_signature_privacy_disclosure_text.sql",
    "0027_add_signature_launch_governance.sql",
    "0028_harden_signature_launch_governance.sql",
    "0029_add_signature_governance_workflows.sql",
    "0030_harden_signature_governance_workflow_immutability.sql",
    "0031_add_signature_legal_holds.sql",
    "0032_correct_signature_business_governance.sql",
    "0033_harden_signature_preflight_authorization.sql",
    "0034_add_signature_operational_hiding.sql",
    "0035_productize_boriki_sign.sql",
    "0036_allow_historical_governance_effective_dates.sql",
    "0037_add_signature_style_evidence.sql",
    "0038_add_signature_practical_fields.sql",
    "0039_add_public_launch_readiness_scope.sql",
    "0040_add_signature_operational_restore.sql",
    "0041_add_signature_test_cleanup.sql",
    "0042_expand_test_signature_cleanup.sql",
    "0054_allow_custom_signature_document_types.sql",
    "0055_allow_custom_signature_draft_types.sql",
    "0056_manage_custom_signature_classifications.sql",
    "0057_restore_archived_signature_drafts.sql",
    "0058_signature_document_deletion.sql",
    "0059_signature_template_management.sql",
    "0060_repeatable_signature_archive_cycles.sql",
  ];
  for (const name of names) {
    await db.exec(await readFile(path.join(root, "db", "migrations", name), "utf8"));
  }
}

await db.exec(`
  ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS email_normalized text NULL;
  ALTER TABLE public.leads ADD COLUMN IF NOT EXISTS status text NOT NULL DEFAULT 'new';
  -- Keep the disposable admin schema aligned with fields selected by the
  -- current authentication query; these are inert profile defaults in tests.
  ALTER TABLE public.admin_users
    ADD COLUMN IF NOT EXISTS professional_title text NULL,
    ADD COLUMN IF NOT EXISTS professional_roles text[] NOT NULL DEFAULT '{}'::text[],
    ADD COLUMN IF NOT EXISTS professional_license_number text NULL,
    ADD COLUMN IF NOT EXISTS profile_image_url text NULL,
    ADD COLUMN IF NOT EXISTS professional_email text NULL,
    ADD COLUMN IF NOT EXISTS professional_phone_e164 text NULL,
    ADD COLUMN IF NOT EXISTS professional_phone_whatsapp_enabled boolean NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS professional_bio text NULL,
    ADD COLUMN IF NOT EXISTS public_profile_enabled boolean NOT NULL DEFAULT false,
    ADD COLUMN IF NOT EXISTS public_profile_approval_state text NOT NULL DEFAULT 'draft',
    ADD COLUMN IF NOT EXISTS account_state text NOT NULL DEFAULT 'active',
    ADD COLUMN IF NOT EXISTS system_role text NOT NULL DEFAULT 'super_admin',
    ADD COLUMN IF NOT EXISTS last_login_at timestamptz NULL,
    ADD COLUMN IF NOT EXISTS assigned_broker_user_id uuid NULL,
    ADD COLUMN IF NOT EXISTS signing_broker_authorized_at timestamptz NULL;
`);

const privacyTextColumns = await db.query(`SELECT count(*)::integer AS count
  FROM information_schema.columns
 WHERE table_schema='public' AND table_name='signature_documents'
   AND column_name IN ('privacy_disclosure_es_pr_text','privacy_disclosure_en_us_text')`);
if (privacyTextColumns.rows[0]?.count === 0) {
  await db.exec(await readFile(path.join(root, "db", "migrations", "0026_preserve_signature_privacy_disclosure_text.sql"), "utf8"));
}
const governanceWorkflowColumns = await db.query(`SELECT count(*)::integer AS count
  FROM information_schema.columns WHERE table_schema='public'
    AND table_name='signature_document_type_approvals' AND column_name='counsel_name'`);
if (governanceWorkflowColumns.rows[0]?.count === 0) {
  for (const name of ["0027_add_signature_launch_governance.sql","0028_harden_signature_launch_governance.sql","0029_add_signature_governance_workflows.sql"]) {
    const fingerprint = name.startsWith("0027") ? "signature_privacy_disclosure_versions"
      : name.startsWith("0028") ? "signature_launch_authorizations_immutable_trigger" : null;
    if (fingerprint) {
      const exists = fingerprint.endsWith("trigger")
        ? (await db.query(`SELECT EXISTS(SELECT 1 FROM pg_trigger WHERE tgname=$1) AS present`,[fingerprint])).rows[0].present
        : (await db.query(`SELECT to_regclass($1)::text AS relation`,[`public.${fingerprint}`])).rows[0].relation;
      if (exists) continue;
    }
    await db.exec(await readFile(path.join(root,"db","migrations",name),"utf8"));
  }
}
const governanceRetirementColumn = await db.query(`SELECT count(*)::integer AS count
  FROM information_schema.columns WHERE table_schema='public'
    AND table_name='signature_document_type_approvals' AND column_name='retired_at'`);
if (governanceRetirementColumn.rows[0]?.count === 0) {
  await db.exec(await readFile(path.join(root,"db","migrations","0030_harden_signature_governance_workflow_immutability.sql"),"utf8"));
}
const legalHoldsTable = await db.query(`SELECT to_regclass('public.signature_legal_holds')::text AS relation`);
if (!legalHoldsTable.rows[0]?.relation) {
  await db.exec(await readFile(path.join(root,"db","migrations","0031_add_signature_legal_holds.sql"),"utf8"));
}
const businessApprovalColumn = await db.query(`SELECT count(*)::integer AS count FROM information_schema.columns
  WHERE table_schema='public' AND table_name='signature_document_type_approvals' AND column_name='approval_mode'`);
if (businessApprovalColumn.rows[0]?.count === 0) {
  await db.exec(await readFile(path.join(root,"db","migrations","0032_correct_signature_business_governance.sql"),"utf8"));
}
const phase2oTable = await db.query(`SELECT to_regclass('public.signature_readiness_snapshots')::text AS relation`);
if (!phase2oTable.rows[0]?.relation) {
  await db.exec(await readFile(path.join(root,"db","migrations","0033_harden_signature_preflight_authorization.sql"),"utf8"));
}
const operationalHideColumn = await db.query(`SELECT count(*)::integer AS count FROM information_schema.columns
  WHERE table_schema='public' AND table_name='signature_documents' AND column_name='operationally_hidden_at'`);
if (operationalHideColumn.rows[0]?.count === 0) {
  await db.exec(await readFile(path.join(root,"db","migrations","0034_add_signature_operational_hiding.sql"),"utf8"));
}
const productizationColumn = await db.query(`SELECT count(*)::integer AS count FROM information_schema.columns
  WHERE table_schema='public' AND table_name='signature_documents' AND column_name='routing_mode'`);
if (productizationColumn.rows[0]?.count === 0) {
  await db.exec(await readFile(path.join(root,"db","migrations","0035_productize_boriki_sign.sql"),"utf8"));
}
const styledEvidenceConstraint = await db.query(`SELECT pg_get_constraintdef(oid) AS definition
  FROM pg_constraint WHERE conname='signature_field_values_payload_check'`);
if (!styledEvidenceConstraint.rows[0]?.definition?.includes("great-vibes")) {
  await db.exec(await readFile(path.join(root,"db","migrations","0037_add_signature_style_evidence.sql"),"utf8"));
}
const repeatableArchiveCycles = await db.query(`SELECT pg_get_functiondef(oid) AS definition
  FROM pg_proc WHERE proname='signature_enforce_operational_hide_immutability'`);
if (!repeatableArchiveCycles.rows[0]?.definition?.includes("archive cycle must be restored before it can be archived again")) {
  await db.exec(await readFile(path.join(root,"db","migrations","0060_repeatable_signature_archive_cycles.sql"),"utf8"));
}

const passwordHash = await bcrypt.hash(password, 12);
await db.query(
  `INSERT INTO public.admin_users (
     username, password_hash, activo, display_name, email, session_version, account_state, system_role
   ) VALUES ($1,$2,true,$3,$4,1,'active','super_admin')
   ON CONFLICT (username) DO UPDATE SET
     password_hash=excluded.password_hash, activo=true, account_state='active', system_role='super_admin',
     display_name=excluded.display_name, email=excluded.email`,
  ["synthetic-signing-admin", passwordHash, "Synthetic Signing Admin", "synthetic-admin@example.test"]
);
const admin = (await db.query(
  `SELECT id::text FROM public.admin_users WHERE username=$1`,
  ["synthetic-signing-admin"]
)).rows[0];
await db.query(
  `UPDATE public.admin_users
      SET professional_roles=ARRAY['real_estate_broker']::text[],
          professional_license_number='TEST-PR-0000',
          signing_broker_authorized_at=now()
    WHERE id=$1::uuid`,
  [admin.id]
);

await db.query(
  `INSERT INTO public.signature_document_type_approvals (
     document_type, status, approval_reference, approval_date, reviewed_by,
     source_reference, notes, effective_from, version_number, display_name,
     description, permitted_signing_use, created_by_admin_id, entered_by_admin_id,
     submitted_at, approved_at, approval_mode, approved_by_admin_id, approver_role,
     approval_snapshot_sha256
   ) SELECT 'ordinary_brokerage_agreement','approved','TEST-NON-PRODUCTION',
            current_date,'Synthetic Test Harness','TEST-NON-PRODUCTION',
            'Synthetic isolated drill only',now(),1,'Synthetic isolated classification',
            'TEST / NON-PRODUCTION','Synthetic isolated signing only',$1::uuid,$1::uuid,
            now(),now(),'internal_business',$1::uuid,'Synthetic test operator',$2
     WHERE NOT EXISTS (
       SELECT 1 FROM public.signature_document_type_approvals
        WHERE document_type='ordinary_brokerage_agreement' AND status='approved'
  )`, [admin.id, Buffer.from(await crypto.subtle.digest("SHA-256",new TextEncoder().encode("TEST-NON-PRODUCTION:ordinary_brokerage_agreement:v1"))).toString("hex")]
);

for (const [locale, identifier, text] of [
  ["es-PR", "test-es-pr-v1", "CONSENTIMIENTO SINTÉTICO PARA PRUEBAS AISLADAS. NO APROBADO PARA PRODUCCIÓN."],
  ["en-US", "test-en-us-v1", "SYNTHETIC CONSENT FOR ISOLATED TESTING. NOT APPROVED FOR PRODUCTION."],
]) {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(text.normalize("NFC")));
  const hash = Buffer.from(digest).toString("hex");
  await db.query(
    `INSERT INTO public.signature_consent_versions (
       version_identifier, locale, consent_text, consent_text_sha256, status,
       effective_from, approval_reference, created_by_admin_id,submitted_at,approved_at,
       approved_by_admin_id,approval_mode,approver_role
     ) VALUES ($1,$2,$3,$4,'approved',now(),'TEST-NON-PRODUCTION',$5::uuid,now(),now(),
       $5::uuid,'internal_business','Synthetic test operator')
     ON CONFLICT (version_identifier, locale) DO NOTHING`,
    [identifier, locale, text, hash, admin.id]
  );
}

const catalog = await db.query(`
  SELECT
    (SELECT count(*)::int FROM information_schema.tables
      WHERE table_schema='public' AND table_name LIKE 'signature_%') AS signature_tables,
    (SELECT count(*)::int FROM public.signature_documents) AS documents,
    (SELECT count(*)::int FROM public.signature_document_type_approvals
      WHERE status='approved') AS synthetic_approvals,
    (SELECT count(*)::int FROM public.signature_consent_versions
      WHERE status='approved') AS synthetic_consents
`);
console.log(JSON.stringify({ ready: true, ...catalog.rows[0] }));
await db.close();
