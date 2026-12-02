"use server";

import { redirect } from "next/navigation";
import { sql } from "@/lib/db";
import { revalidatePath, updateTag } from "next/cache";
import { PUBLIC_PROPERTIES_CACHE_TAG } from "@/lib/queries/propiedades";
import { municipiosPR } from "@/data/municipios";
import { requireModuleAccess } from "@/lib/admin/access-context";
import { normalizeSectorForMunicipio } from "@/lib/puerto-rico-sectores";
import {
  collectAvailabilityRegistrationsInTransaction,
  deliverAvailabilityNotificationIntents,
  queueAvailabilityNotificationIntentsInTransaction,
} from "@/lib/property-availability-enqueue";
import { updatePropertyStatusWithAvailabilityQueue } from "@/lib/postgres-property-availability";
import { generatePrivateShowingToken } from "@/lib/leads/private-showing-token";
import { syncPropertyTranslationIntents } from "@/lib/i18n/translations/source-intents";
import { invalidateEnglishPublicTranslationPaths } from "@/lib/i18n/translations/public-revalidation";
import { listingResponsibilityErrorMessage, parseListingResponsibleUserId, validateListingResponsibleProfessionalForUpdate, writeListingResponsibilityEvent } from "@/lib/admin/listing-responsibility";
import { haveSameOrderedPropertyImages } from "@/lib/admin/property-edit";
import { isPropertyType, PropertyCharacteristicsError, validatePropertyCharacteristics, type PropertyType, type StoredPropertyCharacteristics } from "@/lib/property-characteristics";
import { propertyCharacteristicsWritesEnabled, verifyPropertyEditVersion, writePropertyCharacteristics } from "@/lib/admin/property-characteristics-write";

const isolatedWritesMessage = "La edición de características está disponible únicamente en un entorno local aislado durante la integración.";

async function revalidateEnglishProperty(propertyId: string, propertySlug: string) {
  try {
    await invalidateEnglishPublicTranslationPaths({
      target: { entityType: "property", ownerId: propertyId, propertySlug },
      revalidate: revalidatePath,
    });
  } catch (error) {
    console.error("translation_public_revalidation_failed", {
      entityType: "property",
      errorClass: error instanceof Error ? error.name : "UnknownError",
    });
  }
}

function revalidatePublicProperties() {
  updateTag(PUBLIC_PROPERTIES_CACHE_TAG);
}

export type CreatePropiedadState = {
  error: string;
  listingResponsibleError?: string;
  characteristicsError?: string;
};

const municipiosValidos = new Set(municipiosPR);
const tiposNegocioValidos = new Set(["venta", "renta"]);
const estadosValidos = new Set([
  "disponible",
  "coming_soon",
  "bajo_contrato",
  "vendida",
  "rentada",
]);
const origenListadoValidos = new Set(["propio", "co_broke"]);
const origenListadoLegacyValidos = new Set(["propio", "co_broke", "externo"]);

function parsePositiveNumber(value: string) {
  const num = Number(value);
  if (!Number.isFinite(num) || num < 0) return null;
  return num;
}

function normalizeSlug(value: string) {
  return value
    .trim()
    .toLowerCase()
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-z0-9\s-]/g, "")
    .replace(/\s+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-|-$/g, "");
}

async function buildUniqueSlug(baseValue: string) {
  const baseSlug = normalizeSlug(baseValue);

  if (!baseSlug) {
    return "";
  }

  const existingRows = await sql<{ slug: string }[]>`
    SELECT slug
    FROM propiedades
    WHERE slug = ${baseSlug}
      OR slug LIKE ${`${baseSlug}-%`}
  `;
  const existingSlugs = new Set(existingRows.map((row) => row.slug));

  if (!existingSlugs.has(baseSlug)) {
    return baseSlug;
  }

  let suffix = 2;
  let candidate = `${baseSlug}-${suffix}`;

  while (existingSlugs.has(candidate)) {
    suffix += 1;
    candidate = `${baseSlug}-${suffix}`;
  }

  return candidate;
}

function buildSlugBase(titulo: string, sectorComunidad: string, municipio: string) {
  const normalizedTitle = normalizeSlug(titulo);
  const normalizedSector = normalizeSlug(sectorComunidad);

  if (normalizedSector && !normalizedTitle.includes(normalizedSector)) {
    return `${titulo} ${sectorComunidad} ${municipio}`;
  }

  return `${titulo} ${municipio}`;
}

