import assert from "node:assert/strict";
import test from "node:test";
import {
  formatPropertyMeasurement, getCompactPropertyArea, getPropertyCharacteristicMetadata,
  getPublicCharacteristicFacts, parsePropertyCountFilter, resolvePublicCharacteristics,
} from "../lib/property-characteristics.ts";
import { filtrarPropiedades } from "../lib/propiedades.ts";

const historical = {
  caracteristicas_revisadas: false, habitaciones: 0, banos: 0, estacionamientos: 0, metros_cuadrados: 800,
  habitaciones_confirmadas: null, banos_confirmados: null, estacionamientos_confirmados: null,
  area_construccion_valor: null, area_construccion_unidad: null, area_construccion_aproximada: false,
  area_terreno_valor: null, area_terreno_unidad: null, area_terreno_aproximada: false,
};
const empty = resolvePublicCharacteristics("Terreno", historical);
const reviewed = { ...historical, caracteristicas_revisadas: true };

test("public values distinguish historical positives, unknowns, explicit zero and applicability for five types", () => {
  assert.deepEqual(getPublicCharacteristicFacts(empty, "es-PR"), []);
  for (const type of ["Casa", "Apartamento", "Condominio", "Terreno", "Comercial"]) {
    const bedroomsApply = !["Terreno", "Comercial"].includes(type);
    const old = resolvePublicCharacteristics(type, { ...historical, habitaciones: 2, banos: 1, estacionamientos: 2 });
    assert.deepEqual([old.bedrooms, old.bathrooms, old.parking], [bedroomsApply ? 2 : null, 1, 2]);
    const current = resolvePublicCharacteristics(type, {
      ...reviewed, habitaciones: 7, banos: 7, estacionamientos: 7,
      habitaciones_confirmadas: 0, banos_confirmados: 0, estacionamientos_confirmados: 0,
    });
    assert.deepEqual([current.bedrooms, current.bathrooms, current.parking], [bedroomsApply ? 0 : null, 0, 0]);
    const cleared = resolvePublicCharacteristics(type, {
      ...reviewed, habitaciones: 7, banos: 7, estacionamientos: 7,
    });
    assert.deepEqual(cleared, empty);
  }
});

test("measurements preserve Spanish and English units, number precision and approximation", () => {
  for (const locale of ["es-PR", "en-US"]) {
    const approximate = locale === "es-PR" ? "Aprox." : "Approx.";
    for (const [value, unit, expected] of [
      ["1.0000", "cuerda", "1 cuerda"], [2.5, "cuerda", "2.5 cuerdas"], ["21", "cuerda", "21 cuerdas"],
      ["139.3500", "m2", "139.35 m²"], ["1500", "ft2", "1,500 ft²"], ["139.3501", "m2", "139.3501 m²"],
      ["9999999999.9999", "ft2", "9,999,999,999.9999 ft²"],
    ]) {
      assert.equal(formatPropertyMeasurement({ value, unit, approximate: false }, locale), expected);
      assert.equal(formatPropertyMeasurement({ value, unit, approximate: true }, locale), `${approximate} ${expected}`);
    }
    assert.equal(formatPropertyMeasurement({ value: null, unit: null, approximate: false }, locale), null);
  }
  const both = resolvePublicCharacteristics("Terreno", {
    ...reviewed, area_construccion_valor: 850, area_construccion_unidad: "ft2",
    area_terreno_valor: "21", area_terreno_unidad: "cuerda", area_terreno_aproximada: true, banos_confirmados: 1,
  });
  assert.equal(getCompactPropertyArea("Terreno", both, "es-PR")?.value, "Aprox. 21 cuerdas");
  assert.equal(getCompactPropertyArea("Casa", both, "en-US")?.value, "850 ft²");
  assert.equal(getCompactPropertyArea("Comercial", { ...both, construction: empty.construction }, "en-US")?.label, "Land area");
  assert.equal(getCompactPropertyArea("Terreno", empty, "es-PR"), null);
  assert.deepEqual(getPublicCharacteristicFacts(both, "en-US").map((fact) => fact.label), ["Bathrooms", "Construction area", "Land area"]);
});

test("JSON-LD includes a known construction area only and keeps applicable confirmed zeros", () => {
  assert.deepEqual(JSON.parse(JSON.stringify(getPropertyCharacteristicMetadata(empty))), {});
  const values = resolvePublicCharacteristics("Casa", {
    ...reviewed, habitaciones_confirmadas: 0, banos_confirmados: 0,
    area_construccion_valor: "139.3500", area_construccion_unidad: "m2",
    area_terreno_valor: 500, area_terreno_unidad: "m2",
  });
  assert.deepEqual(getPropertyCharacteristicMetadata(values), {
    numberOfBedrooms: 0, numberOfBathroomsTotal: 0,
    floorSize: { "@type": "QuantitativeValue", value: 139.35, unitCode: "MTK" },
  });
  assert.equal(getPropertyCharacteristicMetadata({
    ...values, construction: { value: "1500", unit: "ft2", approximate: false },
  }).floorSize?.unitCode, "FTK");
  assert.equal(getPropertyCharacteristicMetadata({ ...values, construction: empty.construction }).floorSize, undefined);
});

test("in-memory minimum filters ignore unknowns and do not match non-applicable bedrooms", () => {
  assert.equal(parsePropertyCountFilter("0"), 0);
  assert.equal(parsePropertyCountFilter("2+"), 2);
  assert.equal(parsePropertyCountFilter(" "), null);
  assert.equal(parsePropertyCountFilter("-1"), null);
  const listings = [
    ["legacy", "Casa", { ...historical, habitaciones: 2, banos: 1 }],
    ["cleared", "Casa", { ...reviewed, habitaciones: 8, banos: 9 }],
    ["known-zero", "Apartamento", { ...reviewed, habitaciones_confirmadas: 0, banos_confirmados: 0 }],
    ["land", "Terreno", { ...reviewed, habitaciones_confirmadas: 5, banos_confirmados: 2 }],
    ["commercial", "Comercial", { ...historical, habitaciones: 6, banos: 1 }],
  ].map(([id, tipoPropiedad, row]) => ({
    id, tipoPropiedad, characteristics: resolvePublicCharacteristics(tipoPropiedad, row),
    titulo: id, descripcion: "", municipio: "Ponce", precio: 1, tipoNegocio: "venta",
  }));
  const filters = { q: "", tipoNegocio: "", municipio: "", tipoPropiedad: [], precioMin: "", precioMax: "", habitaciones: "", banos: "", orden: "" };
  const ids = (change) => filtrarPropiedades(listings, { ...filters, ...change }).map(({ id }) => id);
  assert.deepEqual(ids({ habitaciones: "0" }), ["legacy", "known-zero"]);
  assert.deepEqual(ids({ habitaciones: "2+" }), ["legacy"]);
  assert.deepEqual(ids({ banos: "0" }), ["legacy", "known-zero", "land", "commercial"]);
  assert.deepEqual(ids({ banos: "1+" }), ["legacy", "land", "commercial"]);
});
