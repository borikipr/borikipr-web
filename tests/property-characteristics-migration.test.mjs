import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import { PGlite } from "@electric-sql/pglite";

const readMigration = (name) => readFile(new URL(`../db/migrations/${name}.sql`, import.meta.url), "utf8");
const commercial = await readMigration("0061_allow_commercial_property_type");
const forward = await readMigration("0062_add_property_characteristics");
const rollback = await readMigration("0062_add_property_characteristics.rollback");
const counts = ["habitaciones_confirmadas", "banos_confirmados", "estacionamientos_confirmados"];
const areas = ["area_construccion", "area_terreno"];
const names = ["caracteristicas_revisadas", ...counts, ...areas.flatMap((area) =>
  [`${area}_valor`, `${area}_unidad`, `${area}_aproximada`])];
const checks = ["propiedades_recuentos_confirmados_check", "propiedades_area_construccion_check", "propiedades_area_terreno_check"];
const db = new PGlite();

try {
  await db.exec(`
    CREATE TABLE public.propiedades (
      id integer PRIMARY KEY,
      slug text NOT NULL UNIQUE,
      descripcion text NOT NULL,
      tipo_propiedad text NOT NULL,
      tipo_negocio text NOT NULL CHECK (tipo_negocio IN ('venta', 'renta')),
      estado text NOT NULL CHECK (estado IN ('disponible','coming_soon','bajo_contrato','vendida','rentada')),
      habitaciones integer NOT NULL DEFAULT 0,
      banos integer NOT NULL DEFAULT 0,
      estacionamientos integer NOT NULL DEFAULT 0,
      metros_cuadrados integer NOT NULL DEFAULT 0,
      configuracion_formulario jsonb DEFAULT '{}',
      CONSTRAINT propiedades_tipo_propiedad_check CHECK (tipo_propiedad IN ('Casa','Apartamento','Condominio','Terreno'))
    );
    CREATE TABLE public.propiedad_imagenes (propiedad_id integer REFERENCES propiedades(id), url text);
    INSERT INTO propiedades VALUES
      (1, 'casa', 'Casa histórica', 'Casa', 'venta', 'vendida', 2, 1, 2, 149, '{"fixture":true}'),
      (2, 'terreno', 'Aproximadamente 21 cuerdas', 'Terreno', 'venta', 'disponible', 0, 0, 0, 0, '{}');
    INSERT INTO propiedad_imagenes VALUES (1, 'fixture.jpg');
  `);
  await db.exec(commercial);

  const rows = async (sql, params) => (await db.query(sql, params)).rows;
  const columns = () => rows(`
    SELECT column_name, data_type, is_nullable, column_default, numeric_precision, numeric_scale
    FROM information_schema.columns WHERE table_schema='public' AND table_name='propiedades' ORDER BY ordinal_position
  `);
  const constraints = () => rows(`
    SELECT conname, pg_get_constraintdef(oid) AS definition, convalidated
    FROM pg_constraint WHERE conrelid='public.propiedades'::regclass ORDER BY conname
  `);
  const legacy = () => rows("SELECT to_jsonb(p) - $1::text[] AS row FROM propiedades p WHERE id < 3 ORDER BY id", [names]);
  const images = () => rows("SELECT * FROM propiedad_imagenes ORDER BY propiedad_id");
  const original = { columns: await columns(), constraints: await constraints(), legacy: await legacy(), images: await images() };
  const boolean = (name) => name === "caracteristicas_revisadas" || name.endsWith("_aproximada");
  const initial = Object.fromEntries(names.map((name) => [name, boolean(name) ? false : null]));
  const snapshot = async () => ({
    columns: await columns(), constraints: await constraints(), properties: await rows("SELECT * FROM propiedades ORDER BY id"), images: await images(),
  });

  await db.exec(forward);
  const expandedColumns = await columns();
  assert.deepEqual(expandedColumns.slice(0, original.columns.length), original.columns);
  assert.deepEqual(expandedColumns.slice(original.columns.length), names.map((name) => {
    const numeric = name.endsWith("_valor");
    const integer = counts.includes(name);
    return {
      column_name: name, data_type: boolean(name) ? "boolean" : numeric ? "numeric" : integer ? "integer" : "text",
      is_nullable: boolean(name) ? "NO" : "YES", column_default: boolean(name) ? "false" : null,
      numeric_precision: numeric ? 14 : integer ? 32 : null, numeric_scale: numeric ? 4 : integer ? 0 : null,
    };
  }));
  const expandedChecks = await constraints();
  assert.deepEqual(expandedChecks.filter(({ conname }) => checks.includes(conname)).map(({ convalidated }) => convalidated), [true, true, true]);
  // PostgreSQL 18 records column NOT NULL declarations in pg_constraint.
  const columnNotNulls = original.constraints.some(({ definition }) => definition.startsWith("NOT NULL "))
    ? names.filter(boolean).map((name) => ({
      conname: `propiedades_${name}_not_null`, definition: `NOT NULL ${name}`, convalidated: true,
    }))
    : [];
  const otherConstraints = expandedChecks.filter(({ conname }) => !checks.includes(conname));
  assert.deepEqual(otherConstraints, [...original.constraints, ...columnNotNulls]
    .sort((first, second) => first.conname.localeCompare(second.conname, "en")));
  assert.deepEqual(await legacy(), original.legacy);
  assert.deepEqual(await images(), original.images);
  assert.deepEqual(await rows(`SELECT ${names.join(",")} FROM propiedades ORDER BY id`), [initial, initial]);

  const insert = (type, transaction = "venta", status = "disponible") => db.query(
    "INSERT INTO propiedades (id, slug, descripcion, tipo_propiedad, tipo_negocio, estado) VALUES (3, 'fixture', 'Fixture', $1, $2, $3)",
    [type, transaction, status],
  );
  for (const type of ["Casa", "Apartamento", "Condominio", "Terreno", "Comercial"]) {
    await insert(type);
    assert.deepEqual(await rows(`SELECT ${names.join(",")} FROM propiedades WHERE id=3`), [initial]);
    await db.exec("UPDATE propiedades SET habitaciones=1, metros_cuadrados=25, estado='bajo_contrato' WHERE id=3");
    assert.deepEqual(await rows(`SELECT ${names.join(",")} FROM propiedades WHERE id=3`), [initial]);
    await db.exec("DELETE FROM propiedades WHERE id=3");
  }
  await assert.rejects(insert("Industrial"), { constraint: "propiedades_tipo_propiedad_check" });
  await assert.rejects(insert("Comercial", "invalid"), { constraint: "propiedades_tipo_negocio_check" });
  await assert.rejects(insert("Comercial", "venta", "invalid"), { constraint: "propiedades_estado_check" });
  await insert("Comercial");
  const set = (assignments) => db.exec(`UPDATE propiedades SET ${assignments} WHERE id=3`);
  for (const name of counts) {
    await set(`${name}=0`);
    assert.deepEqual(await rows(`SELECT ${name} FROM propiedades WHERE id=3`), [{ [name]: 0 }]);
    await set(`${name}=2147483647`);
    await assert.rejects(set(`${name}=-1`), { constraint: checks[0] });
    await assert.rejects(set(`${name}=2147483648`), { code: "22003" });
    await set(`${name}=NULL`);
  }
  for (const [area, unit, value, approximate] of [
    [areas[0], "ft2", "1500", false], [areas[0], "m2", "139.35", false],
    [areas[0], "m2", "0.0001", true], [areas[1], "m2", "850", false],
    [areas[1], "cuerda", "2.5", false], [areas[1], "cuerda", "21", true],
    [areas[1], "ft2", "9999999999.9999", true],
  ]) {
    await set(`${area}_valor=${value}, ${area}_unidad='${unit}', ${area}_aproximada=${approximate}`);
    assert.deepEqual(await rows(`SELECT trim_scale(${area}_valor)::text AS value,
      ${area}_unidad AS unit, ${area}_aproximada AS approximate FROM propiedades WHERE id=3`), [{ value, unit, approximate }]);
    await set(`${area}_valor=NULL, ${area}_unidad=NULL, ${area}_aproximada=false`);
  }
  for (const [i, area] of areas.entries()) {
    for (const assignments of [
      `${area}_valor=0,${area}_unidad='m2'`, `${area}_valor=-1,${area}_unidad='m2'`,
      `${area}_valor=1,${area}_unidad='ha'`, `${area}_valor=1`,
      `${area}_unidad='m2'`, `${area}_aproximada=true`, `${area}_valor='NaN',${area}_unidad='m2'`,
    ]) await assert.rejects(set(assignments), { constraint: checks[i + 1] });
    for (const value of ["'Infinity'", "'-Infinity'", "10000000000", "9999999999.99995"]) {
      await assert.rejects(set(`${area}_valor=${value},${area}_unidad='m2'`), { code: "22003" });
    }
  }
  await assert.rejects(set("area_construccion_valor=1,area_construccion_unidad='cuerda'"), { constraint: checks[1] });
  await set("area_terreno_valor=1.23456, area_terreno_unidad='m2'");
  assert.equal((await rows("SELECT area_terreno_valor::text AS value FROM propiedades WHERE id=3"))[0].value, "1.2346");

  assert.match(rollback, /LOCK TABLE public\.propiedades IN ACCESS EXCLUSIVE MODE;\s*DO/);
  for (const assignments of [
    "caracteristicas_revisadas=true",
    ...counts.flatMap((name) => [`${name}=0`, `${name}=2`]),
    ...areas.map((area) => `${area}_valor=12.3456, ${area}_unidad='m2', ${area}_aproximada=true`),
  ]) {
    await db.exec("DELETE FROM propiedades WHERE id=3");
    await insert("Comercial");
    await set(assignments);
    const before = await snapshot();
    await assert.rejects(db.exec(rollback), /0062 rollback blocked/);
    await db.exec("ROLLBACK");
    assert.deepEqual(await snapshot(), before);
  }

  await db.exec("DELETE FROM propiedades WHERE id=3");
  await insert("Comercial");
  await db.exec(rollback);
  assert.deepEqual(await columns(), original.columns);
  assert.deepEqual(await constraints(), original.constraints);
  assert.deepEqual(await legacy(), original.legacy);
  assert.deepEqual(await images(), original.images);
  assert.deepEqual(await rows("SELECT tipo_propiedad FROM propiedades WHERE id=3"), [{ tipo_propiedad: "Comercial" }]);
  console.log("Validated 0062 forward, property compatibility, measurement constraints and guarded rollback.");
} finally {
  await db.close();
}
