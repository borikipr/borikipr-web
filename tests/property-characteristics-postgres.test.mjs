import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { setTimeout as pause } from "node:timers/promises";
import test from "node:test";
import postgres from "postgres";
import { lockPropertyForEdit, writePropertyCharacteristics } from "../lib/admin/property-characteristics-write.ts";
import { validatePropertyCharacteristics } from "../lib/property-characteristics.ts";

const connection = process.env.PROPERTY_CONCURRENCY_TEST_URL;
const id = "20000000-0000-4000-8000-000000000001";

function editForm(version, fields = {}) {
  const form = new FormData();
  form.set("property_edit_version", version);
  for (const [name, value] of Object.entries(fields)) form.set(name, value);
  return form;
}

test("PostgreSQL serializes property updates and rejects stale revisions", {
  skip: connection ? false : "Requires a dedicated disposable PostgreSQL instance.",
  timeout: 30_000,
}, async () => {
  const url = new URL(connection);
  assert.equal(url.hostname, "127.0.0.1");
  assert.equal(url.pathname, "/property_concurrency_test");
  assert.equal(url.username, "property_fixture");
  assert.equal(url.search, "");
  const options = { max: 1, prepare: false, connect_timeout: 5 };
  const adminA = postgres(connection, options);
  const adminB = postgres(connection, options);
  try {
    await adminA.unsafe(`
      CREATE TABLE public.propiedades (
        id uuid PRIMARY KEY, titulo text DEFAULT 'Fixture', descripcion text DEFAULT 'Fixture',
        origen_listado text DEFAULT 'propio', listing_responsible_user_id uuid,
        estado text DEFAULT 'disponible', precio int DEFAULT 100,
        tipo_propiedad text NOT NULL, habitaciones int NOT NULL DEFAULT 2, banos int NOT NULL DEFAULT 1,
        estacionamientos int NOT NULL DEFAULT 0, metros_cuadrados int NOT NULL DEFAULT 149,
        CONSTRAINT propiedades_tipo_propiedad_check CHECK (tipo_propiedad IN ('Casa','Apartamento','Condominio','Terreno'))
      );
    `);
    for (const migration of ["0061_allow_commercial_property_type", "0062_add_property_characteristics"]) {
      await adminA.unsafe(await readFile(new URL(`../db/migrations/${migration}.sql`, import.meta.url), "utf8"));
    }
    await adminA`INSERT INTO propiedades (id, tipo_propiedad) VALUES (${id}, 'Casa')`;
    const snapshot = async (db) => (await db`SELECT *, xmin::text AS version FROM propiedades WHERE id = ${id}`)[0];
    const [{ pid: pidA }] = await adminA`SELECT pg_backend_pid() AS pid`;
    const [{ pid: pidB }] = await adminB`SELECT pg_backend_pid() AS pid`;
    assert.notEqual(pidA, pidB);
    const unknown = { value: null, unit: null, approximate: false };

    for (const winner of [
      async (tx) => { await tx`UPDATE propiedades SET tipo_propiedad = 'Terreno' WHERE id = ${id}`; },
      async (tx) => {
        await writePropertyCharacteristics(tx, id, {
          bedrooms: null, bathrooms: null, parking: 0, construction: unknown,
          land: { value: "21", unit: "cuerda", approximate: true },
        });
      },
      async (tx) => { await tx`UPDATE propiedades SET precio = 250 WHERE id = ${id}`; },
    ]) {
      const a = await snapshot(adminA);
      const b = await snapshot(adminB);
      assert.equal(a.version, b.version);
      let rejected;
      await adminA.begin(async (txA) => {
        await lockPropertyForEdit(txA, id, editForm(a.version));
        await winner(txA);
        rejected = assert.rejects(adminB.begin(async (txB) => {
          await txB`SET LOCAL lock_timeout = '6s'`;
          await lockPropertyForEdit(txB, id, editForm(b.version));
          await txB`UPDATE propiedades SET tipo_propiedad = 'Comercial', precio = 900 WHERE id = ${id}`;
        }), /Otra edición cambió esta propiedad/);
        // Keep the first transaction open until PostgreSQL confirms that B is blocked by A.
        for (let i = 0; i < 100; i++) {
          const [{ waiting }] = await txA`SELECT ${pidA}::int = ANY(pg_blocking_pids(${pidB}::int)) AS waiting`;
          if (waiting) return;
          await pause(20);
        }
        assert.fail("The second connection never waited for the row lock");
      });
      await rejected;
      const result = await snapshot(adminA);
      assert.equal(result.tipo_propiedad, "Terreno");
      assert.notEqual(result.precio, 900);
      assert.notEqual(result.version, a.version);
    }

    const current = await snapshot(adminA);
    assert.equal(current.precio, 250);
    assert.equal(current.estacionamientos_confirmados, 0);
    assert.equal(current.area_terreno_valor, "21.0000");
    assert.equal(current.metros_cuadrados, 149);
    await assert.rejects(adminB.begin(async (tx) => {
      const form = editForm(current.version, {
        banos_confirmados: "", estacionamientos_confirmados: "-1",
        area_construccion_valor: "", area_construccion_unidad: "",
        area_terreno_valor: "21", area_terreno_unidad: "cuerda", area_terreno_aproximada: "on",
      });
      const locked = await lockPropertyForEdit(tx, id, form);
      await tx`UPDATE propiedades SET precio = 300 WHERE id = ${id}`;
      validatePropertyCharacteristics(form, "Terreno", locked);
    }), /estacionamientos/i);
    assert.deepEqual(await snapshot(adminA), current);
  } finally {
    await Promise.all([adminA.end({ timeout: 1 }), adminB.end({ timeout: 1 })]);
  }
});
