import assert from "node:assert/strict";
import { after, before, test } from "node:test";
import { randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { seedLead360 } from "./fixtures/lead-360-data.mjs";
import { PGlite } from "@electric-sql/pglite";

process.env.DATABASE_URL ||= "postgresql://local-test.invalid/neondb";

const {
  buildLead360EmailSummaryQuery,
  buildLead360IdentityQuery,
  buildLead360InteractionsQuery,
  buildLead360ManagementEventsQuery,
  buildLead360NotesQuery,
  buildLead360RelationshipsQuery,
  buildLead360SharedContactsQuery,
} = await import("../lib/admin/queries/lead-360.ts");

const root = new URL("..", import.meta.url);
const readMigration = (name) => readFile(new URL(`db/migrations/${name}`, root), "utf8");
const [lead360RollbackSql, pageSource, actionsSource, directorySource] = await Promise.all([
  readMigration("0007_create_lead_360.rollback.sql"),
  readFile(new URL("app/admin/leads/[id]/page.tsx", root), "utf8"),
  readFile(new URL("app/admin/leads/[id]/actions.ts", root), "utf8"),
  readFile(new URL("app/admin/leads/page.tsx", root), "utf8"),
]);

let db;
let primaryLeadId;
let sharedLeadId;

async function run(query) {
  return (await db.query(query.text, query.values)).rows;
}

before(async () => {
  db = new PGlite();
  ({ primaryLeadId, sharedLeadId } = await seedLead360(db));
});

after(async () => {
  await db.close();
});

test("Lead 360 migration creates the smallest CRM tables and supporting indexes", async () => {
  const tables = await db.query(`
    SELECT table_name FROM information_schema.tables
    WHERE table_schema = 'public'
      AND table_name LIKE 'lead_%'
    ORDER BY table_name
  `);
  assert.deepEqual(tables.rows.map((row) => row.table_name), [
    "lead_duplicate_reviews",
    "lead_management_events",
    "lead_notes",
    "lead_relationships",
    "leads",
  ]);
  const followUp = await db.query(`
    SELECT data_type, is_nullable
    FROM information_schema.columns
    WHERE table_schema = 'public' AND table_name = 'leads'
      AND column_name = 'next_follow_up_at'
  `);
  assert.deepEqual(followUp.rows, [{ data_type: "timestamp with time zone", is_nullable: "YES" }]);
});

test("one Lead 360 query distinguishes all persisted source types", async () => {
  const rows = await run(buildLead360InteractionsQuery(primaryLeadId));
  assert.deepEqual(new Set(rows.map((row) => row.source_type)), new Set([
    "priority_registration",
    "property_buyer_profile",
    "buyer_tenant_inquiry",
    "seller_landlord_inquiry",
    "open_house_registration",
    "private_showing_registration",
  ]));
  assert.ok(rows.every((row) => row.details && typeof row.details === "object"));
});

test("shared email and phone detect a review candidate without collapsing identities", async () => {
  const identity = await run(buildLead360IdentityQuery(primaryLeadId));
  const shared = await run(buildLead360SharedContactsQuery(primaryLeadId));
  assert.equal(identity.length, 1);
  assert.equal(shared.length, 1);
  assert.equal(shared[0].id, sharedLeadId);
  assert.equal(shared[0].email_match, true);
  assert.equal(shared[0].phone_match, true);
  assert.equal(shared[0].review_decision, null);
  const count = await db.query("SELECT count(*)::int AS count FROM public.leads");
  assert.equal(count.rows[0].count, 2);
});

test("keep-separate review is symmetric and preserves both canonical leads", async () => {
  await db.query(`
    INSERT INTO public.lead_duplicate_reviews (
      lead_id, compared_lead_id, decision, decided_by
    ) VALUES ($1::uuid, $2::uuid, 'keep_separate', 'synthetic-admin')
  `, [primaryLeadId, sharedLeadId]);
  const shared = await run(buildLead360SharedContactsQuery(sharedLeadId));
  assert.equal(shared[0].review_decision, "keep_separate");
  assert.equal((await db.query("SELECT count(*)::int AS count FROM public.leads")).rows[0].count, 2);
});

test("relationship pair uniqueness prevents inverse duplicates", async () => {
  await db.query(`
    INSERT INTO public.lead_relationships (
      lead_id, related_lead_id, relationship_type, created_by
    ) VALUES ($1::uuid, $2::uuid, 'family', 'synthetic-admin')
  `, [primaryLeadId, sharedLeadId]);
  await assert.rejects(db.query(`
    INSERT INTO public.lead_relationships (
      lead_id, related_lead_id, relationship_type, created_by
    ) VALUES ($1::uuid, $2::uuid, 'co_buyer', 'synthetic-admin')
  `, [sharedLeadId, primaryLeadId]));
  await db.query(`
    INSERT INTO public.lead_relationships (
      lead_id, related_lead_id, relationship_type, created_by
    ) VALUES ($1::uuid, $2::uuid, 'co_buyer', 'synthetic-admin')
    ON CONFLICT (
      LEAST(lead_id, related_lead_id),
      GREATEST(lead_id, related_lead_id)
    ) DO UPDATE SET
      relationship_type = EXCLUDED.relationship_type,
      updated_at = now()
  `, [sharedLeadId, primaryLeadId]);
  const relationships = await run(buildLead360RelationshipsQuery(sharedLeadId));
  assert.equal(relationships.length, 1);
  assert.equal(relationships[0].related_lead_id, primaryLeadId);
  assert.equal(relationships[0].relationship_type, "co_buyer");
});

test("notes, management timeline, and email queue status are independently queryable", async () => {
  const operationKey = randomUUID();
  await db.query(`
    INSERT INTO public.lead_notes (lead_id, body, author_username, idempotency_key)
    VALUES ($1::uuid, 'Nota sintética', 'synthetic-admin', $2::uuid)
  `, [primaryLeadId, randomUUID()]);
  await db.query(`
    INSERT INTO public.lead_management_events (
      lead_id, event_type, event_data, actor_username, idempotency_key
    ) VALUES ($1::uuid, 'status_changed', '{"previousStatus":"new","newStatus":"active"}',
      'synthetic-admin', $2::uuid)
  `, [primaryLeadId, operationKey]);
  assert.equal((await run(buildLead360NotesQuery(primaryLeadId))).length, 1);
  assert.equal((await run(buildLead360ManagementEventsQuery(primaryLeadId))).length, 1);
  const email = await run(buildLead360EmailSummaryQuery(primaryLeadId));
  assert.deepEqual(email.map((row) => [row.status, row.count]), [["sent", 1]]);
});

test("admin UI enables details, requires auth, and routes duplicate review safely", () => {
  assert.match(directorySource, /`\/admin\/leads\/\$\{item\.id\}`/);
  assert.match(directorySource, /`\/admin\/leads\/casos\/\$\{item\.id\}`/);
  assert.match(pageSource, /if \(!username\) redirect\("\/admin\/login"\)/);
  assert.match(pageSource, /Contacto compartido con otra persona/);
  assert.match(pageSource, /Mantener separadas/);
  assert.match(pageSource, /Confirmar que es la misma persona/);
  assert.match(pageSource, /\/fusionar\/\$\{contact\.id\}/);
  assert.match(actionsSource, /await sql\.begin/);
  assert.doesNotMatch(actionsSource, /console\.(log|error)/);
});

test("Lead 360 uses responsive grids and does not introduce fixed-width containers", () => {
  assert.match(pageSource, /xl:grid-cols-\[minmax\(0,1\.5fr\)_minmax\(320px,0\.75fr\)\]/);
  assert.match(pageSource, /min-w-0/);
  assert.doesNotMatch(pageSource, /w-\[[4-9][0-9]{2}px\]/);
});

test("rollback refuses to discard populated Lead 360 data", async () => {
  await assert.rejects(db.exec(lead360RollbackSql), /requires all Lead 360 data to be empty/);
  await db.exec("ROLLBACK");
  assert.equal((await db.query("SELECT count(*)::int AS count FROM public.leads")).rows[0].count, 2);
});
