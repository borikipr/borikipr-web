import { propertyCharacteristicsCopy } from "../locales/property-characteristics";
import type { AppLocale } from "./i18n/locales";

export const propertyTypes = ["Casa", "Apartamento", "Condominio", "Terreno", "Comercial"] as const;
export type PropertyType = typeof propertyTypes[number];
export const isPropertyType = (value: string): value is PropertyType =>
  propertyTypes.some((type) => type === value);

export const constructionUnits = ["m2", "ft2"] as const;
export const landUnits = [...constructionUnits, "cuerda"] as const;
export type ConstructionUnit = typeof constructionUnits[number];
export type LandUnit = typeof landUnits[number];
export type Measurement<Unit extends LandUnit> = {
  value: string | null;
  unit: Unit | null;
  approximate: boolean;
};

export type PropertyCharacteristics = {
  bedrooms: number | null;
  bathrooms: number | null;
  parking: number | null;
  construction: Measurement<ConstructionUnit>;
  land: Measurement<LandUnit>;
};

export type StoredPropertyCharacteristics = {
  caracteristicas_revisadas: boolean;
  habitaciones_confirmadas: number | null;
  banos_confirmados: number | null;
  estacionamientos_confirmados: number | null;
  area_construccion_valor: string | number | null;
  area_construccion_unidad: ConstructionUnit | null;
  area_construccion_aproximada: boolean;
  area_terreno_valor: string | number | null;
  area_terreno_unidad: LandUnit | null;
  area_terreno_aproximada: boolean;
  habitaciones: number;
  banos: number;
  estacionamientos: number;
  metros_cuadrados: number;
};

export function bedroomsApply(type: PropertyType) {
  return type !== "Terreno" && type !== "Comercial";
}

const historicalCount = (value: number) => value > 0 ? value : null;

export type PropertyCharacteristicSource = Omit<StoredPropertyCharacteristics, "metros_cuadrados">;

export function getEditableCharacteristics(row: PropertyCharacteristicSource): PropertyCharacteristics {
  return {
    bedrooms: row.caracteristicas_revisadas ? row.habitaciones_confirmadas : historicalCount(row.habitaciones),
    bathrooms: row.caracteristicas_revisadas ? row.banos_confirmados : historicalCount(row.banos),
    parking: row.caracteristicas_revisadas ? row.estacionamientos_confirmados : historicalCount(row.estacionamientos),
    construction: {
      value: row.area_construccion_valor === null ? null : String(row.area_construccion_valor).replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, ""),
      unit: row.area_construccion_unidad,
      approximate: row.area_construccion_aproximada,
    },
    land: {
      value: row.area_terreno_valor === null ? null : String(row.area_terreno_valor).replace(/(\.\d*?)0+$/, "$1").replace(/\.$/, ""),
      unit: row.area_terreno_unidad,
      approximate: row.area_terreno_aproximada,
    },
  };
}

export function resolvePublicCharacteristics(type: PropertyType, row: PropertyCharacteristicSource): PropertyCharacteristics {
  const values = getEditableCharacteristics(row);
  return {
    ...values,
    bedrooms: bedroomsApply(type) ? values.bedrooms : null,
    construction: row.caracteristicas_revisadas ? values.construction : { value: null, unit: null, approximate: false },
    land: row.caracteristicas_revisadas ? values.land : { value: null, unit: null, approximate: false },
  };
}

export function formatPropertyMeasurement(measurement: Measurement<LandUnit>, locale: AppLocale) {
  if (measurement.value === null || measurement.unit === null) return null;
  const value = Number(measurement.value);
  if (!Number.isFinite(value) || value <= 0) return null;
  const labels = propertyCharacteristicsCopy[locale];
  const unit = measurement.unit === "m2" ? "m²" : measurement.unit === "ft2" ? "ft²" :
    value === 1 ? labels.landUnitSingular : labels.landUnitPlural;
  const quantity = `${new Intl.NumberFormat(locale, { maximumFractionDigits: 4 }).format(value)} ${unit}`;
  return measurement.approximate ? labels.approximateValue.replace("{value}", quantity) : quantity;
}

export function getPublicCharacteristicFacts(values: PropertyCharacteristics, locale: AppLocale) {
  const labels = propertyCharacteristicsCopy[locale];
  return (["bedrooms", "bathrooms", "parking", "construction", "land"] as const).flatMap((key) => {
    const value = key === "construction" || key === "land" ? formatPropertyMeasurement(values[key], locale) : values[key];
    return value !== null ? [{ key, label: labels[key], value }] : [];
  });
}

export function getCompactPropertyArea(type: PropertyType, values: PropertyCharacteristics, locale: AppLocale) {
  const order = type === "Terreno" ? (["land", "construction"] as const) : (["construction", "land"] as const);
  for (const key of order) {
    const value = formatPropertyMeasurement(values[key], locale);
    if (value !== null) return { label: propertyCharacteristicsCopy[locale][key], value };
  }
  return null;
}

