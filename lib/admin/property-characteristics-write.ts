import type { TransactionSql } from "postgres";
import type { PropertyCharacteristics } from "../property-characteristics";
import { PropertyCharacteristicsError } from "../property-characteristics";

// This integration branch enables new writes only through the local PGlite adapter.
// Replace this gate during the separately approved coordinated release.
export function propertyCharacteristicsWritesEnabled(env: NodeJS.ProcessEnv = process.env) {
  if (env.VERCEL || env.VERCEL_ENV || env.VERCEL_TARGET_ENV ||
      env.ALLOW_ISOLATED_DATABASE !== "true" || !env.SIGNING_ISOLATED_DATABASE_DIR) return false;
  try {
    const url = new URL(env.DATABASE_URL ?? "");
    return ["127.0.0.1", "localhost"].includes(url.hostname) &&
      /(?:fixture|test|isolat)/i.test(url.pathname.slice(1));
  } catch {
    return false;
  }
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
