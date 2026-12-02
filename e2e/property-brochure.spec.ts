import { expect, test, type BrowserContext } from "@playwright/test";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { signAdminSessionPayload } from "../lib/admin/auth-core";

const base = process.env.E2E_BASE_URL;
const secret = process.env.E2E_PROPERTY_FIXTURE_SESSION_SECRET;
const isolated = Boolean(
  process.env.E2E_PROPERTY_BROCHURE_FIXTURE === "1" &&
  secret && base && ["localhost", "127.0.0.1"].includes(new URL(base).hostname),
);

const propertyId = "20000000-0000-4000-8000-000000000010";
const brochureUrl = (id: string) => `/api/admin/propiedades/${id}/brochure`;

async function signIn(context: BrowserContext, authorized: boolean) {
  await context.addCookies([{
    name: "boriki_admin_session", url: base!,
    value: signAdminSessionPayload({
      adminId: authorized ? "10000000-0000-4000-8000-000000000001" : "10000000-0000-4000-8000-000000000002",
      username: authorized ? "property-fixture" : "brochure-without-access",
      sessionVersion: 1,
      expiresAt: Math.floor(Date.now() / 1000) + 600,
    }, secret!),
  }]);
}

test.describe("descarga administrativa del folleto en PGlite local", () => {
  test.skip(!isolated, "Requires the local brochure database fixture and synthetic sessions.");

  test("entrega el folleto de una propiedad revisada con los encabezados y nombre existentes", async ({ context }) => {
    await signIn(context, true);
    const response = await context.request.get(brochureUrl(propertyId));
    expect(response.status()).toBe(200);
    expect(response.headers()).toMatchObject({
      "content-type": "application/pdf",
      "content-disposition": 'inline; filename="fase6-casa-brochure.pdf"',
      "cache-control": "private, no-store",
      "x-robots-tag": "noindex",
      "x-content-type-options": "nosniff",
    });
    const download = getDocument({ data: new Uint8Array(await response.body()), useSystemFonts: true });
    try {
      const pdf = await download.promise;
      expect(pdf.numPages).toBe(2);
      const cover = await pdf.getPage(1);
      const content = (await cover.getTextContent()).items
        .flatMap((item) => "str" in item ? [item.str] : [])
        .join(" ").replace(/\s+/g, " ");
      expect(content).toContain("Casa Fase 6");
      expect(content).toContain("HABITACIONES 3 BAÑOS 2 ESTACIONAMIENTOS 2");
      expect(content).toContain("ÁREA DE CONSTRUCCIÓN 1,500 ft² ÁREA DE TERRENO 500 m²");
    } finally {
      await download.destroy();
    }
  });

  test("conserva 401 sin sesión y 403 sin permiso para propiedades", async ({ context }) => {
    const anonymous = await context.request.get(brochureUrl(propertyId));
    expect(anonymous.status()).toBe(401);
    expect(await anonymous.json()).toEqual({ ok: false, error: "No autorizado." });
    await signIn(context, false);
    const forbidden = await context.request.get(brochureUrl(propertyId));
    expect(forbidden.status()).toBe(403);
    expect(await forbidden.json()).toEqual({ ok: false, error: "Acceso denegado." });
  });

  test("conserva 404 para propiedades inexistentes y 500 para un error de generación", async ({ context }) => {
    await signIn(context, true);
    for (const id of ["invalid", "20000000-0000-4000-8000-000000000099"]) {
      const missing = await context.request.get(brochureUrl(id));
      expect(missing.status()).toBe(404);
      expect(await missing.json()).toEqual({ ok: false, error: "Propiedad no encontrada." });
    }
    const unencodableQr = await context.request.get(brochureUrl("20000000-0000-4000-8000-000000000011"));
    expect(unencodableQr.status()).toBe(500);
    expect(await unencodableQr.json()).toEqual({ ok: false, error: "No se pudo generar el brochure." });
  });
});
