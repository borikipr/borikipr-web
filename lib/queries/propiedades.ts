import { sql } from "@/lib/db";
import { unstable_cache } from "next/cache";
import {
  bedroomsApply, parsePropertyCountFilter, propertyTypes, resolvePublicCharacteristics,
  type PropertyCharacteristics, type PropertyCharacteristicSource, type PropertyType,
} from "@/lib/property-characteristics";
import {
  getMunicipiosForRegion,
  type RegionSlug,
} from "@/data/zonas";

type TipoNegocio = "venta" | "renta";
type EstadoPropiedad =
  | "disponible"
  | "coming_soon"
  | "bajo_contrato"
  | "vendida"
  | "rentada";

export const PUBLIC_PROPERTIES_CACHE_TAG = "public-properties";
const PUBLIC_CONTENT_REVALIDATE_SECONDS = 3600;

export type PublicListingProfessional = {
  displayName: string;
  avatarUrl: string | null;
  roleId: "real_estate_broker" | "real_estate_salesperson";
  licenseNumber: string;
  whatsappPhoneE164: string | null;
};

function publicOriginExpression() {
  return sql`
    CASE
      WHEN p.origen_listado IN ('co_broke', 'co-broke', 'co broke', 'colaboracion', 'colaboración')
        THEN 'co_broke'
      ELSE p.origen_listado
    END
  `;
}

function publicVisibilityCondition() {
  return sql`(
    p.origen_listado = 'propio'
    OR (
      p.origen_listado IN ('co_broke', 'co-broke', 'co broke', 'colaboracion', 'colaboración')
      AND COALESCE(p.permiso_publicar_web, false) = true
    )
  )`;
}

function publicCharacteristicsProjection() {
  return sql`
    jsonb_build_object(
      'habitaciones', p.habitaciones,
      'banos', p.banos,
      'estacionamientos', p.estacionamientos,
      'caracteristicas_revisadas', p.caracteristicas_revisadas,
      'habitaciones_confirmadas', p.habitaciones_confirmadas,
      'banos_confirmados', p.banos_confirmados,
      'estacionamientos_confirmados', p.estacionamientos_confirmados,
      'area_construccion_valor', p.area_construccion_valor::text,
      'area_construccion_unidad', p.area_construccion_unidad,
      'area_construccion_aproximada', p.area_construccion_aproximada,
      'area_terreno_valor', p.area_terreno_valor::text,
      'area_terreno_unidad', p.area_terreno_unidad,
      'area_terreno_aproximada', p.area_terreno_aproximada
    ) AS characteristic_source
  `;
}

const typesWithBedrooms = propertyTypes.filter(bedroomsApply);

type CharacteristicProjection = { characteristic_source: PropertyCharacteristicSource };

function withPublicCharacteristics<T extends { tipo_propiedad: PropertyType }>(
  { characteristic_source, ...row }: T & CharacteristicProjection,
) {
  return { ...row, characteristics: resolvePublicCharacteristics(row.tipo_propiedad, characteristic_source) };
}

export type PropiedadQueryRow = {
  id: string;
  slug: string;
  titulo: string;
  descripcion: string;
  municipio: string;
  sector_comunidad?: string | null;
  precio: string | number;
  tipo_negocio: TipoNegocio;
  tipo_propiedad: PropertyType;
  characteristics: PropertyCharacteristics;
  estado: EstadoPropiedad;
  destacado: boolean;
  imagenes: string[];
  origen_listado: "propio" | "co_broke" | "externo";
  requiere_precalificacion?: boolean | null;
  fecha_showing?: string | Date | null;
  notas_compradores?: string | null;
  formulario_showing_activo?: boolean;
  placas_en_lease?: boolean | null;
  open_house_solar_question_enabled?: boolean;
  content_updated_at?: string | Date | null;
  listing_professional?: PublicListingProfessional | null;
};

export type PublicPropertyIndexRow = Pick<
  PropiedadQueryRow,
  "id" | "slug" | "destacado" | "content_updated_at"
>;

export type PropiedadHomeDestacada = {
  id: string;
  slug: string;
  titulo: string;
  municipio: string;
  sector_comunidad?: string | null;
  precio: string | number;
  tipo_negocio: TipoNegocio;
  tipo_propiedad: PropertyType;
  characteristics: PropertyCharacteristics;
  estado: EstadoPropiedad;
  destacado: boolean;
  imagenes: string[];
  origen_listado: "propio" | "co_broke" | "externo";
};

