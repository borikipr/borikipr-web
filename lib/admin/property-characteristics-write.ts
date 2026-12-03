import type { TransactionSql } from "postgres";
import type { PropertyCharacteristics, PropertyType, StoredPropertyCharacteristics } from "../property-characteristics";
import { PropertyCharacteristicsError } from "../property-characteristics";

// The isolated adapter uses only a local PGlite directory. The production path
// requires explicit activation and must match the approved database identity.
export function propertyCharacteristicsWritesEnabled(env: NodeJS.ProcessEnv = process.env) {
  try {
    const url = new URL(env.DATABASE_URL ?? "");
    if (url.protocol !== "postgresql:" && url.protocol !== "postgres:") return false;
    if (env.VERCEL || env.VERCEL_ENV || env.VERCEL_TARGET_ENV) {
      return env.VERCEL === "1" &&
        env.VERCEL_ENV === "production" && env.VERCEL_TARGET_ENV === "production" &&
        env.VERCEL_GIT_COMMIT_REF === "main" &&
        env.PROPERTY_CHARACTERISTICS_WRITES === "enabled" &&
        !env.ALLOW_ISOLATED_DATABASE && !env.SIGNING_ISOLATED_DATABASE_DIR &&
        url.port === "" && url.search === "" && url.hash === "" &&
        url.pathname === "/neondb" && Boolean(url.password) &&
        /^ep-[a-z0-9-]+\.[a-z0-9.-]+\.neon\.tech$/.test(url.hostname) &&
        url.hostname === env.PROPERTY_CHARACTERISTICS_WRITER_HOST &&
        Boolean(env.PROPERTY_CHARACTERISTICS_WRITER_ROLE) &&
        decodeURIComponent(url.username) === env.PROPERTY_CHARACTERISTICS_WRITER_ROLE;
    }
    if (env.ALLOW_ISOLATED_DATABASE !== "true" || !env.SIGNING_ISOLATED_DATABASE_DIR) return false;
    return ["127.0.0.1", "localhost"].includes(url.hostname) &&
      /(?:fixture|test|isolat)/i.test(url.pathname.slice(1));
  } catch {
    return false;
  }
}

export async function lockPropertyForEdit(
  transaction: Pick<TransactionSql, "unsafe">, id: string, form: FormData,
) {
  const [property] = await transaction.unsafe<(StoredPropertyCharacteristics & {
    estado: string;
    tipo_propiedad: PropertyType;
    origen_listado: string;
    property_edit_version: string;
    titulo: string;
    descripcion: string;
    listing_responsible_user_id: string | null;
  })[]>(
    `SELECT estado, titulo, descripcion, listing_responsible_user_id::text,
            tipo_propiedad, origen_listado, xmin::text AS property_edit_version,
            habitaciones, banos, estacionamientos, metros_cuadrados,
            caracteristicas_revisadas,
            habitaciones_confirmadas, banos_confirmados, estacionamientos_confirmados,
            area_construccion_valor::text, area_construccion_unidad, area_construccion_aproximada,
            area_terreno_valor::text, area_terreno_unidad, area_terreno_aproximada
       FROM public.propiedades
      WHERE id = $1::uuid
      FOR UPDATE`,
    [id],
  );
  if (!property) throw new Error("Property not found.");
  // Includes inline status and featured writes, which do not set updated_at.
  verifyPropertyEditVersion(form, property.property_edit_version);
  return property;
}

export function verifyPropertyEditVersion(form: FormData, version: string) {
  if (form.getAll("property_edit_version").length !== 1 ||
      form.get("property_edit_version") !== version) {
    throw new PropertyCharacteristicsError("Otra edición cambió esta propiedad. Recarga la página y revisa los cambios antes de guardar.");
  }
}

export async function writePropertyCharacteristics(
  transaction: Pick<TransactionSql, "unsafe">, id: string, values: PropertyCharacteristics,
) {
  await transaction.unsafe(
    `UPDATE public.propiedades
        SET caracteristicas_revisadas = true,
            habitaciones_confirmadas = $2::integer,
            banos_confirmados = $3::integer,
            estacionamientos_confirmados = $4::integer,
            area_construccion_valor = $5::numeric,
            area_construccion_unidad = $6::text,
            area_construccion_aproximada = $7::boolean,
            area_terreno_valor = $8::numeric,
            area_terreno_unidad = $9::text,
            area_terreno_aproximada = $10::boolean
      WHERE id = $1::uuid`,
    [
      id, values.bedrooms, values.bathrooms, values.parking,
      values.construction.value, values.construction.unit, values.construction.approximate,
      values.land.value, values.land.unit, values.land.approximate,
    ],
  );
}