export function getPropertyCharacteristicMetadata(values: PropertyCharacteristics) {
  const { construction } = values;
  return {
    numberOfBedrooms: values.bedrooms ?? undefined,
    numberOfBathroomsTotal: values.bathrooms ?? undefined,
    floorSize: construction.value !== null && construction.unit !== null ? {
      "@type": "QuantitativeValue",
      value: Number(construction.value),
      unitCode: construction.unit === "m2" ? "MTK" : "FTK",
    } : undefined,
  };
}

export function parsePropertyCountFilter(value?: string) {
  const input = value?.trim();
  if (!input || !/^\d+\+?$/.test(input)) return null;
  const count = Number.parseInt(input, 10);
  return count <= 2147483647 ? count : null;
}

export function bedroomTransition(previous: PropertyType, next: PropertyType, stored: number | null) {
  if (stored === null || bedroomsApply(previous) === bedroomsApply(next)) return null;
  return bedroomsApply(next) ? "restore" : "hide";
}

export const characteristicFields = {
  bedrooms: "habitaciones_confirmadas",
  bathrooms: "banos_confirmados",
  parking: "estacionamientos_confirmados",
  construction: "area_construccion",
  land: "area_terreno",
} as const;

export class PropertyCharacteristicsError extends Error {}
const copy = propertyCharacteristicsCopy["es-PR"];

function input(data: FormData, field: string, required = true) {
  const entries = data.getAll(field);
  if ((!required && entries.length === 0)) return "";
  if (entries.length !== 1 || typeof entries[0] !== "string") {
    throw new PropertyCharacteristicsError("Recarga el formulario de características y vuelve a intentarlo.");
  }
  return entries[0].trim();
}

function checked(data: FormData, field: string) {
  if (!data.has(field)) return false;
  if (input(data, field) !== "on") {
    throw new PropertyCharacteristicsError("La confirmación de características no es válida.");
  }
  return true;
}

function count(data: FormData, key: "bedrooms" | "bathrooms" | "parking") {
  const raw = input(data, characteristicFields[key]);
  if (raw === "") return null;
  if (!/^\d+$/.test(raw) || Number(raw) > 2147483647) {
    throw new PropertyCharacteristicsError(`${copy[key]}: introduce un número entero entre 0 y 2,147,483,647.`);
  }
  return Number(raw);
}

function measurement<Unit extends LandUnit>(
  data: FormData, key: "construction" | "land", allowed: readonly Unit[],
): Measurement<Unit> {
  const field = characteristicFields[key];
  const value = input(data, `${field}_valor`).replace(",", ".");
  const unit = input(data, `${field}_unidad`);
  const approximate = checked(data, `${field}_aproximada`);
  if (value === "" && unit === "" && !approximate) {
    return { value: null, unit: null, approximate: false };
  }
  const selectedUnit = allowed.find((option) => option === unit);
  if (value === "" || !selectedUnit) {
    throw new PropertyCharacteristicsError(`${copy[key]}: indica la superficie y selecciona una unidad válida.`);
  }
  if (!/^(?:\d{1,10}(?:\.\d{1,4})?|\.\d{1,4})$/.test(value) || Number(value) <= 0) {
    throw new PropertyCharacteristicsError(`${copy[key]}: introduce una medida mayor que cero, con hasta 10 dígitos enteros y 4 decimales.`);
  }
  return { value, unit: selectedUnit, approximate };
}

export function validatePropertyCharacteristics(
  data: FormData, type: PropertyType,
  existing?: StoredPropertyCharacteristics & { tipo_propiedad: PropertyType },
): PropertyCharacteristics | null {
  const previous = existing && getEditableCharacteristics(existing);
  const transition = existing && previous && bedroomTransition(existing.tipo_propiedad, type, previous.bedrooms);
  if (transition && input(data, "confirmar_cambio_caracteristicas", false) !== type) {
    throw new PropertyCharacteristicsError("Confirma el cambio de tipo y revisa el efecto sobre las habitaciones guardadas.");
  }
  if (!bedroomsApply(type) && data.has(characteristicFields.bedrooms)) {
    throw new PropertyCharacteristicsError("Las habitaciones no corresponden al tipo de propiedad seleccionado.");
  }
  const review = checked(data, "confirmar_revision_caracteristicas");
  if (existing && !existing.caracteristicas_revisadas && !review) {
    if (Object.keys(characteristicFields).some((key) => {
      const field = characteristicFields[key as keyof typeof characteristicFields];
      return [field, `${field}_valor`, `${field}_unidad`, `${field}_aproximada`].some((name) => data.has(name));
    })) {
      throw new PropertyCharacteristicsError("Confirma la revisión para guardar cambios en las características.");
    }
    return null;
  }
  return {
    bedrooms: bedroomsApply(type) ? count(data, "bedrooms") : previous?.bedrooms ?? null,
    bathrooms: count(data, "bathrooms"),
    parking: count(data, "parking"),
    construction: measurement(data, "construction", constructionUnits),
    land: measurement(data, "land", landUnits),
  };
}
