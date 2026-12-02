import { expect, test, type BrowserContext, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { getDocument } from "pdfjs-dist/legacy/build/pdf.mjs";
import { signAdminSessionPayload } from "../lib/admin/auth-core";

const base = process.env.E2E_BASE_URL;
const secret = process.env.E2E_PROPERTY_FIXTURE_SESSION_SECRET;
const isolated = Boolean(process.env.E2E_PROPERTY_BROCHURE_FIXTURE === "1" && secret && base &&
  ["localhost", "127.0.0.1"].includes(new URL(base).hostname));

const fields = (page: Page, name: string) => page.locator(`[name="${name}"]`);
const inventory = "/admin/propiedades";
const card = (page: Page, title: string) => page.locator("article").filter({ has: page.getByRole("heading", { name: title, exact: true }) });
const facts = (page: Page) => page.locator('[data-property-section="facts"]');

async function coverText(bytes: Buffer) {
  const task = getDocument({ data: new Uint8Array(bytes), useSystemFonts: true });
  try {
    const pdf = await task.promise;
    const cover = await pdf.getPage(1);
    return (await cover.getTextContent()).items.flatMap((item) => "str" in item ? [item.str] : []).join(" ").replace(/\s+/g, " ");
  } finally {
    await task.destroy();
  }
}

async function brochureText(context: BrowserContext, id: string) {
  const response = await context.request.get(`/api/admin/propiedades/${id}/brochure`);
  expect(response.status()).toBe(200);
  return coverText(await response.body());
}

const examples = [
  { type: "Casa", input: { habitaciones_confirmadas: "3", banos_confirmados: "2", estacionamientos_confirmados: "0",
    area_construccion_valor: "1500", area_construccion_unidad: "ft2", area_terreno_valor: "500", area_terreno_unidad: "m2" },
    es: ["Habitaciones 3", "Baños 2", "Estacionamientos 0", "Área de construcción 1,500 ft²", "Área de terreno 500 m²"],
    en: ["Bedrooms 3", "Bathrooms 2", "Parking spaces 0", "Construction area 1,500 ft²", "Land area 500 m²"] },
  { type: "Apartamento", input: {}, es: [], en: [] },
  { type: "Condominio", input: { habitaciones_confirmadas: "0" }, es: ["Habitaciones 0"], en: ["Bedrooms 0"] },
  { type: "Terreno", input: { area_terreno_valor: "21", area_terreno_unidad: "cuerda" },
    es: ["Área de terreno Aprox. 21 cuerdas"], en: ["Land area Approx. 21 cuerdas"] },
  { type: "Comercial", input: { banos_confirmados: "2", estacionamientos_confirmados: "6",
    area_construccion_valor: "2400", area_construccion_unidad: "ft2" },
    es: ["Baños 2", "Estacionamientos 6", "Área de construcción 2,400 ft²"],
    en: ["Bathrooms 2", "Parking spaces 6", "Construction area 2,400 ft²"] },
];

test.describe("ciclo integrado del inventario local", () => {
  test.skip(!isolated, "Requires the disposable property inventory and synthetic session.");
  test.describe.configure({ timeout: 120_000 });
  test.beforeEach(async ({ context }) => {
    await context.addCookies([{
      name: "boriki_admin_session", url: base!,
      value: signAdminSessionPayload({
        adminId: "10000000-0000-4000-8000-000000000001", username: "property-fixture",
        sessionVersion: 1, expiresAt: Math.floor(Date.now() / 1000) + 600,
      }, secret!),
    }]);
  });

  for (const example of examples) {
    test(`alta y edición desde el inventario para ${example.type}`, async ({ page, context }, info) => {
      const title = `Fase 8A ${example.type} ${info.project.name}`;
      await page.goto(inventory);
      await expect(page.getByRole("region", { name: "Resumen del inventario" })).toBeVisible();
      await page.getByRole("link", { name: "Nueva propiedad" }).click();
      await fields(page, "titulo").fill(title);
      await fields(page, "descripcion").fill("Descripción sintética de integración.");
      await fields(page, "municipio").selectOption("Ponce");
      await fields(page, "precio").fill("100000");
      const rental = example.type === "Apartamento";
      await fields(page, "tipo_negocio").selectOption(rental ? "renta" : "venta");
      await fields(page, "tipo_propiedad").selectOption(example.type);
      await fields(page, "listing_responsible_user_id").selectOption({ index: 1 });
      for (const [name, value] of Object.entries(example.input)) {
        if (name.endsWith("_unidad")) await fields(page, name).selectOption(value);
        else await fields(page, name).fill(value);
      }
      if (example.type === "Terreno") await fields(page, "area_terreno_aproximada").check();
      await page.getByRole("button", { name: "Crear propiedad" }).click();
      await page.waitForURL(/\/admin\/propiedades\?ok=created&id=/);
      const id = new URL(page.url()).searchParams.get("id")!;
      const created = card(page, title);
      await expect(created).toContainText(example.type);
      await expect(created).toContainText(rental ? "Alquiler" : "Venta");
      await expect(created).toContainText("0 interacciones");
      await expect(created.getByRole("link", { name: `Ver contactos de ${title}` })).toContainText("0 contactos");
      await created.getByRole("button", { name: "Editar" }).click();
      const slug = await fields(page, "slug").inputValue();
      for (const [name, value] of Object.entries(example.input)) await expect(fields(page, name)).toHaveValue(value);
      await expect(page.getByText("Revisar y guardar las características")).toHaveCount(0);
      const bedroomField = fields(page, "habitaciones_confirmadas");
      if (rental) await expect(bedroomField).toHaveValue("");
      if (example.type === "Terreno" || example.type === "Comercial") await expect(bedroomField).toHaveCount(0);
      if (example.type === "Terreno") await expect(fields(page, "area_terreno_aproximada")).toBeChecked();
      await fields(page, "precio").fill("110000");
      await page.getByRole("button", { name: "Guardar cambios" }).click();
      await page.waitForURL(/\/admin\/propiedades\?ok=updated&id=/);
      await expect(card(page, title)).toContainText("$110,000");
      await card(page, title).getByRole("button", { name: "Editar" }).click();
      await expect(fields(page, "precio")).toHaveValue("110000");
      for (const [name, value] of Object.entries(example.input)) await expect(fields(page, name)).toHaveValue(value);

      for (const [prefix, expected] of [["/listados", example.es], ["/en/listings", example.en]] as const) {
        expect((await page.goto(`${prefix}/${slug}`))?.status()).toBe(200);
        const cells = facts(page).locator(":scope > div");
        await expect(cells).toHaveCount(expected.length + 2);
        for (const [index, entry] of expected.entries()) {
          expect((await cells.nth(index + 2).locator("p").allTextContents()).join(" ")).toBe(entry);
        }
        if (example.type === "Casa") {
          const property = await page.locator('script[type="application/ld+json"]').evaluateAll((scripts) =>
            scripts.flatMap((script) => JSON.parse(script.textContent ?? "{}")).find((item) => item["@type"] === "Offer")?.itemOffered);
          expect(property).toMatchObject({ numberOfBedrooms: 3, numberOfBathroomsTotal: 2, floorSize: { value: 1500, unitCode: "FTK" } });
        }
        await page.goto(`${prefix}?q=${encodeURIComponent(title)}`);
        await expect(card(page, title)).toBeVisible();
        if (example.type === "Casa") await expect(card(page, title)).toContainText("1,500 ft²");
        if (example.type === "Casa" || rental) {
          await page.goto(`${prefix}?q=${encodeURIComponent(title)}&habitaciones=${rental ? "0" : "2%2B"}`);
          await expect(card(page, title)).toHaveCount(rental ? 0 : 1);
        }
      }
      const pdf = await brochureText(context, id);
      for (const entry of example.es) expect(pdf).toContain(entry.toUpperCase().replace("APROX.", "Aprox.")
        .replace("FT²", "ft²").replace("M²", "m²").replace("CUERDAS", "cuerdas"));
      if (rental) expect(pdf).not.toMatch(/HABITACIONES|BAÑOS|ESTACIONAMIENTOS|ÁREA DE/);
      if (example.type === "Terreno" || example.type === "Comercial") expect(pdf).not.toContain("HABITACIONES");
      if (rental) {
        await page.goto(`${inventory}/${id}/editar`);
        await fields(page, "estado").selectOption("rentada");
        await page.getByRole("button", { name: "Guardar cambios" }).click();
        await page.waitForURL(/ok=updated&id=/);
        await expect(card(page, title)).toContainText("Alquilada");
        await page.goto(`/en/listings/${slug}`);
        await expect(facts(page)).toContainText("Rented");
      }
    });
  }

  test("revisión histórica y transiciones de tipo llegan a la ficha y al PDF", async ({ page, context }) => {
    for (const [prefix, priority, soon, contract] of [
      ["/listados", "/properties/fase6-proximamente/registro-prioritario", "Próximamente", "Bajo contrato"],
      ["/en/listings", "/en/listings/fase6-proximamente/priority-registration", "Coming soon", "Under contract"],
    ]) {
      await page.goto(`${prefix}/fase6-proximamente`);
      await expect(facts(page)).toContainText(soon);
      await expect(page.locator(`a[href="${priority}"]`)).toBeVisible();
      await page.goto(`${prefix}/fase6-cero-banos`);
      await expect(facts(page)).toContainText(contract);
    }
    await page.goto(`${inventory}?q=Hacienda%20Monte%20Carmelo`);
    await card(page, "Hacienda Monte Carmelo").getByRole("button", { name: "Editar" }).click();
    await expect(fields(page, "banos_confirmados")).toHaveValue("");
    await expect(fields(page, "estacionamientos_confirmados")).toHaveValue("");
    const haciendaSlug = await fields(page, "slug").inputValue();
    await page.getByRole("checkbox", { name: "Revisar y guardar las características" }).check();
    await fields(page, "area_terreno_valor").fill("21");
    await fields(page, "area_terreno_unidad").selectOption("cuerda");
    await fields(page, "area_terreno_aproximada").check();
    await page.getByRole("button", { name: "Guardar cambios" }).click();
    await page.waitForURL(/ok=updated&id=/);
    const haciendaId = new URL(page.url()).searchParams.get("id")!;
    expect(await brochureText(context, haciendaId)).toContain("ÁREA DE TERRENO Aprox. 21 cuerdas");
    await page.goto(`/en/listings/${haciendaSlug}`);
    await expect(facts(page)).toContainText("Approx. 21 cuerdas");

    await page.goto(`${inventory}?q=Coto%20Laurel`);
    await card(page, "Coto Laurel").getByRole("button", { name: "Editar" }).click();
    await expect(fields(page, "habitaciones_confirmadas")).toHaveValue("2");
    const slug = await fields(page, "slug").inputValue();
    const id = page.url().split("/").at(-2)!;
    await page.getByRole("checkbox", { name: "Revisar y guardar las características" }).check();
    await fields(page, "estacionamientos_confirmados").fill("0");
    await page.getByRole("button", { name: "Guardar cambios" }).click();
    await page.waitForURL(/ok=updated&id=/);
    expect(await brochureText(context, id)).toContain("HABITACIONES 2 BAÑOS 1 ESTACIONAMIENTOS 0");

    for (const type of ["Terreno", "Casa", "Comercial", "Casa"]) {
      await card(page, "Coto Laurel").getByRole("button", { name: "Editar" }).click();
      await fields(page, "tipo_propiedad").selectOption(type);
      const confirm = page.getByLabel(type === "Casa" ? "Revisé las habitaciones recuperadas" : "Confirmo que las habitaciones guardadas", { exact: false });
      await expect(confirm).toBeVisible();
      await confirm.check();
      await page.getByRole("button", { name: "Guardar cambios" }).click();
      await page.waitForURL(/ok=updated&id=/);
      const pdf = await brochureText(context, id);
      if (type === "Casa") expect(pdf).toContain("HABITACIONES 2");
      else expect(pdf).not.toContain("HABITACIONES");
      const inventoryUrl = page.url();
      await page.goto(`/listados/${slug}`);
      await expect(facts(page).getByText("Habitaciones", { exact: true })).toHaveCount(type === "Casa" ? 1 : 0);
      await page.goto(inventoryUrl);
    }
    await card(page, "Coto Laurel").getByRole("button", { name: "Editar" }).click();
    await fields(page, "habitaciones_confirmadas").clear();
    await page.getByRole("button", { name: "Guardar cambios" }).click();
    await page.waitForURL(/ok=updated&id=/);
    expect(await brochureText(context, id)).not.toContain("HABITACIONES");
    await page.goto(`/en/listings/${slug}`);
    await expect(facts(page)).toContainText("Sold");
    await expect(facts(page).getByText("Bedrooms", { exact: true })).toHaveCount(0);
  });

  test("el menú del inventario abre el PDF autorizado", async ({ page, context }) => {
    const id = "20000000-0000-4000-8000-000000000010";
    await page.goto(inventory);
    await page.getByRole("button", { name: "Acciones de Casa Fase 6" }).click();
    // The route serves inline PDFs. Force attachment only in Chromium's test harness
    // so the actual menu action can be checked without depending on its native viewer.
    await context.route(`**/api/admin/propiedades/${id}/brochure`, async (route) => {
      const response = await route.fetch();
      expect(response.status()).toBe(200);
      expect(response.headers()["content-disposition"]).toBe('inline; filename="fase6-casa-brochure.pdf"');
      await route.fulfill({ response, headers: { ...response.headers(),
        "content-disposition": 'attachment; filename="fase6-casa-brochure.pdf"',
      } });
    });
    const completed = page.waitForEvent("download");
    await page.getByText("Generar brochure", { exact: true }).click();
    const download = await completed;
    expect(download.suggestedFilename()).toBe("fase6-casa-brochure.pdf");
    expect(await download.failure()).toBeNull();
    const text = await coverText(await readFile((await download.path())!));
    expect(text).toContain("ÁREA DE CONSTRUCCIÓN 1,500 ft² ÁREA DE TERRENO 500 m²");
  });
});
