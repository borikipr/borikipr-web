import assert from "node:assert/strict";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { hash } from "bcryptjs";
import { signAdminSessionPayload } from "../../lib/admin/auth-core.ts";

export async function exerciseSharedRuntimeWorkflows(t, owner, runtimeUrl, propertyId) {
  // This fixture is invoked only after the parent test validates the disposable loopback instance.
  const url = new URL(runtimeUrl);
  assert.equal(url.hostname, "127.0.0.1");
  assert.equal(url.pathname, "/property_concurrency_test");
  assert.equal(url.username, "property_runtime");
  await owner.unsafe(`
    ALTER TABLE public.propiedades ADD COLUMN slug text NOT NULL DEFAULT 'property-runtime-fixture',
      ADD COLUMN municipio text NOT NULL DEFAULT 'Ponce', ADD COLUMN tipo_negocio text NOT NULL DEFAULT 'venta',
      ADD COLUMN destacado boolean NOT NULL DEFAULT false, ADD COLUMN permiso_publicar_web boolean DEFAULT false,
      ADD COLUMN permiso_usar_fotos boolean DEFAULT false, ADD COLUMN placas_en_lease boolean DEFAULT false,
      ADD COLUMN open_house_solar_question_enabled boolean DEFAULT false, ADD COLUMN requiere_precalificacion boolean DEFAULT false,
      ADD COLUMN formulario_showing_activo boolean DEFAULT true, ADD COLUMN fecha_showing timestamp,
      ADD COLUMN pregunta_personalizada text, ADD COLUMN configuracion_formulario jsonb DEFAULT '{}';
    ALTER TABLE public.propiedad_imagenes ADD COLUMN orden integer NOT NULL DEFAULT 0;
    CREATE TABLE public.admin_users (
      id uuid PRIMARY KEY, username text NOT NULL, password_hash text NOT NULL, display_name text,
      email text, professional_title text, professional_roles text[], professional_license_number text,
      profile_image_url text, professional_email text, professional_phone_e164 text,
      professional_phone_whatsapp_enabled boolean DEFAULT false, professional_bio text,
      public_profile_enabled boolean DEFAULT false, public_profile_approval_state text DEFAULT 'draft',
      password_changed_at timestamptz, last_login_at timestamptz, activo boolean DEFAULT true,
      account_state text DEFAULT 'active', system_role text DEFAULT 'admin', session_version int DEFAULT 1
    );
    CREATE TABLE public.admin_password_reset_tokens (expires_at timestamptz, used_at timestamptz);
    CREATE TABLE public.admin_auth_attempts (created_at timestamptz);
    CREATE TABLE public.public_rate_limit_buckets (expires_at timestamptz);
    CREATE TABLE public.testimonios (id uuid PRIMARY KEY);
    CREATE TABLE public.lead_groups (id uuid PRIMARY KEY);
    CREATE TABLE public.consultas_propiedad (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
      propiedad_id uuid REFERENCES public.propiedades(id) ON DELETE CASCADE,
      nombre text NOT NULL, telefono text NOT NULL, email text, metodo_compra text,
      carta_precalificacion_url text, evidencia_fondos text, fondos_gastos_cierre text, trabajando_con_corredor text,
      nombre_corredor text, telefono_corredor text, disponibilidad_visita text, respuestas_personalizadas jsonb,
      created_at timestamp DEFAULT CURRENT_TIMESTAMP, carta_precalificacion_key text
    );
    CREATE TABLE public.property_priority_registrations (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), property_id uuid REFERENCES public.propiedades(id),
      property_slug text, property_title text, name text, phone text, email text, purchase_type text,
      purchase_other text, prequalified_status text, property_size text, search_range text, wants_visit bool,
      additional_info text, source text, confirmation_sent_at timestamptz, notified_at timestamptz,
      created_at timestamptz NOT NULL DEFAULT now()
    );
    CREATE TABLE public.email_queue (
      id uuid PRIMARY KEY DEFAULT gen_random_uuid(), recipient text NOT NULL, subject text NOT NULL,
      html text NOT NULL, email_type text NOT NULL, related_property_id uuid, related_lead_id uuid,
      status text NOT NULL DEFAULT 'pending', attempts int NOT NULL DEFAULT 0, last_error text,
      sent_at timestamptz, locked_at timestamptz, locked_by text, created_at timestamptz DEFAULT now(),
      updated_at timestamptz DEFAULT now()
    );
  `);
  for (const migration of [
    "0001_create_leads", "0002_create_typed_lead_tables", "0003_extend_email_queue_for_canonical_leads",
    "0004_extend_consultas_propiedad_for_open_house_v2", "0005_harden_consultas_propiedad",
    "0006_link_priority_registrations_to_leads", "0014_link_open_house_reused_financial_documents",
    "0016_add_private_showing_registration", "0019_create_translation_persistence",
    "0020_add_translation_regeneration_authorization", "0022_create_signature_foundation",
  ]) {
    await owner.unsafe(await readFile(new URL(`../../db/migrations/${migration}.sql`, import.meta.url), "utf8"));
  }
  await owner.unsafe(`
    GRANT SELECT ON ALL TABLES IN SCHEMA public TO property_runtime;
    GRANT INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO property_runtime;
    REVOKE INSERT, UPDATE, DELETE ON public.propiedades, public.propiedad_imagenes FROM property_runtime;
    GRANT UPDATE (estado) ON public.propiedades TO property_runtime;
  `);

  process.env.DATABASE_URL = runtimeUrl;
  process.env.SESSION_SECRET = "fixture-only-session-secret-not-for-production";
  process.env.NEXT_PUBLIC_SITE_URL = "http://127.0.0.1:3000";
  process.env.RESEND_API_KEY = "fixture-only";
  process.env.CONTACT_FROM_EMAIL = "fixture@example.invalid";
  assert.notEqual(process.env.ALLOW_ISOLATED_DATABASE, "true");
  const originalFetch = globalThis.fetch;
  let deliveries = 0;
  globalThis.fetch = async (request) => {
    const destination = new URL(String(request instanceof Request ? request.url : request));
    assert.equal(destination.href, "https://api.resend.com/emails");
    deliveries++;
    return Response.json({ id: "fixture-delivery" });
  };

  const { sql } = await import("../../lib/db.ts");
  try {
    const [identity] = await sql`SELECT current_user AS name, current_database() AS db`;
    assert.deepEqual(identity, { name: "property_runtime", db: "property_concurrency_test" });
    assert.equal((await sql`SELECT ssl FROM pg_stat_ssl WHERE pid=pg_backend_pid()`)[0].ssl, true);
    const adminId = randomUUID();
    const password = "synthetic-only-test-password";
    await owner`INSERT INTO admin_users (id,username,password_hash) VALUES (${adminId},'runtime-admin',${await hash(password, 4)})`;

    await t.test("actual login, signed-session validation and authentication cleanup under the barrier", async () => {
      const auth = await import("../../lib/admin/auth.ts");
      assert.equal((await auth.authenticateAdmin("runtime-admin", password))?.id, adminId);
      const token = signAdminSessionPayload({ adminId, username: "runtime-admin", sessionVersion: 1,
        expiresAt: Math.floor(Date.now() / 1000) + 60 }, process.env.SESSION_SECRET);
      assert.equal((await auth.verifyAdminSessionValue(token))?.id, adminId);
      await owner.unsafe(`
        INSERT INTO admin_password_reset_tokens VALUES (now()-interval '30 days',NULL);
        INSERT INTO admin_auth_attempts VALUES (now()-interval '100 days');
        INSERT INTO public_rate_limit_buckets VALUES (now()-interval '2 days');
      `);
      const { cleanupAdminAuthenticationRecords } = await import("../../lib/admin/auth-maintenance.ts");
      assert.deepEqual(await cleanupAdminAuthenticationRecords(), {
        expiredResetTokensDeleted: 1, usedResetTokensDeleted: 0,
        oldAuthAttemptsDeleted: 1, expiredPublicRateLimitBucketsDeleted: 1,
      });
    });

    const contact = { name: "Synthetic Buyer", email: "buyer@example.invalid", phone: "7875550101" };
    await t.test("actual buyer and seller persistence resolve the same lead under the barrier", async () => {
      const { persistBuyerTenantInquiry } = await import("../../lib/leads/postgres-buyer-tenant-inquiry.ts");
      const { persistSellerLandlordInquiry } = await import("../../lib/leads/postgres-seller-landlord-inquiry.ts");
      const buyer = await persistBuyerTenantInquiry({ ...contact, idempotencyKey: randomUUID(), primaryInterest: "Alquilar",
        purchaseQualification: null, municipalities: "Ponce", budget: "1000", propertyTypes: null,
        bedrooms: null, bathrooms: null, comments: null });
      const seller = await persistSellerLandlordInquiry({ ...contact, idempotencyKey: randomUUID(), propertyType: null,
        location: null, primaryReason: null, comments: null });
      assert.ok(buyer.created && seller.created);
      assert.equal(buyer.leadId, seller.leadId);
    });

    await t.test("actual priority, availability enqueue, brochure read and translation intents under the barrier", async () => {
      const { persistPriorityRegistrationWithCanonicalLead } = await import("../../lib/leads/postgres-priority-registration.ts");
      await sql`UPDATE propiedades SET estado='coming_soon' WHERE id=${propertyId}`;
      const result = await persistPriorityRegistrationWithCanonicalLead({ ...contact, propertyId,
        propertySlug: "property-runtime-fixture", purchaseType: "Cash", purchaseOther: null, prequalifiedStatus: null,
        propertySize: "Fixture", searchRange: "Fixture", wantsVisit: false, additionalInfo: null });
      assert.ok(result.created && result.leadId);
      const { collectAvailabilityRegistrationsInTransaction, queueAvailabilityNotificationIntentsInTransaction } =
        await import("../../lib/property-availability-enqueue.ts");
      await sql.begin(async (tx) => {
        const registrations = await collectAvailabilityRegistrationsInTransaction(tx, propertyId);
        assert.equal(registrations.length, 1);
        const queue = await queueAvailabilityNotificationIntentsInTransaction(tx,
          { id: propertyId, slug: "property-runtime-fixture", title: "Fixture" }, registrations);
        assert.equal(queue.inserted, 1);
        await tx`UPDATE propiedades SET estado='disponible' WHERE id=${propertyId}`;
      });
      const { syncPropertyTranslationIntents } = await import("../../lib/i18n/translations/source-intents.ts");
      const intents = await sql.begin((tx) => syncPropertyTranslationIntents(tx,
        { propertyId, title: "Título sintético", description: "Descripción sintética", highlighted: false }));
      assert.equal(intents.filter((intent) => intent.jobQueued).length, 2);
      const { getPropertyBrochureData } = await import("../../lib/brochures/property-brochure-data.ts");
      const brochure = await getPropertyBrochureData(propertyId);
      assert.equal(brochure?.characteristics.parking, 0);
      assert.equal(brochure?.characteristics.land.unit, "cuerda");
    });

    await t.test("actual buyer profile, Open House and private visit writes under the barrier", async () => {
      const propertySlug = "property-runtime-fixture";
      const { persistPropertyBuyerProfile } = await import("../../lib/leads/postgres-property-buyer-profile.ts");
      const shared = { ...contact, propertyId, propertySlug, purchaseMethod: "Otro",
        purchaseMethodOther: "Synthetic", solarContractAcceptance: null };
      const profile = await persistPropertyBuyerProfile({ ...shared, idempotencyKey: randomUUID(),
        submittedPropertyTitle: "Fixture", financialInstitution: null, closingFunds: "Sí",
        comments: null, file: null, documentType: null, documentExtension: null });
      assert.ok(profile.created);
      await owner`UPDATE propiedades SET fecha_showing=(now() AT TIME ZONE 'America/Puerto_Rico') + interval '7 days' WHERE id=${propertyId}`;
      const { getCanonicalOpenHouseShowingAt, persistOpenHouseRegistration, persistPrivateShowingRegistration } =
        await import("../../lib/leads/postgres-open-house-registration.ts");
      const { getAdminPrivateShowingLink, validatePrivateShowingRoute } =
        await import("../../lib/leads/private-showing-access.ts");
      const token = (await getAdminPrivateShowingLink(propertyId)).split("/").pop();
      assert.equal(await validatePrivateShowingRoute(propertySlug, token), true);
      const registration = { ...shared, workingWithBroker: "No", closingFunds: "Sí", brokerName: null, brokerPhone: null,
        prequalificationFile: null, proofOfFundsFile: null, documentFile: null, documentKind: null, documentExtension: null };
      const openHouse = await persistOpenHouseRegistration({ ...registration, workflow: "open_house", privateToken: null,
        idempotencyKey: randomUUID(), submittedShowingAt: new Date(await getCanonicalOpenHouseShowingAt(propertyId)),
        attendanceAvailability: "Sí" });
      const privateVisit = await persistPrivateShowingRegistration({ ...registration, workflow: "private_showing", privateToken: token,
        idempotencyKey: randomUUID(), submittedShowingAt: null, attendanceAvailability: null });
      assert.ok(openHouse.created && privateVisit.created);
      assert.equal(openHouse.leadId, profile.leadId);
      assert.equal(privateVisit.leadId, profile.leadId);
    });

    await t.test("actual queued email worker uses mocked delivery under the barrier", async () => {
      const { queueEmail, processPendingEmailQueue } = await import("../../lib/email-queue.ts");
      await queueEmail({ recipient: "test@example.invalid", subject: "Synthetic", html: "<p>Fixture</p>", emailType: "fixture" });
      const result = await processPendingEmailQueue();
      assert.equal(result.failed, 0);
      assert.ok(result.sent >= 1);
      assert.equal(deliveries, result.sent);
    });

    await t.test("signature draft constraints and administrative reads under runtime grants", async () => {
      const [draft] = await sql`INSERT INTO signature_documents (title,document_type,created_by_admin_id)
        VALUES ('Synthetic signature','lease',${adminId}) RETURNING id,status`;
      assert.equal(draft.status, "draft");
      assert.equal((await sql`SELECT status FROM signature_documents WHERE id=${draft.id}`)[0].status, "draft");
    });
  } finally {
    globalThis.fetch = originalFetch;
    await sql.end({ timeout: 1 });
  }
}