function buildShowingDateTime(dateValue: string, timeValue: string) {
  if (!dateValue || !timeValue) return null;
  return `${dateValue} ${timeValue}:00`;
}

async function requireAdminSession() {
  return requireModuleAccess("properties", "manage");
}

export async function createPropiedadAction(
  _prevState: CreatePropiedadState,
  formData: FormData
): Promise<CreatePropiedadState> {
  const access = await requireAdminSession();
  if (!propertyCharacteristicsWritesEnabled()) return { error: isolatedWritesMessage };

  const titulo = String(formData.get("titulo") || "").trim();
  const descripcion = String(formData.get("descripcion") || "").trim();
  const municipio = String(formData.get("municipio") || "").trim();
  const sectorComunidadRaw = String(formData.get("sector_comunidad") || "").trim();
  const precioRaw = String(formData.get("precio") || "").trim();
  const tipoNegocio = String(formData.get("tipo_negocio") || "").trim();
  const tipoPropiedad = String(formData.get("tipo_propiedad") || "").trim();
  const estado = String(formData.get("estado") || "").trim();
  const destacado = formData.get("destacado") === "on";
  const imagenesRaw = String(formData.get("imagenes") || "").trim();
  const origenListado = String(formData.get("origen_listado") || "propio").trim();
  const responsibilityInput = parseListingResponsibleUserId(formData.get("listing_responsible_user_id"));
  const corredorNombre = String(formData.get("corredor_colaborador_nombre") || "").trim();
  const corredorEmpresa = String(formData.get("corredor_colaborador_empresa") || "").trim();
  const corredorContacto = String(formData.get("corredor_colaborador_contacto") || "").trim();
  const enlaceOriginal = String(formData.get("enlace_original") || "").trim();
  const permisoPublicar = formData.get("permiso_publicar_web") === "on";
  const permisoFotos = formData.get("permiso_usar_fotos") === "on";
  const notasInternas = String(formData.get("notas_internas") || "").trim();
  const formularioShowingActivo = formData.get("formulario_showing_activo") === "on";
  const fechaShowing = buildShowingDateTime(
    String(formData.get("fecha_showing_fecha") || "").trim(),
    String(formData.get("fecha_showing_hora") || "").trim()
  );
  const requierePrecalificacion = formData.get("requiere_precalificacion") === "on";
  const preguntaPersonalizada = "";
  const tienePlacasSolares = false;
  const cantidadPlacas = 0;
  const placasEnLease = formData.get("placas_en_lease") === "on";
  const openHouseSolarQuestionEnabled =
    formData.get("open_house_solar_question_enabled") === "on";
  const aceptaCdbg = false;
  const notasCompradores = String(formData.get("notas_compradores") || "").trim();

  if (!responsibilityInput.ok) return { error: "", listingResponsibleError: listingResponsibilityErrorMessage(responsibilityInput.error) };
  if (origenListado === "propio" && !responsibilityInput.value) return { error: "", listingResponsibleError: listingResponsibilityErrorMessage("listing_responsibility_required") };

  if (
    !titulo ||
    !descripcion ||
    !municipio ||
    !tipoNegocio ||
    !tipoPropiedad ||
    !estado
  ) {
    return { error: "Completa todos los campos obligatorios." };
  }

  if (!municipiosValidos.has(municipio as never)) {
    return { error: "Selecciona un municipio válido." };
  }

  const sectorComunidad = normalizeSectorForMunicipio(municipio, sectorComunidadRaw);
  const slug = await buildUniqueSlug(buildSlugBase(titulo, sectorComunidad, municipio));

  if (!slug) {
    return { error: "No se pudo generar el slug de la propiedad." };
  }

  if (!tiposNegocioValidos.has(tipoNegocio as never)) {
    return { error: "Selecciona un tipo de negocio válido." };
  }

  if (!isPropertyType(tipoPropiedad)) {
    return { error: "Selecciona un tipo de propiedad válido." };
  }

  if (!estadosValidos.has(estado as never)) {
    return { error: "Selecciona un estado válido." };
  }

  if (!origenListadoValidos.has(origenListado as never)) {
    return { error: "Selecciona un origen de listado válido." };
  }

  if (origenListado === "co_broke" && !corredorNombre) {
    return { error: "El nombre del corredor colaborador es requerido para co-broke." };
  }

  const precio = estado === "coming_soon" && !precioRaw
    ? 0
    : parsePositiveNumber(precioRaw);

  if (precio === null || (estado !== "coming_soon" && !precioRaw)) {
    return { error: "El precio debe ser un número válido." };
  }

  if (cantidadPlacas === null) {
    return { error: "La cantidad de placas debe ser un numero valido." };
  }

  if (formularioShowingActivo && !fechaShowing) {
    return { error: "Indica fecha y hora para activar el formulario de Open House." };
  }

  const imagenes = imagenesRaw
    .split(",")
    .map((img) => img.trim())
    .filter(Boolean);

  let insertadaId = "";

  try {
    const characteristics = validatePropertyCharacteristics(formData, tipoPropiedad);
    if (!characteristics) throw new Error("Missing creation characteristics.");
    insertadaId = await sql.begin(async (transaction) => {
      if (responsibilityInput.value && !(await validateListingResponsibleProfessionalForUpdate(transaction, responsibilityInput.value))) throw new Error("listing_responsibility_unavailable");
      const insertadas = await transaction.unsafe<{ id: string }[]>(
        `INSERT INTO public.propiedades (
        slug,
        titulo,
        descripcion,
        municipio,
        sector_comunidad,
        precio,
        tipo_negocio,
        tipo_propiedad,
        habitaciones,
        banos,
        estacionamientos,
        metros_cuadrados,
        estado,
        destacado,
        origen_listado,
        listing_responsible_user_id,
        corredor_colaborador_nombre,
        corredor_colaborador_empresa,
        corredor_colaborador_contacto,
        enlace_original,
        permiso_publicar_web,
        permiso_usar_fotos,
        notas_internas,
        formulario_showing_activo,
        fecha_showing,
        requiere_precalificacion,
        pregunta_personalizada,
        tiene_placas_solares,
        cantidad_placas,
        placas_en_lease,
        open_house_solar_question_enabled,
        private_showing_token,
        acepta_cdbg,
        configuracion_formulario
      ) VALUES (
        $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13,
        $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26,
        $27, $28, $29, $30, $31, $32, $33, $34::jsonb
      )
      RETURNING id::text`,
        [
          slug,
          titulo,
          descripcion,
          municipio,
          sectorComunidad || null,
          precio,
          tipoNegocio,
          tipoPropiedad,
          // Legacy NOT NULL placeholders. Reviewed values are stored separately.
          0, 0, 0, 0,
          estado,
          destacado,
          origenListado,
          responsibilityInput.value,
          corredorNombre || null,
          corredorEmpresa || null,
          corredorContacto || null,
          enlaceOriginal || null,
          permisoPublicar,
          permisoFotos,
          notasInternas || null,
          formularioShowingActivo,
          fechaShowing,
          requierePrecalificacion,
          preguntaPersonalizada || null,
          tienePlacasSolares,
          cantidadPlacas,
          placasEnLease,
          openHouseSolarQuestionEnabled,
          generatePrivateShowingToken(),
          aceptaCdbg,
          JSON.stringify({ notas_compradores: notasCompradores }),
        ]
      );

      const insertada = insertadas[0];
      if (!insertada) throw new Error("Property was not created.");
      await writePropertyCharacteristics(transaction, insertada.id, characteristics);
      if (responsibilityInput.value) await writeListingResponsibilityEvent(transaction, { propertyId: insertada.id, previousResponsibleUserId: null, nextResponsibleUserId: responsibilityInput.value, actorAdminUserId: access.user.id });

      for (let i = 0; i < imagenes.length; i++) {
        await transaction.unsafe(
          `INSERT INTO public.propiedad_imagenes (propiedad_id, url, orden)
           VALUES ($1::uuid, $2, $3)`,
          [insertada.id, imagenes[i], i + 1]
        );
      }

      await syncPropertyTranslationIntents(transaction, {
        propertyId: insertada.id,
        title: titulo,
        description: descripcion,
        highlighted: destacado,
      });
      return insertada.id;
    });

    revalidatePath("/admin/propiedades");
    revalidatePublicProperties();
    revalidatePath("/listados");
    revalidatePath("/");
    await revalidateEnglishProperty(insertadaId, slug);
  } catch (error) {
    if (error instanceof PropertyCharacteristicsError) return { error: "", characteristicsError: error.message };
    if (error instanceof Error && error.message === "listing_responsibility_unavailable") return { error: "", listingResponsibleError: listingResponsibilityErrorMessage("listing_responsibility_unavailable") };
    console.error("CREATE PROPIEDAD ERROR:", error);
    return { error: "No se pudo crear la propiedad." };
  }

  redirect(`/admin/propiedades?ok=created&id=${insertadaId}`);
}

