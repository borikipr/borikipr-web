import { test, expect, type Page } from "@playwright/test";
import { signAdminSessionPayload } from "../lib/admin/auth-core";
import { propertyTypes } from "../lib/property-characteristics";

const base = process.env.E2E_BASE_URL;
const secret = process.env.E2E_PROPERTY_FIXTURE_SESSION_SECRET;
const isolated = Boolean(
  process.env.E2E_PROPERTY_CHARACTERISTICS_FIXTURE === "1" &&
  secret && base && ["localhost", "127.0.0.1"].includes(new URL(base).hostname),
);

async function fieldScreenshot(page: Page, title: string) {
  const fieldset = page.getByRole("group", { name: "Características físicas" });
  const path = test.info().outputPath(`${title}.png`);
  await fieldset.locator("..").screenshot({
    path,
    // Keep the sticky header from covering the first label in a tall mobile crop.
    style: ".admin-app > header { position: static !important; }",
  });
  await test.info().attach(title, { path, contentType: "image/png" });
}

test.describe("administración de características en PGlite local", () => {
  test.skip(!isolated, "Requires the dedicated local disposable property fixture and its synthetic session.");

  test.beforeEach(async ({ context }) => {
    await context.addCookies([{
      name: "boriki_admin_session", url: base!,
      value: signAdminSessionPayload({
        adminId: "10000000-0000-4000-8000-000000000001",
        username: "property-fixture", sessionVersion: 1,
        expiresAt: Math.floor(Date.now() / 1000) + 600,
      }, secret!),
    }]);
  });

  test("conserva el acceso autenticado", async ({ page, context }) => {
    await context.clearCookies();
    await page.goto("/admin/propiedades/nueva");
    await expect(page).toHaveURL(/\/admin\/login/);
  });

  test("alta: matriz dinámica, ceros, superficies y persistencia", async ({ page }, info) => {
    await page.goto("/admin/propiedades/nueva");
    const type = page.getByLabel("Tipo de propiedad");
    const bedrooms = page.getByLabel(/Habitaciones/);
    const parking = page.getByLabel(/Estacionamientos/);
    const land = page.locator("[name=area_terreno_valor]");
    for (const option of propertyTypes) {
      await type.selectOption(option);
      await expect(bedrooms).toHaveCount(["Casa", "Condominio", "Apartamento"].includes(option) ? 1 : 0);
      await expect(parking).toHaveValue("");
      await expect(land).toHaveValue("");
      await expect(page.getByRole("group", { name: "Área de construcción (opcional)" })).toBeVisible();
      await expect(page.getByText("Construcciones y mejoras, si aplica")).toHaveCount(option === "Terreno" ? 1 : 0);
      await fieldScreenshot(page, option.toLowerCase());
    }
    await type.selectOption("Terreno");
    await land.fill("2.5001");
    await page.locator("[name=area_terreno_unidad]").selectOption("cuerda");
    await page.locator("[name=area_terreno_aproximada]").check();
    await parking.fill("0");
    await fieldScreenshot(page, "cero-y-cuerdas");
    await type.selectOption("Casa");
    await expect(land).toHaveValue("2.5001");
    await expect(page.locator("[name=area_terreno_unidad]")).toHaveValue("cuerda");
    await page.locator("[name=titulo]").fill(`Casa sintética ${info.project.name}`);
    await page.locator("[name=descripcion]").fill("Descripción para la prueba aislada");
    await page.locator("[name=municipio]").selectOption("Ponce");
    await page.locator("[name=precio]").fill("100000");
    await page.locator("[name=tipo_negocio]").selectOption("venta");
    await page.locator("select[name=listing_responsible_user_id]").selectOption({ index: 1 });
    await page.locator("[name=area_construccion_valor]").fill("1.12345");
    await page.locator("[name=area_construccion_unidad]").selectOption("ft2");
    await page.getByRole("button", { name: "Crear propiedad" }).click();
    await expect(page.getByRole("alert").filter({ hasText: "4 decimales" })).toBeVisible();
    await expect(page.locator("[name=precio]")).toHaveValue("100000");
    await page.locator("[name=area_construccion_valor]").fill("1500");
    await page.getByRole("button", { name: "Crear propiedad" }).click();
    await page.waitForURL(/ok=created&id=/);
    const id = new URL(page.url()).searchParams.get("id");
    await page.goto(`/admin/propiedades/${id}/editar`);
    await expect(parking).toHaveValue("0");
    await expect(bedrooms).toHaveValue("");
    await expect(land).toHaveValue("2.5001");
    await expect(page.locator("[name=area_terreno_aproximada]")).toBeChecked();
    await expect(page.getByText("Revisar y guardar las características")).toHaveCount(0);
    await land.clear();
    await expect(page.locator("[name=area_terreno_unidad]")).toHaveValue("");
    await expect(page.locator("[name=area_terreno_aproximada]")).not.toBeChecked();
    await page.getByRole("button", { name: "Guardar cambios" }).click();
    await page.waitForURL(/ok=updated&id=/);
    await page.goto(`/admin/propiedades/${id}/editar`);
    await expect(land).toHaveValue("");
    await expect(page.locator("[name=area_terreno_unidad]")).toHaveValue("");
    await expect(page.locator("[name=area_terreno_aproximada]")).not.toBeChecked();
  });

  test("edición: revisión histórica, transición y rechazo de guardado obsoleto", async ({ page, context }, info) => {
    const id = `20000000-0000-4000-8000-00000000000${info.project.name.includes("mobile") ? 2 : 1}`;
    const path = `/admin/propiedades/${id}/editar`;
    await page.goto(path);
    await page.locator("[name=precio]").fill("110000");
    await page.getByRole("button", { name: "Guardar cambios" }).click();
    await page.waitForURL(/ok=updated&id=/);
    await page.goto(path);
    await expect(page.locator("[name=precio]")).toHaveValue("110000");
    const stale = await context.newPage();
    await stale.goto(path);
    const type = page.getByLabel("Tipo de propiedad");
    const bedrooms = page.getByLabel(/Habitaciones/);
    await expect(bedrooms).toHaveValue("2");
    await expect(bedrooms).toBeDisabled();
    await expect(page.getByText("Superficie anterior sin clasificar:")).toBeVisible();
    await fieldScreenshot(page, "historica");
    await page.getByRole("checkbox", { name: "Revisar y guardar las características" }).check();
    await type.selectOption("Terreno");
    await expect(bedrooms).toHaveCount(0);
    const confirmation = page.getByLabel(/Confirmo que las habitaciones guardadas/);
    await expect(confirmation).toBeVisible();
    const screenshot = info.outputPath("confirmacion-transicion.png");
    await confirmation.locator("..").screenshot({
      path: screenshot, style: ".admin-app > header { position: static !important; }",
    });
    await info.attach("confirmación de transición", { path: screenshot, contentType: "image/png" });
    await confirmation.check();
    await page.getByRole("button", { name: "Guardar cambios" }).click();
    await page.waitForURL(/ok=updated&id=/);

    await stale.getByRole("button", { name: "Guardar cambios" }).click();
    await expect(stale.getByRole("alert").filter({ hasText: "Otra edición cambió esta propiedad" })).toBeVisible();
    await stale.close();

    await page.goto(path);
    await expect(type).toHaveValue("Terreno");
    await type.selectOption("Casa");
    await expect(bedrooms).toHaveValue("2");
    await page.getByLabel(/Revisé las habitaciones recuperadas/).check();
    await page.getByRole("button", { name: "Guardar cambios" }).click();
    await page.waitForURL(/ok=updated&id=/);
    await page.goto(path);
    await expect(type).toHaveValue("Casa");
    await expect(bedrooms).toHaveValue("2");
  });
});
