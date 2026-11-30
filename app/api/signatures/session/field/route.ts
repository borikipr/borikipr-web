import { randomUUID } from "node:crypto";
import { NextResponse } from "next/server";
import { isSignerRuntimeEnabled } from "@/lib/signatures/public-config";
import { requireSignerRequestContext, sameSignerOrigin } from "@/lib/signatures/signer/request";
import type { DrawnStroke } from "@/lib/signatures/prototype/types";
import { isSignatureStyleId } from "@/lib/signatures/signature-styles";

function parseStrokes(value: FormDataEntryValue | null): readonly DrawnStroke[] {
  if (typeof value !== "string" || value.length > 100_000) throw new Error("signature_strokes_invalid");
  const parsed: unknown = JSON.parse(value);
  if (!Array.isArray(parsed)) throw new Error("signature_strokes_invalid");
  return parsed as readonly DrawnStroke[];
}

export async function POST(request: Request) {
  if (!isSignerRuntimeEnabled() || !sameSignerOrigin(request)) return new Response(null, { status: 404 });
  const form = await request.formData().catch(() => null);
  if (!form) return new Response(null, { status: 400 });
  const csrfNonce = String(form.get("csrf") ?? "");
  try {
    const signer = await requireSignerRequestContext({ csrfNonce });
    const method = String(form.get("method") ?? "");
    const aspect = form.get("drawingAspectRatio");
    const value = method === "drawn"
      ? { method: "drawn" as const, strokes: parseStrokes(form.get("strokes")),
        ...(aspect ? { aspectRatio: Number(aspect) } : {}) }
      : method === "date"
        ? { method: "date" as const, value: String(form.get("value") ?? "") }
        : method === "text"
          ? { method: "text" as const, value: String(form.get("value") ?? "") }
          : (() => {
              const rawStyle = String(form.get("style") ?? "");
              if (rawStyle && !isSignatureStyleId(rawStyle)) throw new Error("signature_style_invalid");
              const style = isSignatureStyleId(rawStyle) ? rawStyle : undefined;
              return {
                method: "typed" as const,
                value: String(form.get("value") ?? ""),
                ...(style ? { style } : {}),
              };
            })();
    await signer.runtime.domain.submitSignerField({
      sessionId: signer.sessionId, sessionSecret: signer.sessionSecret, csrfNonce,
      fieldId: String(form.get("fieldId") ?? ""), value, idempotencyKey: randomUUID(),
    });
    return request.headers.get("accept")?.includes("application/json")
      ? new Response(null, { status: 204 })
      : NextResponse.redirect(new URL("/firmar/sesion", request.url), 303);
  } catch (error) {
    if (error instanceof Error && error.message === "signature_field_text_does_not_fit") {
      return new Response(null, { status: 422 });
    }
    return new Response(null, { status: 400 });
  }
}
