import { expect, test } from "@playwright/test";
import { signAdminSessionPayload } from "../lib/admin/auth-core";

const base = process.env.E2E_BASE_URL;
const secret = process.env.E2E_ANALYTICS_FIXTURE_SECRET;
const id = process.env.E2E_ANALYTICS_READER_ID;
const username = process.env.E2E_ANALYTICS_READER_NAME;

test.beforeEach(async ({ page }) => {
  test.skip(!base || !["localhost", "127.0.0.1"].includes(new URL(base).hostname) || !id || !username || !secret, "Requiere una cuenta ficticia de lectura en PGlite local.");
  await page.context().addCookies([{
    name: "boriki_admin_session", url: base!,
    value: signAdminSessionPayload({ adminId: id!, username: username!, sessionVersion: 1, expiresAt: Math.floor(Date.now() / 1000) + 600 }, secret!),
  }]);
});

test("GA4 conserva el rango, el desglose y el scroll interno con acceso de lectura", async ({ page }) => {
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.goto("/admin/analytics/ga4?propertyPerformanceFixture=1");
  await expect(page.getByRole("link", { name: "30 días" })).toHaveAttribute("aria-current", "page");
  await page.getByRole("link", { name: "7 días" }).click();
  await expect(page).toHaveURL(/range=7d&propertyPerformanceFixture=1/);
  const frame = page.getByRole("region", { name: "Tabla de rendimiento por propiedad" });
  await frame.focus();
  await page.keyboard.press("ArrowRight");
  await expect.poll(() => frame.evaluate(node => node.scrollLeft)).toBeGreaterThan(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  await frame.getByRole("button", { name: "Shares", exact: true }).click();
  await expect(frame.getByRole("button", { name: "Shares", exact: true })).toHaveAttribute("aria-pressed", "true");
  const property = frame.locator("tbody button").last();
  await property.click();
  await expect(property).toHaveAttribute("aria-pressed", "true");
  await page.setViewportSize({ width: 360, height: 800 });
  await expect(frame).toBeHidden();
  await expect(page.getByRole("button", { name: "Ver desglose" }).first()).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
});

test("el gráfico especializado conserva un ancho visible al cambiar de viewport", async ({ page }) => {
  await page.goto("/admin/analytics/clarity");
  const chart = page.getByRole("region", { name: "Señales de comportamiento" }).locator(".recharts-wrapper");
  for (const width of [1440, 768, 360]) {
    await page.setViewportSize({ width, height: 844 });
    await expect(chart).toBeVisible();
    await expect.poll(() => chart.evaluate(node => Math.round(node.getBoundingClientRect().width))).toBeGreaterThan(200);
    await expect.poll(() => chart.evaluate(node => node.getBoundingClientRect().right <= document.documentElement.clientWidth)).toBe(true);
  }
});