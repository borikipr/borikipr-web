import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { isSignerRuntimeEnabled } from "@/lib/signatures/public-config";
import { requireSignerRequestContext, sameSignerOrigin } from "@/lib/signatures/signer/request";
import { COMPLETION_RECEIPT_COOKIE_NAME, COMPLETION_RECEIPT_COOKIE_PATH, SIGNER_COOKIE_NAME, SIGNER_COOKIE_PATH, SIGNER_CSRF_COOKIE_NAME } from "@/lib/signatures/signer/cookie";
import { createCompletionReceipt, type CompletionReceipt } from "@/lib/signatures/signer/completion-receipt";

export async function POST(request: Request) {
  if (!isSignerRuntimeEnabled() || !sameSignerOrigin(request)) return new Response(null, { status: 404 });
  const form = await request.formData().catch(() => null);
  const csrfNonce = String(form?.get("csrf") ?? "");
  try {
    const signer = await requireSignerRequestContext({ csrfNonce });
    const result = await signer.runtime.domain.completeSignerParticipant({
      sessionId: signer.sessionId, sessionSecret: signer.sessionSecret, csrfNonce,
      idempotencyKey: randomUUID(),
    });
    let finalization: CompletionReceipt["finalization"] = result.allParticipantsCompleted ? "processing" : "awaiting_signers";
    // The signature completion is already persisted at this point. A temporary
    // finalization/delivery failure must not invite the signer to submit again.
    if (result.allParticipantsCompleted) {
      const { finalizeCompletedSignatureDocument } = await import("@/lib/signatures/signer/finalize");
      try {
        await finalizeCompletedSignatureDocument(result.documentId);
        finalization = "completed";
      } catch {
        finalization = "pending";
      }
    } else {
      try {
        const { createSignatureDeliveryRuntime } = await import("@/lib/signatures/runtime");
        await createSignatureDeliveryRuntime().delivery.releaseNextRoutingGroup({
          documentVersionId:result.documentVersionId,locale:"es-PR",
        });
      } catch {
        // The recipient's saved participation remains successful. The request
        // status and delivery state are managed separately by the sender.
      }
    }
    const response = request.headers.get("accept")?.includes("application/json")
      ? new NextResponse(null, { status: 204 })
      : NextResponse.redirect(new URL("/firmar/completado", request.url), 303);
    response.cookies.set(COMPLETION_RECEIPT_COOKIE_NAME, createCompletionReceipt({
      documentId: result.documentId,
      documentVersionId: result.documentVersionId,
      finalization,
    }), {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "strict",
      path: COMPLETION_RECEIPT_COOKIE_PATH,
      maxAge: 20 * 60,
    });
    response.cookies.set(SIGNER_COOKIE_NAME, "", { path: SIGNER_COOKIE_PATH, maxAge: 0 });
    response.cookies.set(SIGNER_CSRF_COOKIE_NAME, "", { path: SIGNER_COOKIE_PATH, maxAge: 0 });
    return response;
  } catch (error) {
    if (error instanceof Error && error.message === "signature_required_fields_incomplete") {
      return new Response(null, { status: 409 });
    }
    return new Response(null, { status: 400 });
  }
}