export type UpdatePropiedadState = {
  error: string;
  listingResponsibleError?: string;
  characteristicsError?: string;
};

export async function updatePropiedadAction(
  _prevState: UpdatePropiedadState,
  formData: FormData
): Promise<UpdatePropiedadState> {
  const access = await requireAdminSession();
  if (!propertyCharacteristicsWritesEnabled()) return { error: isolatedWritesMessage };

  const id = String(formData.get("id") || "").trim();
  const slugRaw = String(formData.get("slug") || "");
  const titulo = String(formData.get("titulo") || "").trim();
  const descripcion = String(formData.get("descripcion") || "").trim();
  const municipio = String(formData.get("municipio") || "").trim();
  const sectorComunidadRaw = String(formData.get("sector_comunidad") || "").trim();
  const precioRaw = String(formData.get("precio") || "").trim();
  const tipoNegocio = String(formData.get("tipo_negocio") || "").trim();
  const tipoPropiedad = String(formData.get("tipo_propiedad") || "").trim();
  const estado = String(formData.get("estado") || "").trim();
  const destacado = formData.get("destacado") === "on";
  const imagenesRaw = String(formData.get("imagenes") || "").trim();
  const origenListado = String(formData.get("origen_listado") || "propio").trim();
  const responsibilityInput = parseListingResponsibleUserId(formData.get("listing_responsible_user_id"));
  const corredorNombre = String(formData.get("corredor_colaborador_nombre") || "").trim();
  const corredorEmpresa = String(formData.get("corredor_colaborador_empresa") || "").trim();
  const corredorContacto = String(formData.get("corredor_colaborador_contacto") || "").trim();
  const enlaceOriginal = String(formData.get("enlace_original") || "").trim();
  const permisoPublicar = formData.get("permiso_publicar_web") === "on";
  const permisoFotos = formData.get("permiso_usar_fotos") === "on";
  const notasInternas = String(formData.get("notas_internas") || "").trim();
  const formularioShowingActivo = formData.get("formulario_showing_activo") === "on";
  const fechaShowing = buildShowingDateTime(
    String(formData.get("fecha_showing_fecha") || "").trim(),
    String(formData.get("fecha_showing_hora") || "").trim()
  );
  const requierePrecalificacion = formData.get("requiere_precalificacion") === "on";
  const placasEnLease = formData.get("placas_en_lease") === "on";
  const openHouseSolarQuestionEnabled =
    formData.get("open_house_solar_question_enabled") === "on";
  const notasCompradores = String(formData.get("notas_compradores") || "").trim();

  if (!responsibilityInput.ok) return { error: "", listingResponsibleError: listingResponsibilityErrorMessage(responsibilityInput.error) };

  if (!id) {
    return { error: "No se encontró la propiedad a editar." };
  }

  const slug = normalizeSlug(slugRaw);

  if (
    !slug ||
    !titulo ||
    !descripcion ||
    !municipio ||
    !tipoNegocio ||
    !tipoPropiedad ||
    !estado
  ) {
    return { error: "Completa todos los campos obligatorios." };
  }

  if (!municipiosValidos.has(municipio as never)) {
    return { error: "Selecciona un municipio válido." };
  }

  const sectorComunidad = normalizeSectorForMunicipio(municipio, sectorComunidadRaw);

  if (!tiposNegocioValidos.has(tipoNegocio as never)) {
    return { error: "Selecciona un tipo de negocio válido." };
  }

  if (!isPropertyType(tipoPropiedad)) {
    return { error: "Selecciona un tipo de propiedad válido." };
  }

  if (!estadosValidos.has(estado as never)) {
    return { error: "Selecciona un estado válido." };
  }

  if (!origenListadoLegacyValidos.has(origenListado as never)) {
    return { error: "Selecciona un origen de listado válido." };
  }

  if (origenListado === "co_broke" && !corredorNombre) {
    return { error: "El nombre del corredor colaborador es requerido para co-broke." };
  }

  const precio = estado === "coming_soon" && !precioRaw
    ? 0
    : parsePositiveNumber(precioRaw);

  if (precio === null || (estado !== "coming_soon" && !precioRaw)) {
    return { error: "El precio debe ser un número válido." };
  }

  if (formularioShowingActivo && !fechaShowing) {
    return { error: "Indica fecha y hora para activar el formulario de Open House." };
  }

  const slugExistente = await sql`
    SELECT 1
    FROM propiedades
    WHERE slug = ${slug}
      AND id <> ${id}
    LIMIT 1
  `;

  if (slugExistente.length > 0) {
    return { error: "Ya existe otra propiedad con ese slug." };
  }

  const imagenes = imagenesRaw
    .split(",")
    .map((img) => img.trim())
    .filter(Boolean);

  try {
    const transition = await sql.begin(async (transaction) => {
      const lockedRows = await transaction.unsafe<(StoredPropertyCharacteristics & {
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
          LIMIT 1
          FOR UPDATE`,
        [id]
      );
      const locked = lockedRows[0];
      if (!locked) throw new Error("Property not found.");
      // Row versions also detect inline status/featured writes, which do not set updated_at.
      verifyPropertyEditVersion(formData, locked.property_edit_version);
      if (origenListado === "externo" && locked.origen_listado !== "externo") {
        throw new Error("property_legacy_origin_unavailable");
      }
      const characteristics = validatePropertyCharacteristics(formData, tipoPropiedad, locked);
      const nextResponsibleUserId = responsibilityInput.value;
      if (origenListado === "propio" && !nextResponsibleUserId) throw new Error("listing_responsibility_required");
      if (nextResponsibleUserId && !(await validateListingResponsibleProfessionalForUpdate(transaction, nextResponsibleUserId))) throw new Error("listing_responsibility_unavailable");

      // Keep historical characteristics and settings absent from the form untouched.
      const actualizadas = await transaction.unsafe<{ id: string }[]>(
        `UPDATE public.propiedades
            SET slug = $1,
                titulo = $2,
                descripcion = $3,
                municipio = $4,
                sector_comunidad = $5,
                precio = $6,
                tipo_negocio = $7,
                tipo_propiedad = $8,
                estado = $9,
                destacado = $10,
                origen_listado = $11,
                listing_responsible_user_id = $12::uuid,
                corredor_colaborador_nombre = $13,
                corredor_colaborador_empresa = $14,
                corredor_colaborador_contacto = $15,
                enlace_original = $16,
                permiso_publicar_web = $17,
                permiso_usar_fotos = $18,
                notas_internas = $19,
                formulario_showing_activo = $20,
                fecha_showing = $21,
                requiere_precalificacion = $22,
                placas_en_lease = $23,
                open_house_solar_question_enabled = $24,
                configuracion_formulario = CASE
                  WHEN configuracion_formulario IS NULL THEN
                    jsonb_build_object('notas_compradores', $25::text)
                  WHEN jsonb_typeof(configuracion_formulario) = 'object' THEN
                    configuracion_formulario || jsonb_build_object('notas_compradores', $25::text)
                  ELSE configuracion_formulario
                END
          WHERE id = $26::uuid
          RETURNING id::text`,
        [
          slug,
          titulo,
          descripcion,
          municipio,
          sectorComunidad || null,
          precio,
          tipoNegocio,
          tipoPropiedad,
          estado,
          destacado,
          origenListado,
          nextResponsibleUserId,
          corredorNombre || null,
          corredorEmpresa || null,
          corredorContacto || null,
          enlaceOriginal || null,
          permisoPublicar,
          permisoFotos,
          notasInternas || null,
          formularioShowingActivo,
          fechaShowing,
          requierePrecalificacion,
          placasEnLease,
          openHouseSolarQuestionEnabled,
          notasCompradores,
          id,
        ]
      );
      if (!actualizadas[0]) throw new Error("Property not found.");
      if (characteristics) await writePropertyCharacteristics(transaction, id, characteristics);
      await writeListingResponsibilityEvent(transaction, { propertyId: id, previousResponsibleUserId: locked.listing_responsible_user_id, nextResponsibleUserId, actorAdminUserId: access.user.id });

      const existingImageRows = await transaction.unsafe<{ url: string }[]>(
        `SELECT url
           FROM public.propiedad_imagenes
          WHERE propiedad_id = $1::uuid
          ORDER BY orden`,
        [id]
      );
      const existingImages = existingImageRows.map((row) => row.url);
      if (!haveSameOrderedPropertyImages(existingImages, imagenes)) {
        await transaction.unsafe(
          "DELETE FROM public.propiedad_imagenes WHERE propiedad_id = $1::uuid",
          [id]
        );
        for (let i = 0; i < imagenes.length; i++) {
          await transaction.unsafe(
            `INSERT INTO public.propiedad_imagenes (propiedad_id, url, orden)
             VALUES ($1::uuid, $2, $3)`,
            [id, imagenes[i], i + 1]
          );
        }
      }

      await syncPropertyTranslationIntents(transaction, {
        propertyId: id,
        title: titulo,
        description: descripcion,
        highlighted: destacado,
      });

      const registrations =
        locked.estado === "coming_soon" && estado === "disponible"
          ? await collectAvailabilityRegistrationsInTransaction(transaction, id)
          : null;
      const availabilityIntent = registrations
        ? await queueAvailabilityNotificationIntentsInTransaction(
            transaction,
            { id, slug, title: titulo },
            registrations
          )
        : null;
      return { previousStatus: locked.estado, availabilityIntent };
    });

    const availabilityDelivery = transition.availabilityIntent
      ? await deliverAvailabilityNotificationIntents(
          transition.availabilityIntent.dedupeKeys
        )
      : null;

    console.info("PROPERTY STATUS TRANSITION", {
      flow: "full_edit",
      propertyId: id,
      previousStatus: transition.previousStatus,
      newStatus: estado,
      availabilityIntent: transition.availabilityIntent
        ? {
            eligibleRegistrations:
              transition.availabilityIntent.eligibleRegistrations,
            inserted: transition.availabilityIntent.inserted,
            alreadyRecorded: transition.availabilityIntent.alreadyRecorded,
            skippedInvalidEmail:
              transition.availabilityIntent.skippedInvalidEmail,
          }
        : null,
      availabilityDelivery,
    });

    revalidatePath("/admin/propiedades");
    revalidatePublicProperties();
    revalidatePath(`/admin/propiedades/${id}/editar`);
    revalidatePath("/listados");
    revalidatePath("/");
    await revalidateEnglishProperty(id, slug);
  } catch (error) {
    if (error instanceof PropertyCharacteristicsError) return { error: "", characteristicsError: error.message };
    if (error instanceof Error && error.message === "property_legacy_origin_unavailable") {
      return { error: "Externo / referencia es un origen legado y no está disponible para este listado." };
    }
    if (error instanceof Error && (error.message === "listing_responsibility_required" || error.message === "listing_responsibility_unavailable")) return { error: "", listingResponsibleError: listingResponsibilityErrorMessage(error.message) };
    console.error("UPDATE PROPIEDAD ERROR:", error);
    return { error: "No se pudo actualizar la propiedad." };
  }

  redirect(`/admin/propiedades?ok=updated&id=${id}`);
}

export async function updatePropiedadEstadoAction(formData: FormData) {
  await requireAdminSession();

  const id = String(formData.get("id") || "").trim();
  const estado = String(formData.get("estado") || "").trim();

  if (!id) {
    throw new Error("No se encontró la propiedad.");
  }

  if (!estadosValidos.has(estado as never)) {
    throw new Error("Estado inválido.");
  }

  const transition = await updatePropertyStatusWithAvailabilityQueue({
    propertyId: id,
    newStatus: estado,
  });

  console.info("PROPERTY STATUS TRANSITION", {
    flow: "inline_status",
    propertyId: id,
    previousStatus: transition.previousStatus,
    newStatus: estado,
    availabilityQueue: transition.queue,
  });

  revalidatePath("/admin/propiedades");
  revalidatePublicProperties();
  revalidatePath("/listados");
  revalidatePath("/");

   return { ok: true };
}

export async function deletePropiedadAction(formData: FormData) {
  await requireAdminSession();

  const id = String(formData.get("id") || "").trim();
  const confirmacion = String(formData.get("confirmacion") || "").trim();

  if (!id) {
    throw new Error("No se encontró la propiedad.");
  }

  if (confirmacion !== "BORRAR") {
    throw new Error("Confirmación inválida.");
  }

  await sql`
    DELETE FROM propiedades
    WHERE id = ${id}
  `;
  
  revalidatePath("/admin/propiedades");
  revalidatePublicProperties();
  revalidatePath("/listados");
  revalidatePath("/");
  
  return {ok: true};
}

export async function toggleDestacadoAction(formData: FormData) {
  await requireAdminSession();

  const id = String(formData.get("id") || "").trim();
  const destacado = formData.get("destacado") === "true";

  if (!id) {
    throw new Error("No se encontró la propiedad.");
  }

  await sql`
    UPDATE propiedades
    SET destacado = ${destacado}
    WHERE id = ${id}
  `;

  revalidatePath("/admin/propiedades");
  revalidatePublicProperties();
  revalidatePath("/listados");
  revalidatePath("/");

  return { ok: true };
}
