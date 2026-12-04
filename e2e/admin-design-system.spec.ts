import { expect, test } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { readFile } from "node:fs/promises";
import path from "node:path";

const gallery = "/admin-design-system-preview";
const productionBase = process.env.E2E_ADMIN_DESIGN_PRODUCTION_BASE;
const productionDist = process.env.E2E_ADMIN_DESIGN_PRODUCTION_DIST;

test.describe("Galería del sistema de diseño", () => {
  test.skip(process.env.ADMIN_DESIGN_SYSTEM_PREVIEW !== "1", "La galería requiere habilitación local explícita.");

  test.beforeEach(async ({ page }) => {
    await page.goto(gallery);
    await expect(page.getByRole("heading", { name: "Sistema de diseño administrativo" })).toBeVisible();
  });

  test("controles nativos, errores asociados, restablecimiento y estados", async ({ page }) => {
    const validate = page.getByRole("button", { name: "Validar formulario" });
    const email = page.getByRole("textbox", { name: "Correo del contacto" });
    await expect(validate).toHaveAttribute("type", "submit");
    await expect(email).toHaveAttribute("required", "");
    await validate.click();
    await expect(email).toBeFocused();
    await expect(email).toHaveAttribute("aria-invalid", "true");
    await expect(email).toHaveAccessibleDescription("Usa una dirección de ejemplo. Introduce un correo válido.");
    await email.fill("ejemplo@example.test");
    await validate.click();
    await expect(email).not.toHaveAttribute("aria-invalid", "true");
    await expect(page.getByText("Los campos de ejemplo son válidos.")).toBeVisible();
    const reset = page.getByRole("button", { name: "Restablecer", exact: true });
    await expect(reset).toHaveAttribute("type", "reset");
    await reset.click();
    await expect(email).toHaveValue("contacto-incompleto");
    await expect(email).not.toHaveAttribute("aria-invalid", "true");
    await expect(page.getByRole("button", { name: "Procesando…" })).toBeDisabled();
    await expect(page.getByRole("button", { name: "Procesando…" })).toHaveAttribute("aria-busy", "true");
    await expect(page.getByRole("button", { name: "Configuración de ejemplo no disponible" })).toBeDisabled();
    await expect(page.getByRole("switch", { name: "Vista pública de ejemplo" })).not.toBeChecked();
    await page.getByRole("switch", { name: "Vista pública de ejemplo" }).click();
    await expect(page.getByRole("switch", { name: "Vista pública de ejemplo" })).toBeChecked();
  });

  test("menú con teclado, elementos deshabilitados y cierre exterior", async ({ page }) => {
    const trigger = page.getByRole("button", { name: "Acciones de ejemplo", exact: true });
    await expect(trigger).toHaveAttribute("type", "button");
    await trigger.press("ArrowDown");
    const menu = page.getByRole("menu", { name: "Acciones de ejemplo" });
    const detail = menu.getByRole("menuitem", { name: "Ver detalle" });
    const disabled = menu.getByRole("menuitem", { name: "Archivar (no disponible)" });
    await expect(detail).toBeFocused();
    await page.keyboard.press("a");
    await expect(disabled).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(menu).toBeVisible();
    await page.keyboard.press("End");
    await expect(menu.getByRole("menuitem", { name: "Eliminar registro de ejemplo" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(menu).toBeHidden();
    await expect(trigger).toBeFocused();
    await trigger.press("ArrowUp");
    await expect(menu.getByRole("menuitem", { name: "Eliminar registro de ejemplo" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(menu).toBeHidden();
    await expect(trigger).not.toBeFocused();
    await trigger.click();
    await page.getByRole("heading", { name: "Menús y confirmaciones", exact: true }).click();
    await expect(menu).toBeHidden();
  });

  test("menú → confirmación → cancelar devuelve el foco al disparador", async ({ page }) => {
    const trigger = page.getByRole("button", { name: "Acciones de ejemplo", exact: true });
    await trigger.click();
    const menu = page.getByRole("menu", { name: "Acciones de ejemplo" });
    await menu.getByRole("menuitem", { name: "Eliminar registro de ejemplo" }).click();
    const dialog = page.getByRole("dialog", { name: "Eliminar registro de ejemplo" });
    const cancel = dialog.getByRole("button", { name: "Cancelar", exact: true });
    await expect(cancel).toBeFocused();
    await expect(menu).toBeHidden();
    await page.keyboard.press("Tab");
    await expect(dialog.getByRole("button", { name: "Confirmar simulación" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(dialog.getByRole("button", { name: "Cerrar diálogo" })).toBeFocused();
    await page.keyboard.press("Shift+Tab");
    await expect(dialog.getByRole("button", { name: "Confirmar simulación" })).toBeFocused();
    await cancel.click();
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
    await trigger.click();
    await menu.getByRole("menuitem", { name: "Ver detalle" }).click();
    await expect(page.getByRole("dialog", { name: "Detalle de ejemplo" })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
    await trigger.click();
    await menu.getByRole("menuitem", { name: "Ver detalle" }).click();
    await page.mouse.click(1, 1);
    await expect(page.getByRole("dialog", { name: "Detalle de ejemplo" })).toBeHidden();
    await expect(trigger).toBeFocused();
  });

  test("catálogo de 14 acciones, grupos y ejemplos por estado", async ({ page }) => {
    const trigger = page.getByRole("button", { name: "Acciones de Firmas" });
    const select = page.getByRole("combobox", { name: "Ejemplo de solicitud" });
    await trigger.click();
    const menu = page.getByRole("menu", { name: "Acciones de Firmas" });
    await expect(menu.getByRole("menuitem")).toHaveText([
      "Editar", "Ver", "Reenviar o recordar", "Descargar PDF original", "Descargar PDF firmado",
      "Descargar certificado", "Ver historial", "Detalles avanzados", "Guardar como plantilla", "Corregir",
      "Archivar", "Desarchivar", "Cancelar solicitud", "Eliminar definitivamente",
    ]);
    await expect(menu.getByRole("separator")).toHaveCount(1);
    const danger = await menu.getByRole("menuitem", { name: "Eliminar definitivamente" }).evaluate((item) => getComputedStyle(item).color);
    expect(danger).not.toEqual(await menu.getByRole("menuitem", { name: "Editar", exact: true }).evaluate((item) => getComputedStyle(item).color));
    expect(await menu.evaluate((item) => item.scrollHeight > item.clientHeight)).toBe(true);
    await page.keyboard.press("End");
    await expect(menu.getByRole("menuitem", { name: "Eliminar definitivamente" })).toBeFocused();
    await page.keyboard.press("Escape");
    for (const [scenario, label] of [["borrador", "Editar"], ["activa", "Reenviar o recordar"], ["completada", "Descargar certificado"], ["archivada", "Desarchivar"]]) {
      await select.selectOption(scenario);
      await trigger.click();
      await expect(menu.getByRole("menuitem", { name: label, exact: true })).toBeVisible();
      await page.keyboard.press("Escape");
    }
    await select.selectOption("lectura");
    await expect(trigger).toHaveCount(0);
  });

  test("enlaces de sección, pasos, estado, tabla y movimiento reducido", async ({ page }) => {
    const nav = page.getByRole("navigation", { name: "Vistas de gestión" });
    await expect(nav.getByRole("link", { name: "Casos" })).toHaveAttribute("aria-current", "page");
    await nav.getByRole("link", { name: "Seguimientos" }).click();
    await expect(nav.getByRole("link", { name: "Seguimientos" })).toHaveAttribute("aria-current", "page");
    await expect(page.getByRole("heading", { name: "Seguimiento de ejemplo" })).toBeVisible();
    const steps = page.getByRole("list", { name: "Progreso de preparación" });
    await expect(steps.getByRole("listitem")).toHaveCount(5);
    await expect(steps.locator("[aria-current='step']")).toContainText("Campos");
    await expect(steps.getByText("En curso", { exact: true })).toBeVisible();
    await expect(steps.getByText("Requiere revisión", { exact: true })).toBeVisible();
    await expect(page.getByRole("textbox", { name: "Referencia", exact: true })).toHaveAttribute("readonly", "");
    await expect(steps.getByRole("button")).toHaveCount(0);
    await expect(page.getByRole("progressbar", { name: "Pasos completados" })).toHaveAttribute("value", "2");
    await expect(page.getByText("Error de entrega", { exact: true })).toBeVisible();
    await expect(page.getByRole("table", { name: "Inventario ficticio" })).toBeVisible();
    await page.emulateMedia({ reducedMotion: "reduce" });
    const loading = page.getByRole("button", { name: "Procesando…" });
    expect(await loading.locator("svg").evaluate((item) => getComputedStyle(item).animationName)).toBe("none");
    expect(await loading.evaluate((item) => getComputedStyle(item).transitionDuration)).toBe("0s");
  });

  test("el selector de PDF conserva el teclado y muestra el archivo en español", async ({ page }) => {
    const input = page.getByLabel("Archivo local", { exact: true });
    await expect(page.getByText("Ningún archivo seleccionado")).toBeVisible();
    await expect(input).toHaveAttribute("accept", "application/pdf");
    await input.focus();
    await expect(input).toBeFocused();
    const chooserPromise = page.waitForEvent("filechooser");
    await page.keyboard.press("Space");
    const chooser = await chooserPromise;
    await chooser.setFiles({ name: "documento-ficticio.pdf", mimeType: "application/pdf", buffer: Buffer.from("%PDF-1.4\n") });
    await expect(page.getByText("documento-ficticio.pdf", { exact: true })).toBeVisible();
    await input.setInputFiles([]);
    await expect(page.getByText("Ningún archivo seleccionado")).toBeVisible();
  });

  test("filtros, tablas y menú se contienen en once tamaños", async ({ page }) => {
    const sizes = [[1920, 1080], [1440, 900], [1366, 768], [1280, 800], [1024, 768], [844, 800], [768, 1024], [412, 915], [390, 844], [360, 800], [844, 390]];
    for (const [width, height] of sizes) {
      await page.setViewportSize({ width, height });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${width}×${height}`).toBe(0);
      if (width <= 412) {
        const frame = page.getByRole("region", { name: "Tabla de inventario ficticio" });
        expect(await frame.evaluate((item) => item.scrollWidth > item.clientWidth)).toBe(true);
      }
      if (width === 768 || width === 1440) {
        const filters = page.locator("#inventario form");
        const search = await filters.getByRole("searchbox").boundingBox();
        const date = await filters.getByLabel("Desde").boundingBox();
        const apply = await filters.getByRole("button", { name: "Aplicar filtros" }).boundingBox();
        expect(search && date && apply).toBeTruthy();
        if (width === 768) {
          expect(Math.abs(search!.width - date!.width)).toBeLessThan(2);
          expect(apply!.y).toBeGreaterThanOrEqual(date!.y + date!.height);
        } else {
          expect(search!.width).toBeGreaterThan(date!.width);
          expect(Math.abs(apply!.y - date!.y)).toBeLessThan(2);
        }
      }
    }
    await page.getByRole("button", { name: "Acciones de Firmas" }).press("ArrowDown");
    const box = await page.getByRole("menu", { name: "Acciones de Firmas" }).boundingBox();
    expect(box).toBeTruthy();
    expect(box!.x).toBeGreaterThanOrEqual(0);
    expect(box!.y).toBeGreaterThanOrEqual(0);
    expect(box!.x + box!.width).toBeLessThanOrEqual(844);
    expect(box!.y + box!.height).toBeLessThanOrEqual(390);
    const menu = page.getByRole("menu", { name: "Acciones de Firmas" });
    await expect(menu.getByRole("menuitem", { name: "Editar", exact: true })).toBeFocused();
    await page.keyboard.press("End");
    await expect(menu.getByRole("menuitem", { name: "Eliminar definitivamente" })).toBeInViewport({ ratio: 1 });
  });

  test("axe en galería, menú y confirmación", async ({ page }) => {
    const scan = () => new AxeBuilder({ page })
      .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"])
      .analyze();
    expect((await scan()).violations).toEqual([]);
    const trigger = page.getByRole("button", { name: "Acciones de ejemplo", exact: true });
    await trigger.click();
    await expect(page.getByRole("menu", { name: "Acciones de ejemplo" })).toBeVisible();
    expect((await scan()).violations).toEqual([]);
    await page.getByRole("menuitem", { name: "Eliminar registro de ejemplo" }).click();
    await expect(page.getByRole("dialog", { name: "Eliminar registro de ejemplo" })).toBeVisible();
    expect((await scan()).violations).toEqual([]);
  });
});

test("inventario integrado reusa el shell y permite operar con la muestra", async ({ page }, testInfo) => {
  test.skip(process.env.ADMIN_DESIGN_SYSTEM_PREVIEW !== "1" || testInfo.project.name !== "desktop-chromium", "Vista local y matriz de tamaños.");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto(`${gallery}?vista=inventario`);
  const inventory = page.getByRole("list", { name: "Propiedades de ejemplo" });
  await expect(page.getByRole("heading", { name: "Inventario de propiedades", exact: true })).toBeVisible();
  const nav = page.getByRole("navigation", { name: "Navegación admin", exact: true });
  await expect(nav.getByRole("link", { name: "Propiedades", exact: true })).toHaveAttribute("href", "/admin/propiedades");
  const apply = page.getByRole("button", { name: "Aplicar filtros" });
  const trigger = page.getByRole("button", { name: "Acciones de Residencia Mirador" });
  await expect(inventory.getByRole("listitem")).toHaveCount(3);
  await page.getByRole("searchbox", { name: "Buscar" }).fill("Mirador");
  await apply.click();
  await expect(inventory.getByRole("listitem")).toHaveCount(1);
  await page.getByRole("button", { name: "Limpiar" }).click();
  await expect(inventory.getByRole("listitem")).toHaveCount(3);
  const sizes = [[1440, 900], [1366, 768], [768, 1024], [1024, 768], [390, 844], [360, 800], [844, 390]];
  for (const [width, height] of sizes) {
    await page.setViewportSize({ width, height });
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth), `${width}×${height}`).toBe(0);
    for (const control of [trigger, apply, page.getByRole("button", { name: "Nueva propiedad" })]) {
      const box = await control.boundingBox();
      expect(box && box.x >= 0 && box.x + box.width <= width && box.height >= 44).toBe(true);
    }
  }
  const drawerTrigger = page.getByRole("button", { name: "Abrir menú de administración" });
  await drawerTrigger.click();
  await expect(page.getByRole("dialog", { name: "Menú de administración" })).toBeVisible();
  await page.keyboard.press("Escape");
  await expect(drawerTrigger).toBeFocused();
  await trigger.press("ArrowDown");
  const menu = page.getByRole("menu", { name: "Acciones de Residencia Mirador" });
  await expect(menu.getByRole("menuitem", { name: "Ver detalle" })).toBeFocused();
  await menu.getByRole("menuitem", { name: "Eliminar registro de ejemplo" }).click();
  const dialog = page.getByRole("dialog", { name: "Eliminar registro de ejemplo" });
  await expect(dialog.getByRole("button", { name: "Cancelar", exact: true })).toBeFocused();
  expect((await new AxeBuilder({ page }).include("[data-admin-design]").withTags(["wcag2a", "wcag2aa", "wcag21aa", "wcag22aa"]).analyze()).violations).toEqual([]);
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await expect(inventory.getByRole("listitem")).toHaveCount(3);
});

test("una compilación de producción responde 404 en la galería", async ({ request }) => {
  test.skip(!productionBase, "Requiere una compilación local iniciada con next start.");
  const response = await request.get(`${productionBase}${gallery}`);
  expect(response.status()).toBe(404);
  expect(await response.text()).not.toContain("Catálogo de las 14 acciones");
});

test("el artefacto de producción contiene el 404 prerenderizado", async () => {
  test.skip(!productionDist, "Requiere el directorio generado por next build.");
  const bundle = path.join(productionDist!, "server", "app", "admin-design-system-preview");
  const [metadata, html, payload] = await Promise.all(
    [".meta", ".html", ".rsc"].map((extension) => readFile(bundle + extension, "utf8")),
  );
  expect(JSON.parse(metadata).status).toBe(404);
  expect(html).not.toContain("Sistema de diseño administrativo");
  expect(payload).not.toContain("Catálogo de las 14 acciones");
  expect(payload).not.toContain("Vista integrada");
});