const getCachedPropiedadesDestacadas = unstable_cache(async (limit: number) => {
  const rows = await sql<(Omit<PropiedadHomeDestacada, "characteristics"> & CharacteristicProjection)[]>`
    SELECT
      p.id,
      p.slug,
      p.titulo,
      p.municipio,
      to_jsonb(p)->>'sector_comunidad' AS sector_comunidad,
      p.precio,
      p.tipo_negocio,
      p.tipo_propiedad,
      ${publicCharacteristicsProjection()},
      p.estado,
      p.destacado,
      ${publicOriginExpression()} AS origen_listado,
      COALESCE(
        ARRAY(
          SELECT cover.url
          FROM propiedad_imagenes cover
          WHERE cover.propiedad_id = p.id
            AND cover.url IS NOT NULL
          ORDER BY cover.orden
          LIMIT 1
        ),
        ARRAY[]::text[]
      ) AS imagenes
    FROM propiedades p
    WHERE p.destacado = true
      AND p.estado IN ('disponible', 'coming_soon', 'bajo_contrato')
      AND ${publicVisibilityCondition()}
    ORDER BY p.created_at DESC
    LIMIT ${limit}
  `;

  return rows.map(withPublicCharacteristics);
}, ["public-properties-featured"], { tags: [PUBLIC_PROPERTIES_CACHE_TAG], revalidate: PUBLIC_CONTENT_REVALIDATE_SECONDS });

export async function getPropiedadesDestacadas(limit = 3) {
  return getCachedPropiedadesDestacadas(limit);
}

const getCachedPropiedades = unstable_cache(async () => {
  const rows = await sql<PublicPropertyIndexRow[]>`
    SELECT
      p.id,
      p.slug,
      p.destacado,
      COALESCE(
        (to_jsonb(p)->>'updated_at')::timestamptz,
        p.created_at
      ) AS content_updated_at
    FROM propiedades p
    WHERE p.estado IN ('disponible', 'coming_soon', 'bajo_contrato')
      AND ${publicVisibilityCondition()}
    ORDER BY p.created_at DESC
  `;

  return rows;
}, ["public-properties-all"], { tags: [PUBLIC_PROPERTIES_CACHE_TAG], revalidate: PUBLIC_CONTENT_REVALIDATE_SECONDS });

export async function getPropiedades(): Promise<PublicPropertyIndexRow[]> {
  return getCachedPropiedades();
}

const getCachedPropiedadBySlug = unstable_cache(async (slug: string) => {
  const rows = await sql<(Omit<PropiedadQueryRow, "characteristics"> & CharacteristicProjection)[]>`
    SELECT
      p.id,
      p.slug,
      p.titulo,
      p.descripcion,
      p.municipio,
      to_jsonb(p)->>'sector_comunidad' AS sector_comunidad,
      p.precio,
      p.tipo_negocio,
      p.tipo_propiedad,
      ${publicCharacteristicsProjection()},
      p.estado,
      p.destacado,
      ${publicOriginExpression()} AS origen_listado,
      p.requiere_precalificacion,
      p.fecha_showing AT TIME ZONE 'America/Puerto_Rico' AS fecha_showing,
      p.configuracion_formulario->>'notas_compradores' AS notas_compradores,
      p.formulario_showing_activo,
      p.placas_en_lease,
      p.open_house_solar_question_enabled,
      listing_professional.profile AS listing_professional,
      COALESCE(
        json_agg(pi.url ORDER BY pi.orden) FILTER (WHERE pi.url IS NOT NULL),
        '[]'
      ) AS imagenes
    FROM propiedades p
    LEFT JOIN LATERAL (
      SELECT jsonb_build_object(
        'displayName', BTRIM(a.display_name),
        'avatarUrl', NULLIF(BTRIM(a.profile_image_url), ''),
        'roleId', CASE
          WHEN 'real_estate_broker' = ANY(a.professional_roles) THEN 'real_estate_broker'
          ELSE 'real_estate_salesperson'
        END,
        'licenseNumber', BTRIM(a.professional_license_number),
        'whatsappPhoneE164', CASE
          WHEN a.professional_phone_whatsapp_enabled = true
            THEN a.professional_phone_e164
          ELSE NULL
        END
      ) AS profile
      FROM admin_users a
      WHERE a.id = p.listing_responsible_user_id
        AND a.activo = true
        AND a.account_state = 'active'
        AND a.public_profile_enabled = true
        AND a.public_profile_approval_state = 'approved'
        AND NULLIF(BTRIM(a.display_name), '') IS NOT NULL
        AND NULLIF(BTRIM(a.professional_license_number), '') IS NOT NULL
        AND (
          'real_estate_broker' = ANY(a.professional_roles)
          OR 'real_estate_salesperson' = ANY(a.professional_roles)
        )
      LIMIT 1
    ) listing_professional ON true
    LEFT JOIN propiedad_imagenes pi ON pi.propiedad_id = p.id
    WHERE p.slug = ${slug}
      AND ${publicVisibilityCondition()}
    GROUP BY p.id, listing_professional.profile
    LIMIT 1
  `;

  return rows[0] ? withPublicCharacteristics(rows[0]) : null;
}, ["public-property-by-slug"], { tags: [PUBLIC_PROPERTIES_CACHE_TAG], revalidate: PUBLIC_CONTENT_REVALIDATE_SECONDS });

