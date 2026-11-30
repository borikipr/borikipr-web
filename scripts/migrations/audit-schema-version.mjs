import { readdir } from "node:fs/promises";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import dotenv from "dotenv";

const root = resolve(dirname(fileURLToPath(import.meta.url)), "../..");
dotenv.config({ path: resolve(root, ".env.local"), quiet: true });

const knownFiles = (await readdir(resolve(root, "db/migrations")))
  .filter((name) => /^\d{4}_.+\.sql$/.test(name) && !name.endsWith(".rollback.sql"))
  .sort();

if (!process.env.DATABASE_URL) {
  console.error("Schema audit unavailable: DATABASE_URL is not configured.");
  process.exitCode = 1;
} else {
  const { default: postgres } = await import("postgres");
  const sql = postgres(process.env.DATABASE_URL, {
    max: 1,
    idle_timeout: 5,
    connect_timeout: 10,
  });

  try {
    const rows = await sql`
      WITH facts AS (
        SELECT
          to_regclass('public.leads') IS NOT NULL AS v0001,
          to_regclass('public.buyer_tenant_inquiries') IS NOT NULL AS v0002,
          EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema='public' AND table_name='email_queue'
              AND column_name='canonical_lead_id'
          ) AS v0003,
          EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema='public' AND table_name='consultas_propiedad'
              AND column_name='showing_event_key'
          ) AS v0004,
          (
            SELECT is_nullable='NO' AND data_type='uuid'
            FROM information_schema.columns
            WHERE table_schema='public' AND table_name='consultas_propiedad'
              AND column_name='propiedad_id'
          ) AND (
            SELECT is_nullable='NO' AND data_type='timestamp with time zone'
            FROM information_schema.columns
            WHERE table_schema='public' AND table_name='consultas_propiedad'
              AND column_name='created_at'
          ) AS v0005,
          EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema='public' AND table_name='property_priority_registrations'
              AND column_name='lead_id'
          ) AS v0006,
          to_regclass('public.lead_management_events') IS NOT NULL AS v0007,
          EXISTS (
            SELECT 1 FROM pg_constraint
            WHERE conrelid='public.lead_management_events'::regclass
              AND pg_get_constraintdef(oid) LIKE '%contacted%'
          ) AS v0008,
          EXISTS (
            SELECT 1 FROM pg_constraint
            WHERE conrelid='public.lead_management_events'::regclass
              AND pg_get_constraintdef(oid) LIKE '%document_accessed%'
          ) AS v0009,
          to_regclass('public.lead_merge_events') IS NOT NULL AS v0010,
          to_regclass('public.lead_groups') IS NOT NULL AS v0011,
          EXISTS (
            SELECT 1 FROM pg_constraint
            WHERE conrelid='public.lead_group_events'::regclass
              AND pg_get_constraintdef(oid) LIKE '%member_role_changed%'
          ) AS v0012,
          to_regclass('public.admin_password_reset_tokens') IS NOT NULL AS v0013,
          EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema='public' AND table_name='consultas_propiedad'
              AND column_name='reused_property_buyer_profile_id'
          ) AS v0014,
          EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema='public' AND table_name='propiedades'
              AND column_name='open_house_solar_question_enabled'
          ) AS v0015,
          EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema='public' AND table_name='propiedades'
              AND column_name='private_showing_token'
          ) AS v0016,
          to_regclass('public.public_rate_limit_buckets') IS NOT NULL AS v0017,
          to_regclass('public.operational_cron_heartbeats') IS NOT NULL
            AND to_regclass('public.operational_alert_state') IS NOT NULL AS v0018,
          to_regclass('public.content_translations') IS NOT NULL
            AND to_regclass('public.translation_jobs') IS NOT NULL
            AND to_regclass('public.translation_revision_events') IS NOT NULL AS v0019,
          EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema='public' AND table_name='content_translations'
              AND column_name='regeneration_authorized_at'
              AND data_type='timestamp with time zone'
              AND is_nullable='YES'
          ) AS v0020,
          to_regclass('public.translation_provider_usage_buckets') IS NOT NULL
            AND (
              SELECT column_default = '2'
              FROM information_schema.columns
              WHERE table_schema='public' AND table_name='translation_jobs'
                AND column_name='max_attempts'
            ) AS v0021,
          (
            SELECT count(*) = 8
            FROM information_schema.tables
            WHERE table_schema='public'
              AND table_name IN (
                'signature_documents', 'signature_document_versions',
                'signature_participants', 'signature_fields',
                'signature_field_values', 'signature_signing_tokens',
                'signature_sessions', 'signature_events'
              )
          ) AND EXISTS (
            SELECT 1 FROM pg_trigger
            WHERE tgname='signature_events_immutable_trigger'
              AND NOT tgisinternal
          ) AS v0022
          ,EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema='public' AND table_name='signature_participants'
              AND column_name='consent_text_sha256'
          ) AND EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema='public' AND table_name='signature_field_values'
              AND column_name='sanitized_value_payload'
          ) AS v0023
          ,to_regclass('public.signature_document_type_approvals') IS NOT NULL
            AND to_regclass('public.signature_consent_versions') IS NOT NULL
            AND to_regclass('public.signature_delivery_intents') IS NOT NULL
            AND EXISTS (
              SELECT 1 FROM information_schema.columns
              WHERE table_schema='public' AND table_name='signature_documents'
                AND column_name='consent_version_id'
            ) AS v0024
          ,EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema='public' AND table_name='signature_documents'
              AND column_name='privacy_disclosure_version'
          ) AS v0025
          ,EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema='public' AND table_name='signature_documents'
              AND column_name='privacy_disclosure_es_pr_text'
          ) AND EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema='public' AND table_name='signature_documents'
              AND column_name='privacy_disclosure_en_us_text'
          ) AS v0026
          ,to_regclass('public.signature_privacy_disclosure_versions') IS NOT NULL
            AND to_regclass('public.signature_retention_policy_versions') IS NOT NULL
            AND to_regclass('public.signature_launch_authorizations') IS NOT NULL
            AND to_regclass('public.signature_governance_events') IS NOT NULL AS v0027
          ,EXISTS (SELECT 1 FROM pg_trigger
            WHERE tgname='signature_launch_authorizations_immutable_trigger'
              AND NOT tgisinternal) AS v0028
          ,EXISTS (SELECT 1 FROM information_schema.columns
            WHERE table_schema='public' AND table_name='signature_document_type_approvals'
              AND column_name='counsel_name')
            AND EXISTS (SELECT 1 FROM information_schema.columns
            WHERE table_schema='public' AND table_name='signature_governance_events'
              AND column_name='previous_state') AS v0029
          ,EXISTS (SELECT 1 FROM information_schema.columns
            WHERE table_schema='public' AND table_name='signature_document_type_approvals'
              AND column_name='retired_at') AS v0030
          ,to_regclass('public.signature_legal_holds') IS NOT NULL
            AND EXISTS (SELECT 1 FROM pg_trigger WHERE tgname='signature_legal_holds_immutable_trigger') AS v0031
          ,EXISTS (SELECT 1 FROM information_schema.columns
            WHERE table_schema='public' AND table_name='signature_document_type_approvals'
              AND column_name='approval_mode')
            AND EXISTS (SELECT 1 FROM information_schema.columns
            WHERE table_schema='public' AND table_name='signature_documents'
              AND column_name='archived_at')
            AND EXISTS (SELECT 1 FROM information_schema.columns
              WHERE table_schema='public' AND table_name='signature_document_versions'
              AND column_name='source_deleted_at') AS v0032
          ,to_regclass('public.signature_risk_acceptances') IS NOT NULL
            AND to_regclass('public.signature_readiness_snapshots') IS NOT NULL
            AND EXISTS (SELECT 1 FROM information_schema.columns
              WHERE table_schema='public' AND table_name='signature_launch_authorizations'
              AND column_name='authorized_locales') AS v0033
          ,EXISTS (SELECT 1 FROM information_schema.columns
              WHERE table_schema='public' AND table_name='signature_documents'
              AND column_name='operationally_hidden_at')
            AND EXISTS (SELECT 1 FROM information_schema.columns
              WHERE table_schema='public' AND table_name='signature_participants'
              AND column_name='removed_at')
            AND EXISTS (SELECT 1 FROM pg_trigger
              WHERE tgname='signature_documents_operational_hide_immutable_trigger') AS v0034
          ,to_regclass('public.signature_templates') IS NOT NULL
            AND to_regclass('public.signature_signing_settings') IS NOT NULL
            AND EXISTS (SELECT 1 FROM information_schema.columns
              WHERE table_schema='public' AND table_name='signature_documents'
              AND column_name='routing_mode')
            AND EXISTS (SELECT 1 FROM information_schema.columns
              WHERE table_schema='public' AND table_name='signature_participants'
              AND column_name='is_broker_final_signer') AS v0035
          ,NOT EXISTS (
              SELECT 1 FROM pg_constraint
              WHERE conrelid='public.signature_document_type_approvals'::regclass
                AND conname='signature_type_approvals_time_check'
                AND pg_get_constraintdef(oid) LIKE '%effective_from%'
            ) AND NOT EXISTS (
              SELECT 1 FROM pg_constraint
              WHERE conrelid='public.signature_consent_versions'::regclass
                AND conname='signature_consent_versions_time_check'
                AND pg_get_constraintdef(oid) LIKE '%effective_from%'
            ) AS v0036
          ,EXISTS (
              SELECT 1 FROM pg_constraint
              WHERE conrelid='public.signature_field_values'::regclass
                AND conname='signature_field_values_payload_check'
                AND pg_get_constraintdef(oid) LIKE '%styleId%'
                AND pg_get_constraintdef(oid) LIKE '%great-vibes%'
            ) AS v0037
          ,EXISTS (
              SELECT 1 FROM pg_constraint
              WHERE conrelid='public.signature_fields'::regclass
                AND conname='signature_fields_type_check'
                AND pg_get_constraintdef(oid) LIKE '%checkbox%'
                AND pg_get_constraintdef(oid) LIKE '%signer_name%'
            ) AND EXISTS (
              SELECT 1 FROM pg_constraint
              WHERE conrelid='public.signature_field_values'::regclass
                AND conname='signature_field_values_capture_method_check'
                AND pg_get_constraintdef(oid) LIKE '%system_identity%'
            ) AS v0038
          ,EXISTS (
              SELECT 1 FROM pg_constraint
              WHERE conrelid='public.signature_launch_authorizations'::regclass
                AND conname='signature_launch_auth_public_scope_check'
                AND pg_get_constraintdef(oid) LIKE '%production_public_launch%'
                AND pg_get_constraintdef(oid) LIKE '%authorized_participant_scope%'
            ) AND EXISTS (
              SELECT 1 FROM pg_constraint
              WHERE conrelid='public.signature_readiness_snapshots'::regclass
                AND conname='signature_readiness_email_scope_check'
                AND pg_get_constraintdef(oid) LIKE '%production_public_launch%'
            ) AS v0039
          ,EXISTS (
              SELECT 1 FROM information_schema.columns
              WHERE table_schema='public' AND table_name='signature_documents'
                AND column_name='operationally_restored_at'
            ) AND EXISTS (
              SELECT 1 FROM pg_trigger
              WHERE tgname='signature_documents_operational_restore_immutable_trigger'
            ) AS v0040
          ,EXISTS (
              SELECT 1 FROM information_schema.tables
              WHERE table_schema='public' AND table_name='signature_test_cleanup_events'
            ) AND EXISTS (
              SELECT 1 FROM pg_trigger
              WHERE tgname='signature_test_cleanup_events_immutable_trigger'
            ) AND EXISTS (
              SELECT 1 FROM pg_proc
              WHERE proname='signature_test_cleanup_permitted'
            ) AS v0041
          ,(
            SELECT is_nullable='YES'
            FROM information_schema.columns
            WHERE table_schema='public' AND table_name='signature_test_cleanup_events'
              AND column_name='internal_canary_authorization_id'
          ) AND EXISTS (
            SELECT 1 FROM pg_proc p
            WHERE p.proname='signature_enforce_template_immutability'
              AND pg_get_functiondef(p.oid) LIKE '%signature_test_cleanup_permitted%'
          ) AS v0042
          ,EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema='public' AND table_name='admin_users'
              AND column_name='professional_title'
              AND data_type='text'
          ) AND EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema='public' AND table_name='admin_users'
              AND column_name='profile_image_url'
              AND data_type='text'
          ) AS v0043
          ,EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema='public' AND table_name='admin_users'
              AND column_name='professional_roles'
              AND data_type='ARRAY'
          ) AND EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema='public' AND table_name='admin_users'
              AND column_name='professional_license_number'
              AND data_type='text'
          ) AS v0044
          ,EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema='public' AND table_name='admin_users'
              AND column_name='account_state' AND column_default IS NOT NULL
          ) AND EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema='public' AND table_name='admin_users'
              AND column_name='system_role'
          ) AND EXISTS (
            SELECT 1 FROM information_schema.columns
            WHERE table_schema='public' AND table_name='admin_password_reset_tokens'
              AND column_name='purpose'
          ) AS v0045
          ,to_regclass('public.admin_module_access') IS NOT NULL AS v0046
          ,to_regclass('public.admin_access_events') IS NOT NULL
            AND EXISTS (
              SELECT 1 FROM pg_trigger
              WHERE tgname='admin_access_events_immutable_trigger' AND NOT tgisinternal
            ) AS v0047
          ,EXISTS (
            SELECT 1 FROM information_schema.columns
             WHERE table_schema='public' AND table_name='admin_users'
               AND column_name='signing_broker_authorized_at'
          ) AND EXISTS (
            SELECT 1 FROM information_schema.columns
             WHERE table_schema='public' AND table_name='admin_users'
               AND column_name='assigned_broker_user_id'
          ) AND EXISTS (
            SELECT 1 FROM pg_constraint
             WHERE conrelid='public.admin_access_events'::regclass
               AND pg_get_constraintdef(oid) LIKE '%broker_authorization_granted%'
          ) AS v0048
          ,EXISTS (
            SELECT 1 FROM information_schema.columns
             WHERE table_schema='public' AND table_name='admin_users'
               AND column_name='professional_email'
          ) AND EXISTS (
            SELECT 1 FROM information_schema.columns
             WHERE table_schema='public' AND table_name='admin_users'
               AND column_name='public_profile_approval_state'
          ) AND EXISTS (
            SELECT 1 FROM pg_constraint
             WHERE conrelid='public.admin_access_events'::regclass
               AND pg_get_constraintdef(oid) LIKE '%public_profile_approved%'
          ) AS v0049
          ,(
            EXISTS (
              SELECT 1 FROM information_schema.columns
              WHERE table_schema='public' AND table_name='propiedades'
                AND column_name='listing_responsible_user_id'
            ) AND to_regclass('public.property_listing_responsibility_events') IS NOT NULL
              AND EXISTS (SELECT 1 FROM pg_trigger WHERE tgname='property_listing_responsibility_events_immutable_trigger' AND NOT tgisinternal)
          ) AS v0050
          ,EXISTS (
            SELECT 1 FROM pg_constraint
             WHERE conrelid='public.admin_access_events'::regclass
               AND pg_get_constraintdef(oid) LIKE '%professional_profile_updated_by_admin%'
          ) AS v0051
          ,EXISTS (
            SELECT 1 FROM pg_constraint
             WHERE conrelid='public.admin_users'::regclass
               AND conname='admin_users_professional_phone_e164_check'
               AND pg_get_constraintdef(oid) LIKE '%^[+]%'
          ) AS v0052
          ,EXISTS (
            SELECT 1 FROM pg_constraint
             WHERE conrelid='public.translation_provider_usage_buckets'::regclass
               AND conname='translation_provider_usage_provider_check'
               AND pg_get_constraintdef(oid) LIKE '%azure-translator%'
          ) AS v0053
          ,EXISTS (
            SELECT 1 FROM pg_constraint
             WHERE conrelid='public.signature_document_type_approvals'::regclass
               AND conname='signature_type_approvals_document_type_check'
               AND pg_get_constraintdef(oid) LIKE '%char_length(btrim(document_type))%'
          ) AS v0054
          ,EXISTS (
            SELECT 1 FROM pg_constraint
             WHERE conrelid='public.signature_documents'::regclass
               AND conname='signature_documents_type_check'
               AND pg_get_constraintdef(oid) LIKE '%char_length(btrim(document_type))%'
               AND pg_get_constraintdef(oid) LIKE '%120%'
          ) AS v0055
          ,EXISTS (
            SELECT 1 FROM information_schema.columns
             WHERE table_schema='public' AND table_name='signature_document_type_approvals'
               AND column_name='document_scope' AND data_type='text'
          ) AND EXISTS (
            SELECT 1 FROM pg_constraint
             WHERE conrelid='public.signature_document_type_approvals'::regclass
               AND conname='signature_type_approvals_scope_check'
               AND pg_get_constraintdef(oid) LIKE '%externally_controlled%'
          ) AND EXISTS (
            SELECT 1 FROM pg_proc
             WHERE proname='signature_enforce_approval_immutability'
               AND pg_get_functiondef(oid) LIKE '%document_scope%'
          ) AS v0056
          ,EXISTS (
            SELECT 1 FROM pg_proc
             WHERE proname='signature_enforce_document_transition'
               AND pg_get_functiondef(oid) LIKE '%OLD.status = ''archived'' AND NEW.status = ''draft''%'
               AND pg_get_functiondef(oid) LIKE '%source_deleted_at IS NULL AND v.locked_at IS NULL%'
          ) AS v0057
          ,EXISTS (
            SELECT 1 FROM information_schema.tables
             WHERE table_schema='public' AND table_name='signature_document_deletion_events'
          ) AND EXISTS (
            SELECT 1 FROM pg_proc
             WHERE proname='signature_test_cleanup_permitted'
               AND pg_get_functiondef(oid) LIKE '%signature_document_deletion_events%'
          ) AND EXISTS (
            SELECT 1 FROM pg_trigger
             WHERE tgname='signature_document_deletion_events_immutable_trigger' AND NOT tgisinternal
          ) AS v0058
          ,EXISTS (
            SELECT 1 FROM information_schema.tables
             WHERE table_schema='public' AND table_name='signature_template_deletion_events'
          ) AND EXISTS (
            SELECT 1 FROM pg_trigger
             WHERE tgname='signature_template_deletion_events_immutable_trigger' AND NOT tgisinternal
          ) AND EXISTS (
            SELECT 1 FROM pg_proc
             WHERE proname='signature_enforce_template_immutability'
               AND pg_get_functiondef(oid) LIKE '%signature_template_deletion_events%'
          ) AS v0059
          ,EXISTS (
            SELECT 1 FROM pg_proc
             WHERE proname='signature_enforce_operational_hide_immutability'
               AND pg_get_functiondef(oid) LIKE '%OLD.operationally_restored_at IS NULL%'
               AND pg_get_functiondef(oid) LIKE '%archive cycle must be restored before it can be archived again%'
          ) AND EXISTS (
            SELECT 1 FROM pg_proc
             WHERE proname='signature_enforce_operational_restore_immutability'
               AND pg_get_functiondef(oid) LIKE '%reset for a new archive cycle%'
          ) AS v0060

      )
      SELECT * FROM facts
    `;

    const facts = rows[0] ?? {};
    const repositoryVersions = knownFiles.map((name) => name.slice(0, 4));
    const confirmed = repositoryVersions.filter(
      (version) => facts[`v${version}`] === true
    );
    const missing = repositoryVersions.filter(
      (version) => facts[`v${version}`] !== true
    );
    const highestKnown = repositoryVersions.at(-1) ?? null;
    let highestSequential = null;
    for (const version of repositoryVersions) {
      if (facts[`v${version}`] !== true) break;
      highestSequential = version;
    }

    console.log(
      JSON.stringify(
        {
          mode: "read-only-structural-audit",
          highestRepositoryMigration: highestKnown,
          highestSequentiallyConfirmedMigration: highestSequential,
          confirmedVersions: confirmed,
          missingVersions: missing,
          note:
            "Historical versions are inferred from schema fingerprints; this is not an execution ledger.",
        },
        null,
        2
      )
    );

    if (missing.length > 0) process.exitCode = 2;
  } catch {
    console.error("Schema audit failed. Database details were intentionally suppressed.");
    process.exitCode = 1;
  } finally {
    await sql.end({ timeout: 2 });
  }
}
