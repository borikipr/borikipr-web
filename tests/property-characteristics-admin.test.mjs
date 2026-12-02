import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { PGlite } from "@electric-sql/pglite";
import {
  bedroomsApply, getEditableCharacteristics, propertyTypes, validatePropertyCharacteristics,
} from "../lib/property-characteristics.ts";
import {
  propertyCharacteristicsWritesEnabled, verifyPropertyEditVersion, writePropertyCharacteristics,
} from "../lib/admin/property-characteristics-write.ts";

function form(type, values = {}) {
  const data = new FormData();
  if (bedroomsApply(type)) data.set("habitaciones_confirmadas", "");
  for (const name of [
    "banos_confirmados", "estacionamientos_confirmados",
    "area_construccion_valor", "area_construccion_unidad", "area_terreno_valor", "area_terreno_unidad",
  ]) data.set(name, "");
  for (const [name, value] of Object.entries(values)) data.set(name, value);
  return data;
}

test("optional counts distinguish empty and explicit zero for all types", () => {
  for (const type of propertyTypes) {
    const empty = validatePropertyCharacteristics(form(type), type);
    assert.equal(empty.bedrooms, null);
    assert.equal(empty.bathrooms, null);
    assert.equal(empty.parking, null);
    const values = validatePropertyCharacteristics(form(type, {
      banos_confirmados: "1", estacionamientos_confirmados: "0",
      ...(bedroomsApply(type) ? { habitaciones_confirmadas: "0" } : {}),
    }), type);
    assert.equal(values.bedrooms, bedroomsApply(type) ? 0 : null);
    assert.equal(values.bathrooms, 1);
    assert.equal(values.parking, 0);
  }
});

test("server rejects inapplicable, missing, duplicate and malformed values", () => {
  for (const raw of ["-1", "1.2", "2147483648", "NaN", "Infinity"]) {
    assert.throws(() => validatePropertyCharacteristics(form("Casa", { banos_confirmados: raw }), "Casa"), /Baños/);
  }
  for (const raw of ["0", "-0.5", "1.23456", "NaN", "Infinity", "10000000000", "1e2"]) {
    assert.throws(() => validatePropertyCharacteristics(form("Casa", {
      area_terreno_valor: raw, area_terreno_unidad: "m2",
    }), "Casa"), /Área de terreno/);
  }
  for (const [value, unit, flag] of [["5", "cuerda"], ["5", "ha"], ["5", ""], ["", "ft2"], ["", "", "on"], ["5", "m2", "true"]]) {
    assert.throws(() => validatePropertyCharacteristics(form("Casa", {
      area_construccion_valor: value, area_construccion_unidad: unit,
      ...(flag ? { area_construccion_aproximada: flag } : {}),
    }), "Casa"));
  }
  assert.throws(() => validatePropertyCharacteristics(form("Terreno", { habitaciones_confirmadas: "0" }), "Terreno"), /no corresponden/);
  const data = form("Casa");
  data.delete("estacionamientos_confirmados");
  assert.throws(() => validatePropertyCharacteristics(data, "Casa"), /Recarga/);
  data.append("estacionamientos_confirmados", "");
  data.append("estacionamientos_confirmados", "0");
  assert.throws(() => validatePropertyCharacteristics(data, "Casa"), /Recarga/);
});

test("measurements preserve units, decimal precision and approximation", () => {
  for (const unit of ["m2", "ft2", "cuerda"]) {
    const values = validatePropertyCharacteristics(form("Terreno", {
      area_construccion_valor: "139.3501", area_construccion_unidad: "m2",
      area_terreno_valor: "2,5001", area_terreno_unidad: unit, area_terreno_aproximada: "on",
    }), "Terreno");
    assert.deepEqual(values.construction, { value: "139.3501", unit: "m2", approximate: false });
    assert.deepEqual(values.land, { value: "2.5001", unit, approximate: true });
  }
});

test("writes are allowed in the local adapter or explicitly activated production only", () => {
  const local = {
    ALLOW_ISOLATED_DATABASE: "true", DATABASE_URL: "postgresql://local@127.0.0.1/property_fixture",
    SIGNING_ISOLATED_DATABASE_DIR: "disposable",
  };
  assert.equal(propertyCharacteristicsWritesEnabled(local), true);
  for (const override of [
    { VERCEL_ENV: "preview" }, { VERCEL_TARGET_ENV: "production" }, { VERCEL: "1" },
    { DATABASE_URL: "postgresql://local@remote.example/property_fixture" },
    { DATABASE_URL: "postgresql://local@localhost/neondb" },
    { ALLOW_ISOLATED_DATABASE: "false" }, { SIGNING_ISOLATED_DATABASE_DIR: "" },
  ]) assert.equal(propertyCharacteristicsWritesEnabled({ ...local, ...override }), false);
  const production = {
    VERCEL: "1", VERCEL_ENV: "production", VERCEL_TARGET_ENV: "production", VERCEL_GIT_COMMIT_REF: "main",
    PROPERTY_CHARACTERISTICS_WRITES: "enabled", PROPERTY_CHARACTERISTICS_WRITER_HOST: "ep-fixture.us-east-2.aws.neon.tech",
    PROPERTY_CHARACTERISTICS_WRITER_ROLE: "fixture_role",
    DATABASE_URL: "postgresql://fixture_role:fixture@ep-fixture.us-east-2.aws.neon.tech/neondb",
  };
  assert.equal(propertyCharacteristicsWritesEnabled(production), true);
  for (const override of [
    { PROPERTY_CHARACTERISTICS_WRITES: undefined }, { PROPERTY_CHARACTERISTICS_WRITER_HOST: undefined },
    { PROPERTY_CHARACTERISTICS_WRITER_ROLE: undefined }, { DATABASE_URL: "malformed" },
    { VERCEL_ENV: "preview" }, { VERCEL_TARGET_ENV: "preview" }, { VERCEL_GIT_COMMIT_REF: "other" },
    { VERCEL: undefined }, { ALLOW_ISOLATED_DATABASE: "true" }, { SIGNING_ISOLATED_DATABASE_DIR: "fixture" },
    { DATABASE_URL: production.DATABASE_URL.replace("fixture_role", "obsolete_role") },
    { DATABASE_URL: production.DATABASE_URL.replace("ep-fixture", "ep-other") },
    { DATABASE_URL: production.DATABASE_URL.replace("/neondb", "/other") },
    { DATABASE_URL: production.DATABASE_URL + "?host=other.example" },
  ]) assert.equal(propertyCharacteristicsWritesEnabled({ ...production, ...override }), false);
});