export async function getPropiedadBySlug(slug: string) {
  return getCachedPropiedadBySlug(slug);
}

const getCachedPropiedadesSimilares = unstable_cache(async (
  slug: string,
  municipio: string,
  tipoNegocio: "venta" | "renta",
  tipoPropiedad: string,
  limit = 3
) => {
  const rows = await sql<(Omit<PropiedadHomeDestacada, "characteristics"> & CharacteristicProjection)[]>`
    SELECT
      p.id,
      p.slug,
      p.titulo,
      p.municipio,
      to_jsonb(p)->>'sector_comunidad' AS sector_comunidad,
      p.precio,
      p.tipo_negocio,
      p.tipo_propiedad,
      ${publicCharacteristicsProjection()},
      p.estado,
      p.destacado,
      ${publicOriginExpression()} AS origen_listado,
      COALESCE(
        ARRAY(
          SELECT cover.url
          FROM propiedad_imagenes cover
          WHERE cover.propiedad_id = p.id
            AND cover.url IS NOT NULL
          ORDER BY cover.orden
          LIMIT 1
        ),
        ARRAY[]::text[]
      ) AS imagenes
    FROM propiedades p
    WHERE p.slug <> ${slug}
      AND p.tipo_negocio = ${tipoNegocio}
      AND p.estado IN ('disponible', 'coming_soon', 'bajo_contrato')
      AND ${publicVisibilityCondition()}
      AND (
        p.municipio = ${municipio}
        OR p.tipo_propiedad = ${tipoPropiedad}
      )
    ORDER BY
      CASE
        WHEN p.municipio = ${municipio} THEN 0
        ELSE 1
      END,
      p.destacado DESC,
      p.created_at DESC
    LIMIT ${limit}
  `;

  return rows.map(withPublicCharacteristics);
}, ["public-properties-similar"], { tags: [PUBLIC_PROPERTIES_CACHE_TAG], revalidate: PUBLIC_CONTENT_REVALIDATE_SECONDS });

export async function getPropiedadesSimilares(
  slug: string,
  municipio: string,
  tipoNegocio: "venta" | "renta",
  tipoPropiedad: string,
  limit = 3
) {
  return getCachedPropiedadesSimilares(slug, municipio, tipoNegocio, tipoPropiedad, limit);
}

export type PropiedadesPaginadas = {
  propiedades: PropiedadQueryRow[];
  totalPages: number;
  currentPage: number;
  totalItems: number;
};

export type PropiedadesFiltros = {
  q?: string;
  region?: RegionSlug;
  tipoNegocio?: "" | TipoNegocio;
  municipio?: string;
  tipoPropiedad?: string[];
  precioMin?: string;
  precioMax?: string;
  habitaciones?: string;
  banos?: string;
  estado?: "" | EstadoPropiedad;
  orden?: "" | "precio-asc" | "precio-desc" | "municipio-asc" | "municipio-desc";
};

function parseNumericFilter(value: string | undefined) {
  if (!value) return null;
  const parsed = Number(value.replace("+", ""));
  return Number.isFinite(parsed) && parsed >= 0 ? parsed : null;
}

