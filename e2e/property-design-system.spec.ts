import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { signAdminSessionPayload } from "../lib/admin/auth-core";

const base = process.env.E2E_BASE_URL;
const secret = process.env.E2E_PROPERTY_FIXTURE_SESSION_SECRET;
const enabled = base && secret && process.env.E2E_PROPERTY_BROCHURE_FIXTURE === "1" &&
  ["localhost", "127.0.0.1"].includes(new URL(base).hostname);
const inventory = "/admin/propiedades";

async function expectReflow(page: Page) {
  for (const [width, height] of [[1920,1080], [1440,900], [1366,768], [1024,768], [768,1024], [390,844], [360,800], [844,390]]) {
    await page.setViewportSize({ width, height });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${width}×${height}`).toBe(0);
  }
}

test.describe("Diseño del módulo real de Propiedades", () => {
  test.skip(!enabled, "Requiere el fixture local de propiedades y su sesión desechable.");
  test.beforeEach(async ({ context }) => {
    await context.addCookies([{ name: "boriki_admin_session", url: base!, value: signAdminSessionPayload({
      adminId: "10000000-0000-4000-8000-000000000001", username: "property-fixture",
      sessionVersion: 1, expiresAt: Math.floor(Date.now() / 1000) + 600,
    }, secret!) }]);
  });

  test("inventario, filtros GET, reflujo y navegación activa", async ({ page }) => {
    await page.setViewportSize({ width: 1440, height: 900 });
    await page.goto(inventory);
    await expect(page.locator('a[aria-current="page"][href="/admin/propiedades"]:visible')).toHaveCount(1);
    const first = page.locator("article").first();
    await expect(first).toBeVisible();
    await expectReflow(page);
    const filters = page.getByRole("form", { name: "Filtrar propiedades" });
    for (const control of await filters.locator("input, select, button").all()) {
      const box = await control.boundingBox();
      expect(box && box.x >= 0 && box.x + box.width <= 844 && box.height >= 44).toBe(true);
    }
    await page.getByRole("searchbox").fill("sin-coincidencias-del-piloto");
    await page.getByRole("button", { name: "Aplicar filtros" }).click();
    await expect(page.getByRole("heading", { name: "No encontramos propiedades" })).toBeVisible();
    await page.getByRole("link", { name: "Limpiar filtros" }).click();
    await expect(first).toBeVisible();
  });

  test("acciones de teclado y cancelación devuelven el foco a la fila", async ({ page }) => {
    await page.goto(inventory);
    const trigger = page.locator("article").first().getByRole("button", { name: /^Acciones de/ });
    await trigger.press("ArrowDown");
    await expect(page.getByRole("menuitem", { name: "Ver en sitio" })).toBeFocused();
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Eliminar propiedad" });
    await expect(dialog.getByRole("button", { name: "Cancelar" })).toBeFocused();
    expect((await new AxeBuilder({ page }).include("dialog[open]").withTags(["wcag2a","wcag2aa","wcag21aa","wcag22aa"]).analyze()).violations).toEqual([]);
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
  });

  test("el selector nativo de archivos se abre con teclado en sus dos consumidores", async ({ page }) => {
    for (const [url, name, multiple] of [
      [inventory + "/nueva", "Arrastra o selecciona imágenes y videos", true],
      ["/admin/testimonios/nuevo", "Arrastra o selecciona una imagen", false],
    ] as const) {
      await page.goto(url);
      const zone = page.getByRole("button", { name, exact: true });
      const [chooser] = await Promise.all([page.waitForEvent("filechooser"), zone.press("Enter")]);
      expect(chooser.isMultiple()).toBe(multiple);
      await chooser.setFiles([]);
      await expect(zone).toBeFocused();
    }
  });

  test("alta y edición conservan la sección activa y el ancho del documento", async ({ page }) => {
    for (const url of [inventory + "/nueva", inventory + "/20000000-0000-4000-8000-000000000001/editar"]) {
      await page.setViewportSize({ width: 1366, height: 768 });
      await page.goto(url);
      await expect(page.locator('[name="titulo"]')).toBeVisible();
      await expect(page.locator('a[aria-current="page"][href="/admin/propiedades"]:visible')).toHaveCount(1);
      await expectReflow(page);
    }
  });
});
