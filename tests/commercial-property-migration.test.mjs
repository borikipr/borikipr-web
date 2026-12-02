import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

const basename = "0061_allow_commercial_property_type";
const forward = await readFile(new URL(`../db/migrations/${basename}.sql`, import.meta.url), "utf8");
const rollback = await readFile(new URL(`../db/migrations/${basename}.rollback.sql`, import.meta.url), "utf8");
const formerDefinition = "CHECK ((tipo_propiedad = ANY (ARRAY['Casa'::text, 'Apartamento'::text, 'Condominio'::text, 'Terreno'::text])))";
const db = new PGlite();

try {
  await db.exec(`
    CREATE TABLE public.propiedades (
      id integer PRIMARY KEY,
      slug text NOT NULL UNIQUE,
      tipo_propiedad text NOT NULL,
      tipo_negocio text NOT NULL CHECK (tipo_negocio IN ('venta', 'renta')),
      estado text NOT NULL CHECK (estado IN ('disponible', 'coming_soon', 'bajo_contrato', 'vendida', 'rentada')),
      habitaciones integer NOT NULL DEFAULT 0,
      banos integer NOT NULL DEFAULT 0,
      estacionamientos integer NOT NULL DEFAULT 0,
      metros_cuadrados integer NOT NULL DEFAULT 0,
      configuracion_formulario jsonb DEFAULT '{}',
      CONSTRAINT propiedades_tipo_propiedad_check ${formerDefinition}
    );
    CREATE TABLE propiedad_imagenes (propiedad_id integer REFERENCES propiedades(id), referencia text);
    INSERT INTO propiedades VALUES
      (1, 'casa', 'Casa', 'venta', 'vendida', 2, 1, 2, 0, '{"fixture":true}'),
      (2, 'terreno', 'Terreno', 'venta', 'disponible', 0, 0, 0, 0, '{}');
    INSERT INTO propiedad_imagenes VALUES (1, 'fixture.jpg');
  `);

  async function inventory() {
    const properties = await db.query("SELECT * FROM propiedades WHERE id <= 2 ORDER BY id");
    const images = await db.query("SELECT * FROM propiedad_imagenes ORDER BY propiedad_id");
    return { properties: properties.rows, images: images.rows };
  }

  async function constraints() {
    return (await db.query(`
      SELECT conname, pg_get_constraintdef(oid) AS definition, convalidated
      FROM pg_constraint WHERE conrelid = 'public.propiedades'::regclass ORDER BY conname
    `)).rows;
  }

  const isTypeConstraint = (row) => row.conname === "propiedades_tipo_propiedad_check";
  const originalConstraints = await constraints();
  const originalInventory = await inventory();
  assert.equal(originalConstraints.find(isTypeConstraint).definition, formerDefinition);
  const insert = (type, transaction = "renta", status = "disponible") => db.query(
    "INSERT INTO propiedades (id, slug, tipo_propiedad, tipo_negocio, estado) VALUES (3, 'fixture', $1, $2, $3)",
    [type, transaction, status],
  );
  await assert.rejects(insert("Comercial"), { code: "23514", constraint: "propiedades_tipo_propiedad_check" });

  await db.exec(forward);
  const expanded = await constraints();
  assert.equal(expanded.find(isTypeConstraint).convalidated, true);
  assert.deepEqual(expanded.filter((row) => !isTypeConstraint(row)), originalConstraints.filter((row) => !isTypeConstraint(row)));
  assert.deepEqual(await inventory(), originalInventory);
  for (const type of ["Casa", "Apartamento", "Condominio", "Terreno", "Comercial"]) {
    await insert(type);
    await db.exec("DELETE FROM propiedades WHERE id = 3");
  }
  await assert.rejects(insert("Industrial"), { code: "23514", constraint: "propiedades_tipo_propiedad_check" });
  await assert.rejects(insert(null), { code: "23502", column: "tipo_propiedad" });
  await assert.rejects(insert("Comercial", "invalid"), { code: "23514", constraint: "propiedades_tipo_negocio_check" });
  await assert.rejects(insert("Comercial", "venta", "invalid"), { code: "23514", constraint: "propiedades_estado_check" });

  assert.match(rollback, /SET LOCAL lock_timeout = '5s';\s*--[^\n]+\s*LOCK TABLE public\.propiedades IN ACCESS EXCLUSIVE MODE;\s*DO/);
  await insert("Comercial");
  await assert.rejects(db.exec(rollback), /0061 rollback blocked/);
  await db.exec("ROLLBACK");
  assert.equal((await db.query("SELECT tipo_propiedad FROM propiedades WHERE id = 3")).rows[0].tipo_propiedad, "Comercial");
  assert.deepEqual(await constraints(), expanded);
  assert.deepEqual(await inventory(), originalInventory);

  await db.exec("DELETE FROM propiedades WHERE id = 3");
  await db.exec(rollback);
  assert.deepEqual(await constraints(), originalConstraints);
  assert.deepEqual(await inventory(), originalInventory);
  await assert.rejects(insert("Comercial"), { code: "23514", constraint: "propiedades_tipo_propiedad_check" });
  console.log("Validated 0061 forward, guarded rollback, exact restoration and preservation of property fixtures.");
} finally {
  await db.close();
}
