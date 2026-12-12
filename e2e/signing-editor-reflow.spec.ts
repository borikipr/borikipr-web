import { expect, test } from "@playwright/test";

// Supply an isolated three-page draft with one field on each page.
const draftId = process.env.E2E_SIGNING_GEOMETRY_DRAFT_ID;
const base = process.env.E2E_BASE_URL;
const isolated = base && ["127.0.0.1", "localhost"].includes(new URL(base).hostname);

test("Firmas conserva los campos al ampliar un PDF mixto en una pantalla estrecha", async ({ page }) => {
  test.skip(!isolated || !draftId || process.env.E2E_SIGNING_ADMIN_QA !== "1", "Requiere el borrador de geometría aislado.");
  await page.goto("/admin/login");
  await page.getByLabel("Usuario").fill(process.env.E2E_ADMIN_USERNAME!);
  await page.getByLabel(/Contrase/).fill(process.env.E2E_SIGNING_ADMIN_PASSWORD!);
  await page.getByRole("button", { name: "Entrar" }).click();
  await page.waitForURL(url => url.pathname === "/admin");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.goto(`/admin/signatures/${draftId}`);
  await page.locator(".signature-step-tabs").getByRole("button", { name: /Campos/ }).click();
  const editor = page.locator(".signature-field-editor-layout");
  const palette = editor.getByRole("complementary", { name: "Herramientas de campos" });
  await expect(palette.getByRole("button")).toHaveCount(12);
  await expect(palette.getByRole("combobox", { name: "Campos para" })).toBeEnabled();
  if (test.info().project.name === "desktop-chromium") {
    for (const [width, height] of [[1920, 1080], [1440, 900], [1366, 768], [1280, 800]]) {
      await page.setViewportSize({ width, height });
      await expect.poll(() => palette.evaluate(node => node.scrollHeight - node.clientHeight)).toBe(0);
      await expect(palette.getByRole("button", { name: "Lista desplegable" })).toBeEnabled();
    }
    await page.setViewportSize({ width: 390, height: 844 });
  }
  const zoom = editor.getByRole("combobox", { name: "Zoom" });
  const canvas = editor.locator(".signature-document-canvas");
  for (let index = 0; index < 3; index++) {
    if (index) await editor.getByRole("button", { name: "Página siguiente" }).click();
    await zoom.selectOption("0");
    await canvas.locator("img").evaluate((image: HTMLImageElement) => image.decode());
    const field = canvas.locator('[id^="signature-field-"]').first();
    const geometry = () => field.evaluate(node => {
      const { left, top, width, height } = node.style;
      return [node.id, left, top, width, height];
    });
    const fit = await geometry();
    await zoom.selectOption("1.5");
    await expect.poll(geometry).toEqual(fit);
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    await expect.poll(() => editor.locator(".signature-document-canvas-scroll").evaluate(node => node.scrollWidth - node.clientWidth)).toBeGreaterThan(0);
  }
});
