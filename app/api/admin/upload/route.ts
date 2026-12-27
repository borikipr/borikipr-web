import { matchesDeclaredType } from "@/lib/admin/media-upload";
import { handleMedia } from "@/lib/admin/media-storage";
import { NextResponse } from "next/server";
import { uploadImageToR2 } from "@/lib/r2";
import { SESSION_COOKIE, verifyAdminSessionValue } from "@/lib/admin/auth";
import { sameSignerOrigin } from "@/lib/signatures/signer/origin";
import { requireAdminAccess, requireModuleAccess } from "@/lib/admin/access-context";
import { requireSuperAdmin } from "@/lib/admin/access-context";
import { sql } from "@/lib/db";

export const runtime = "nodejs";

const ALLOWED_IMAGE_TYPES = new Set([
  "image/jpeg",
  "image/png",
  "image/webp",
  "image/jpg",
]);
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-5][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export async function POST(request: Request) {
  try {
    if (!sameSignerOrigin(request)) {
      return NextResponse.json({ ok: false, error: "Origen no autorizado." }, { status: 403 });
    }
    const cookieHeader = request.headers.get("cookie") || "";
    const sessionCookie = cookieHeader
      .split(";")
      .map((part) => part.trim())
      .find((part) => part.startsWith(`${SESSION_COOKIE}=`));

    const sessionValue = sessionCookie
      ? decodeURIComponent(sessionCookie.split("=").slice(1).join("="))
      : null;

    const adminUser = await verifyAdminSessionValue(sessionValue);

    if (!adminUser) {
      return NextResponse.json(
        { ok: false, error: "No autorizado." },
        { status: 401 }
      );
    }
    try { await requireAdminAccess(); }
    catch { return NextResponse.json({ ok: false, error: "No autorizado." }, { status: 401 }); }

    const formData = await request.formData();
    const purpose = String(formData.get("purpose") || "property");
    const files = formData.getAll("files").filter((item): item is File => item instanceof File);

    if (purpose !== "property" && purpose !== "testimonial" && purpose !== "profile" && purpose !== "team-profile") {
      return NextResponse.json({ ok: false, error: "Destino de carga no válido." }, { status: 400 });
    }
    if (purpose === "team-profile") {
      const targetId = String(formData.get("targetId") || "");
      if (!UUID_PATTERN.test(targetId)) return NextResponse.json({ ok: false, error: "Destino de perfil no válido." }, { status: 400 });
      let actor;
      try { actor = await requireSuperAdmin(); }
      catch { return NextResponse.json({ ok: false, error: "No tienes acceso para esta carga." }, { status: 403 }); }
      if (actor.user.id === targetId) return NextResponse.json({ ok: false, error: "Usa Mi perfil para actualizar tu propia foto." }, { status: 403 });
      const target = await sql<{ account_state: "pending_setup" | "active" | "disabled" }[]>`
        SELECT account_state FROM public.admin_users WHERE id=${targetId}::uuid LIMIT 1
      `;
      if (!target[0]) return NextResponse.json({ ok: false, error: "Destino de perfil no encontrado." }, { status: 404 });
      if (target[0].account_state === "disabled") return NextResponse.json({ ok: false, error: "Esta cuenta está deshabilitada." }, { status: 403 });
    } else if (purpose !== "profile") {
      try { await requireModuleAccess(purpose === "property" ? "properties" : "testimonials", "manage"); }
      catch { return NextResponse.json({ ok: false, error: "No tienes acceso para esta carga." }, { status: 403 }); }
    }

    if (purpose === "property" || purpose === "testimonial") {
      const file = files[0];
      if (files.length > 1) {
        return NextResponse.json({ ok: false }, { status: 415 });
      }
      const folder = purpose === "testimonial" ? "testimonios" : "propiedades";
      return await handleMedia(formData, folder, adminUser.id, file);
    }

    if (files.length === 0) {
      return NextResponse.json(
        { ok: false, error: "No se recibieron archivos." },
        { status: 400 }
      );
    }

    if (files.length > 1) return NextResponse.json({ ok: false }, { status: 400 });
    const file = files[0];
    if (!ALLOWED_IMAGE_TYPES.has(file.type) || file.size > 5 * 1024 * 1024 ||
        !matchesDeclaredType(file.type, new Uint8Array(await file.slice(0, 16).arrayBuffer()))) {
      return NextResponse.json({ ok: false, error: "Selecciona una imagen válida de hasta 5 MB." }, { status: 400 });
    }
    const url = await uploadImageToR2(file, "perfiles");
    return NextResponse.json({ ok: true, urls: [url] });
  } catch {
    return NextResponse.json(
      { ok: false, error: "No se pudieron subir las imágenes." },
      { status: 500 }
    );
  }
}