const getCachedPropiedadesPaginadas = unstable_cache(async (
  page: number = 1,
  itemsPerPage: number = 12,
  filtros: PropiedadesFiltros = {}
) => {
  const offset = (page - 1) * itemsPerPage;
  const q = filtros.q?.trim();
  const qLike = q ? `%${q}%` : null;
  const precioMin = parseNumericFilter(filtros.precioMin);
  const precioMax = parseNumericFilter(filtros.precioMax);
  const habitaciones = parsePropertyCountFilter(filtros.habitaciones);
  const banos = parsePropertyCountFilter(filtros.banos);
  const tipoPropiedad = filtros.tipoPropiedad?.filter(Boolean) ?? [];
  const regionMunicipios = filtros.region
    ? [...getMunicipiosForRegion(filtros.region)]
    : [];

  const conditions = [
    filtros.estado
      ? sql`p.estado = ${filtros.estado}`
      : sql`p.estado IN ('disponible', 'coming_soon', 'bajo_contrato')`,
    publicVisibilityCondition(),
  ];

  if (qLike) {
    conditions.push(sql`(
      p.titulo ILIKE ${qLike}
      OR p.descripcion ILIKE ${qLike}
      OR p.municipio ILIKE ${qLike}
      OR (to_jsonb(p)->>'sector_comunidad') ILIKE ${qLike}
      OR p.tipo_propiedad ILIKE ${qLike}
    )`);
  }

  if (filtros.tipoNegocio) {
    conditions.push(sql`p.tipo_negocio = ${filtros.tipoNegocio}`);
  }

  if (filtros.municipio?.trim()) {
    conditions.push(sql`p.municipio = ${filtros.municipio.trim()}`);
  }

  if (regionMunicipios.length > 0) {
    conditions.push(sql`p.municipio IN ${sql(regionMunicipios)}`);
  }

  if (tipoPropiedad.length > 0) {
    conditions.push(sql`p.tipo_propiedad IN ${sql(tipoPropiedad)}`);
  }

  if (precioMin !== null) {
    conditions.push(sql`p.precio >= ${precioMin}`);
  }

  if (precioMax !== null) {
    conditions.push(sql`p.precio <= ${precioMax}`);
  }

  if (habitaciones !== null) {
    conditions.push(sql`p.tipo_propiedad IN ${sql(typesWithBedrooms)}
      AND CASE WHEN p.caracteristicas_revisadas THEN p.habitaciones_confirmadas
               WHEN p.habitaciones > 0 THEN p.habitaciones END >= ${habitaciones}`);
  }

  if (banos !== null) {
    conditions.push(sql`CASE WHEN p.caracteristicas_revisadas THEN p.banos_confirmados
                             WHEN p.banos > 0 THEN p.banos END >= ${banos}`);
  }

  const whereClause = conditions.reduce((acc, condition) => sql`${acc} AND ${condition}`);
  const orderClause =
    filtros.orden === "precio-asc"
      ? sql`p.precio ASC, p.created_at DESC`
      : filtros.orden === "precio-desc"
        ? sql`p.precio DESC, p.created_at DESC`
        : filtros.orden === "municipio-asc"
          ? sql`p.municipio ASC, p.created_at DESC`
          : filtros.orden === "municipio-desc"
            ? sql`p.municipio DESC, p.created_at DESC`
            : sql`p.created_at DESC`;

  const rows = await sql<(Omit<PropiedadQueryRow, "characteristics"> & CharacteristicProjection)[]>`
    SELECT
      p.id,
      p.slug,
      p.titulo,
      p.descripcion,
      p.municipio,
      to_jsonb(p)->>'sector_comunidad' AS sector_comunidad,
      p.precio,
      p.tipo_negocio,
      p.tipo_propiedad,
      ${publicCharacteristicsProjection()},
      p.estado,
      p.destacado,
      ${publicOriginExpression()} AS origen_listado,
      COALESCE(
        ARRAY(
          SELECT cover.url
          FROM propiedad_imagenes cover
          WHERE cover.propiedad_id = p.id
            AND cover.url IS NOT NULL
          ORDER BY cover.orden
          LIMIT 1
        ),
        ARRAY[]::text[]
      ) AS imagenes
    FROM propiedades p
    WHERE ${whereClause}
    ORDER BY ${orderClause}
    LIMIT ${itemsPerPage} OFFSET ${offset}
  `;

  const countResult = await sql<{ total: number }[]>`
    SELECT COUNT(DISTINCT p.id) as total
    FROM propiedades p
    WHERE ${whereClause}
  `;

  const totalItems = countResult[0]?.total || 0;
  const totalPages = Math.ceil(totalItems / itemsPerPage);

  return {
    propiedades: rows.map(withPublicCharacteristics),
    totalPages,
    currentPage: page,
    totalItems,
  };
}, ["public-properties-paginated"], { tags: [PUBLIC_PROPERTIES_CACHE_TAG], revalidate: PUBLIC_CONTENT_REVALIDATE_SECONDS });

export async function getPropiedadesPaginadas(
  page: number = 1,
  itemsPerPage: number = 12,
  filtros: PropiedadesFiltros = {}
) {
  return getCachedPropiedadesPaginadas(page, itemsPerPage, filtros);
}