test("0062 persistence with preserved legacy data, type round trips and stale edit detection", async () => {
  const db = new PGlite();
  const id = "10000000-0000-4000-8000-000000000001";
  const fresh = "10000000-0000-4000-8000-000000000002";
  try {
    await db.exec(`
      CREATE TABLE propiedades (
        id uuid PRIMARY KEY, tipo_propiedad text NOT NULL,
        habitaciones integer NOT NULL DEFAULT 0, banos integer NOT NULL DEFAULT 0,
        estacionamientos integer NOT NULL DEFAULT 0, metros_cuadrados integer NOT NULL DEFAULT 0,
        precio int NOT NULL DEFAULT 100, configuracion_formulario jsonb DEFAULT '{"fixture":true}'
      );
      INSERT INTO propiedades VALUES ('${id}','Casa',2,1,0,149,100,'{"fixture":true}');
    `);
    await db.exec(await readFile(new URL("../db/migrations/0062_add_property_characteristics.sql", import.meta.url), "utf8"));
    const get = async (executor, key = id, lock = "") => (await executor.query(
      `SELECT *, xmin::text AS version FROM propiedades WHERE id=$1::uuid ${lock}`, [key],
    )).rows[0];
    const save = (type, data, version) => db.transaction(async (transaction) => {
      const row = await get(transaction, id, "FOR UPDATE");
      if (version) {
        data.set("property_edit_version", version);
        verifyPropertyEditVersion(data, row.version);
      }
      const values = validatePropertyCharacteristics(data, type, row);
      await transaction.query("UPDATE propiedades SET tipo_propiedad=$2 WHERE id=$1::uuid", [id, type]);
      if (values) await writePropertyCharacteristics({ unsafe: transaction.query.bind(transaction) }, id, values);
    });
    let row = await get(db);
    assert.equal(getEditableCharacteristics(row).bedrooms, 2);
    assert.equal(getEditableCharacteristics(row).parking, null);
    assert.equal(getEditableCharacteristics(row).construction.value, null);
    assert.throws(() => validatePropertyCharacteristics(form("Casa"), "Casa", row), /Confirma la revisión/);
    await assert.rejects(save("Terreno", new FormData()), /Confirma el cambio/);
    const hideLegacy = new FormData();
    hideLegacy.set("confirmar_cambio_caracteristicas", "Terreno");
    await save("Terreno", hideLegacy);
    row = await get(db);
    assert.equal(row.caracteristicas_revisadas, false);
    assert.equal(row.habitaciones, 2);
    assert.equal(row.habitaciones_confirmadas, null);

    const restore = form("Casa", {
      confirmar_cambio_caracteristicas: "Casa", confirmar_revision_caracteristicas: "on",
      habitaciones_confirmadas: "2", estacionamientos_confirmados: "0",
      area_terreno_valor: "21", area_terreno_unidad: "cuerda", area_terreno_aproximada: "on",
    });
    const staleVersion = row.version;
    await save("Casa", restore, staleVersion);
    row = await get(db);
    assert.equal(row.caracteristicas_revisadas, true);
    assert.equal(row.estacionamientos_confirmados, 0);
    assert.equal(row.metros_cuadrados, 149);
    assert.equal(row.area_terreno_valor, "21.0000");
    assert.deepEqual(row.configuracion_formulario, { fixture: true });
    await assert.rejects(save("Casa", form("Casa"), staleVersion), /Otra edición/);

    await assert.rejects(save("Comercial", form("Comercial")), /Confirma el cambio/);
    await save("Comercial", form("Comercial", { confirmar_cambio_caracteristicas: "Comercial" }));
    row = await get(db);
    assert.equal(row.habitaciones_confirmadas, 2);
    assert.equal(row.area_terreno_valor, null);
    assert.equal(row.area_terreno_unidad, null);
    assert.equal(row.area_terreno_aproximada, false);
    await assert.rejects(save("Apartamento", form("Apartamento")), /Confirma el cambio/);
    await save("Apartamento", form("Apartamento", { confirmar_cambio_caracteristicas: "Apartamento" }));
    row = await get(db);
    assert.equal(row.habitaciones_confirmadas, null);
    assert.equal(row.habitaciones, 2);
    assert.equal(getEditableCharacteristics(row).bedrooms, null);

    await db.transaction(async (transaction) => {
      await transaction.query("INSERT INTO propiedades (id, tipo_propiedad) VALUES ($1::uuid,'Apartamento')", [fresh]);
      await writePropertyCharacteristics({ unsafe: transaction.query.bind(transaction) }, fresh,
        validatePropertyCharacteristics(form("Apartamento", { habitaciones_confirmadas: "0" }), "Apartamento"));
    });
    assert.equal((await get(db, fresh)).caracteristicas_revisadas, true);
    assert.equal(getEditableCharacteristics(await get(db, fresh)).bedrooms, 0);
  } finally {
    await db.close();
  }
});
