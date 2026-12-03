import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { setTimeout as pause } from "node:timers/promises";
import test from "node:test";
import postgres from "postgres";
import { lockPropertyForEdit, writePropertyCharacteristics } from "../lib/admin/property-characteristics-write.ts";
import { propertyTypes, validatePropertyCharacteristics } from "../lib/property-characteristics.ts";
import { exerciseSharedRuntimeWorkflows } from "./fixtures/property-runtime-workflows.mjs";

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
}, async (t) => {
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

    await t.test("cutover fences owner credentials and preserves operations with the new role", async (cutover) => {
      // These names and credentials are used only inside the disposable container.
      await adminA.unsafe(`
        CREATE ROLE legacy_owner LOGIN PASSWORD 'legacy_fixture';
        CREATE ROLE property_runtime LOGIN PASSWORD 'runtime_fixture' NOINHERIT;
        ALTER TABLE public.propiedades OWNER TO legacy_owner;
        CREATE TABLE public.propiedad_imagenes (
          id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
          propiedad_id uuid REFERENCES public.propiedades(id), url text NOT NULL
        );
        ALTER TABLE public.propiedad_imagenes OWNER TO legacy_owner;
        CREATE TABLE public.fixture_operations (
          id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
          propiedad_id uuid REFERENCES public.propiedades(id), state text NOT NULL
        );
        GRANT CONNECT ON DATABASE property_concurrency_test TO property_runtime;
        GRANT USAGE ON SCHEMA public TO property_runtime;
        GRANT SELECT ON public.propiedades, public.propiedad_imagenes TO property_runtime;
        GRANT UPDATE (estado) ON public.propiedades TO property_runtime;
        GRANT SELECT, INSERT, UPDATE, DELETE ON public.fixture_operations TO property_runtime;
        GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO property_runtime;
      `);
      const sessionUrl = (username, password) => {
        const target = new URL(connection);
        target.username = username;
        target.password = password;
        return target.href;
      };
      const legacyUrl = sessionUrl("legacy_owner", "legacy_fixture");
      const legacy = postgres(legacyUrl, options);
      const operator = postgres(legacyUrl, options);
      const runtime = postgres(sessionUrl("property_runtime", "runtime_fixture"), options);
      const rejectedLegacy = postgres(legacyUrl, options);
      const otherId = "20000000-0000-4000-8000-000000000012";
      const legacyWrites = [
        `INSERT INTO public.propiedades (id,tipo_propiedad,private_showing_token)
          VALUES ('${otherId}','Casa',replace(gen_random_uuid()::text || gen_random_uuid()::text,'-',''))`,
        `UPDATE public.propiedades SET habitaciones=8 WHERE id='${id}'`,
        `UPDATE public.propiedades SET tipo_propiedad='Comercial' WHERE id='${id}'`,
        `UPDATE public.propiedades SET precio=999 WHERE id='${id}'`,
        `INSERT INTO public.propiedad_imagenes (propiedad_id,url) VALUES ('${id}','fixture')`,
      ];
      try {
        // The replacement deployment can use a row lock for registration and
        // update operational status while the model-changing writes are fenced.
        await runtime.begin(async (tx) => {
          assert.equal((await tx`SELECT id FROM propiedades WHERE id=${id} FOR SHARE`).length, 1);
          await tx`INSERT INTO fixture_operations (propiedad_id,state) VALUES (${id}, 'queued')`;
          await tx`UPDATE propiedades SET estado='bajo_contrato' WHERE id=${id}`;
          await tx`UPDATE fixture_operations SET state='processed' WHERE propiedad_id=${id}`;
        });
        await exerciseSharedRuntimeWorkflows(cutover, adminA, sessionUrl("property_runtime", "runtime_fixture"), id);
        const [privileges] = await runtime`SELECT r.rolsuper, r.rolcreaterole, r.rolcreatedb, r.rolbypassrls, r.rolcanlogin,
          has_schema_privilege(current_user,'public','CREATE') AS schema_create,
          has_table_privilege(current_user,'public.propiedades','TRUNCATE') AS can_truncate,
          pg_has_role(current_user,'legacy_owner','MEMBER') AS inherits_owner
          FROM pg_roles r WHERE rolname=current_user`;
        assert.deepEqual(privileges, { rolsuper: false, rolcreaterole: false, rolcreatedb: false, rolbypassrls: false,
          rolcanlogin: true, schema_create: false, can_truncate: false, inherits_owner: false });
        for (const statement of legacyWrites) {
          await assert.rejects(runtime.unsafe(statement), { code: "42501" });
        }
        await assert.rejects(runtime`DELETE FROM propiedades WHERE id=${id}`, { code: "42501" });
        await assert.rejects(runtime`DELETE FROM propiedad_imagenes WHERE propiedad_id=${id}`, { code: "42501" });

        const [{ pid }] = await legacy`SELECT pg_backend_pid() AS pid`;
        const [{ pid: operatorPid }] = await operator`SELECT pg_backend_pid() AS pid`;
        assert.notEqual(pid, operatorPid);
        await assert.rejects(legacy.begin(async (tx) => {
          for (const statement of legacyWrites) await tx.unsafe(statement);
          throw new Error("rollback legacy rehearsal");
        }), /rollback legacy rehearsal/);
        // Changing the password blocks new logins, while an already-authenticated
        // session can still execute until the server connection is terminated.
        await adminA`ALTER ROLE legacy_owner PASSWORD 'retired_fixture'`;
        await assert.rejects(rejectedLegacy`SELECT 1`, { code: "28P01" });
        await legacy`SELECT id FROM propiedades WHERE id=${id} FOR UPDATE`;
        const inFlight = assert.rejects(legacy.begin(async (tx) => {
          await tx`UPDATE propiedades SET precio=321 WHERE id=${id}`;
          const [{ stopped }] = await operator`SELECT pg_terminate_backend(${pid}::int, 5000) AS stopped`;
          assert.equal(stopped, true);
          await tx`SELECT 1`;
        }), (error) => ["57P01", "CONNECTION_CLOSED", "28P01"].includes(error.code));
        await inFlight;
        assert.equal((await adminA`SELECT count(*)::int AS count FROM pg_stat_activity WHERE pid=${pid}`)[0].count, 0);
        assert.equal((await snapshot(adminA)).precio, 250);
        await assert.rejects(legacy`SELECT 1`, { code: "28P01" });

        await adminA.unsafe(`
          GRANT INSERT, UPDATE, DELETE ON public.propiedades, public.propiedad_imagenes TO property_runtime;
          REVOKE UPDATE (estado) ON public.propiedades FROM property_runtime;
        `);
        await runtime.begin(async (tx) => {
          for (const type of propertyTypes) {
            await tx`INSERT INTO propiedades (id,tipo_propiedad,caracteristicas_revisadas,private_showing_token)
                      VALUES (gen_random_uuid(),${type},true,replace(gen_random_uuid()::text || gen_random_uuid()::text,'-',''))`;
          }
          const version = (await snapshot(tx)).version;
          const locked = await lockPropertyForEdit(tx, id, editForm(version));
          await tx`UPDATE propiedades SET tipo_propiedad='Casa',precio=300 WHERE id=${id}`;
          await writePropertyCharacteristics(tx, id, {
            bedrooms: 0, bathrooms: null, parking: null,
            construction: { value: "1500", unit: "ft2", approximate: false },
            land: { value: "21", unit: "cuerda", approximate: true },
          });
          assert.equal(locked.metros_cuadrados, 149);
          await tx`INSERT INTO propiedad_imagenes (propiedad_id,url) VALUES (${id},'fixture')`;
          await tx`UPDATE propiedad_imagenes SET url='updated-fixture' WHERE propiedad_id=${id}`;
          await tx`DELETE FROM propiedad_imagenes WHERE propiedad_id=${id}`;
        });
        assert.equal((await runtime`SELECT count(DISTINCT tipo_propiedad)::int AS count FROM propiedades WHERE caracteristicas_revisadas`)[0].count, 5);
        const [retained] = await runtime`SELECT habitaciones_confirmadas, banos_confirmados, metros_cuadrados,
          area_construccion_valor, area_terreno_unidad FROM propiedades WHERE id=${id}`;
        assert.deepEqual(retained, {
          habitaciones_confirmadas: 0, banos_confirmados: null, metros_cuadrados: 149,
          area_construccion_valor: "1500.0000", area_terreno_unidad: "cuerda",
        });
        assert.equal((await runtime`SELECT state FROM fixture_operations`)[0].state, "processed");
      } finally {
        await Promise.all([legacy, operator, runtime, rejectedLegacy].map((db) => db.end({ timeout: 1 })));
      }
    });
  } finally {
    await Promise.all([adminA.end({ timeout: 1 }), adminB.end({ timeout: 1 })]);
  }
});
