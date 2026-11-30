import { getAdminSession } from "@/lib/admin/auth";
import { requireModuleAccess } from "@/lib/admin/access-context";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rate-limit";
import {
  SignatureDraftValidationError,
} from "@/lib/signatures/draft-application";
import { createSignatureDraftRuntime } from "@/lib/signatures/runtime";
import { sameSignerOrigin } from "@/lib/signatures/signer/origin";
import { MAX_SIGNATURE_SOURCE_BYTES } from "@/lib/signatures/storage";
import { normalizeSignatureDocumentType } from "@/lib/signatures/document-classification";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const HEADERS = {
  "Cache-Control": "private, no-store, max-age=0",
  "X-Content-Type-Options": "nosniff",
  "X-Robots-Tag": "noindex, nofollow, noarchive",
};

function response(body: Record<string, unknown>, status: number) {
  return Response.json(body, { status, headers: HEADERS });
}

function sameOrigin(request: Request) {
  return sameSignerOrigin(request);
}

function message(code: string) {
  const messages: Record<string, string> = {
    invalid_mime: "Selecciona un archivo PDF válido.",
    oversized_pdf: "El PDF excede el límite de 3 MB.",
    malformed_pdf: "El PDF está dañado o no puede verificarse.",
    encrypted_pdf: "Los PDF cifrados no son compatibles.",
    excessive_page_count: "El PDF excede el límite de 25 páginas.",
    xfa_not_supported: "Los formularios XFA no son compatibles.",
    embedded_files_not_supported: "El PDF contiene archivos adjuntos no permitidos.",
    javascript_not_supported: "El PDF contiene JavaScript no permitido.",
    actions_not_supported: "El PDF contiene acciones no permitidas.",
    existing_signature_not_supported: "El PDF ya contiene una firma digital.",
    signature_title_invalid: "Escribe un título válido.",
    signature_document_type_unknown: "Selecciona un tipo de documento válido.",
    signature_document_type_invalid: "Escribe un tipo de documento entre 2 y 120 caracteres.",
    signature_source_filename_invalid: "El nombre del archivo PDF no es válido.",
    signature_link_id_invalid: "El enlace opcional seleccionado no es válido.",
    signature_broker_unavailable: "No hay un corredor autorizado disponible para este documento.",
  };
  return messages[code] ?? "No se pudo crear el borrador de firma.";
}

function puertoRicoExpiration(value: FormDataEntryValue | null) {
  const date = String(value ?? "");
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    throw new SignatureDraftValidationError("signature_expiration_invalid");
  }
  const expiresAt = new Date(`${date}T23:59:59-04:00`);
  if (Number.isNaN(expiresAt.getTime()) || expiresAt.getTime() <= Date.now()) {
    throw new SignatureDraftValidationError("signature_expiration_invalid");
  }
  return expiresAt;
}

export async function POST(request: Request) {
  const session = await getAdminSession();
  if (!session) return response({ ok: false }, 401);
  try { await requireModuleAccess("signatures", "manage"); } catch { return response({ ok: false }, 403); }
  if (!sameOrigin(request)) return response({ ok: false }, 403);

  const rateLimit = await checkRateLimit({
    key: `signature_upload:${session.id}:${getClientIp(request)}`,
    // Keep an abuse guard without blocking normal independent requests and retries.
    limit: 100,
    windowMs: 60 * 60 * 1000,
  });
  if (!rateLimit.allowed) return rateLimitResponse();

  const formData = await request.formData().catch(() => null);
  const file = formData?.get("sourcePdf");
  if (!(file instanceof File) || file.size < 1) {
    return response({ ok: false, error: "Selecciona un archivo PDF." }, 400);
  }
  if (file.size > MAX_SIGNATURE_SOURCE_BYTES) {
    return response({ ok: false, error: "El PDF excede el límite de 3 MB." }, 413);
  }

  try {
    const runtime = createSignatureDraftRuntime();
    const documentType = normalizeSignatureDocumentType(String(formData?.get("documentType") ?? ""));
    if (!documentType) {
      return response({ ok: false, error: message("signature_document_type_invalid") }, 400);
    }
    const created = await runtime.drafts.createDraft({
      title: String(formData?.get("title") ?? ""),
      documentType,
      createdByAdminId: session.id,
      canonicalLeadId: String(formData?.get("canonicalLeadId") ?? "") || null,
      leadGroupId: String(formData?.get("leadGroupId") ?? "") || null,
      expiresAt: puertoRicoExpiration(formData?.get("expiresOn") ?? null),
      filename: file.name,
      mimeType: file.type,
      bytes: new Uint8Array(await file.arrayBuffer()),
      routingMode: (["parallel","sequential","grouped"] as const).includes(String(formData?.get("routingMode")) as never)
        ? String(formData?.get("routingMode")) as "parallel"|"sequential"|"grouped" : "parallel",
      requiresBrokerSignature: String(formData?.get("requiresBrokerSignature") ?? "") === "true",
      brokerCandidateId: String(formData?.get("brokerCandidateId") ?? "") || null,
    });
    return response(
      {
        ok: true,
        documentId: created.documentId,
        compatibility: created.compatibility,
      },
      201
    );
  } catch (error) {
    const diagnosticCode = error instanceof Error && /^[a-z0-9_:-]{1,120}$/i.test(error.message)
      ? error.message
      : "unknown_signature_draft_error";
    console.error("[signature-draft] request failed", diagnosticCode);
    if (error instanceof SignatureDraftValidationError) {
      return response({ ok: false, error: message(error.code) }, 400);
    }
    if (
      process.env.NODE_ENV !== "production" &&
      process.env.SIGNING_ISOLATED_ENVIRONMENT === "true"
    ) {
      return response({
        ok: false,
        error: error instanceof Error ? error.message : "signature_isolated_unknown_error",
      }, 500);
    }
    return response({ ok: false, error: "No se pudo crear el borrador." }, 500);
  }
}
