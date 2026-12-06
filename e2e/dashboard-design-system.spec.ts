import { expect, test, type Page } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { signAdminSessionPayload } from "../lib/admin/auth-core";

const base = process.env.E2E_BASE_URL;
const secret = process.env.E2E_PROPERTY_FIXTURE_SESSION_SECRET;
const local = !!base && !!secret && ["127.0.0.1", "localhost"].includes(new URL(base).hostname);
const inventory = "Inventario de propiedades";
const shortcuts = "Accesos rápidos";

async function openDashboard(page: Page, username: string, suffix: string) {
  await page.context().addCookies([{
    name: "boriki_admin_session", url: base!,
    value: signAdminSessionPayload({
      username, adminId: `10000000-0000-4000-8000-00000000000${suffix}`,
      sessionVersion: 1, expiresAt: Math.floor(Date.now() / 1000) + 600,
    }, secret!),
  }]);
  await page.goto("/admin");
  await expect(page.getByRole("heading", { level: 1 })).toHaveText(/^Bienvenido,/);
}

test.describe("Dashboard real con PGlite", () => {
  test.skip(!local || process.env.E2E_DASHBOARD_FIXTURE !== "1", "Requiere el fixture local --dashboard.");

  test("protege la ruta sin sesión", async ({ page }) => {
    await page.goto("/admin");
    await expect(page).toHaveURL(/\/admin\/login(?:\?|$)/);
  });

  test("muestra totales vacíos, límites y accesos de superadministración", async ({ page }) => {
    await openDashboard(page, "dashboard-super", "3");
    const metrics = page.getByRole("region", { name: inventory });
    await expect(metrics.locator("dt")).toHaveText(["Total", "Disponibles", "Bajo contrato", "Cerradas", "Destacadas"]);
    for (const value of await metrics.locator("dd").all()) await expect(value).toHaveText(/^0/);
    await expect(page.getByRole("region", { name: shortcuts }).getByRole("link")).toHaveCount(8);
    await expect(page.getByRole("link", { name: "Nueva propiedad" })).toHaveAttribute("href", "/admin/propiedades/nueva");
    await expect(page.getByRole("region", { name: "Traducciones" }).getByRole("alert")).toContainText("pausadas por límite");
    await expect(page.getByRole("progressbar")).toHaveCount(2);
    const audit = await new AxeBuilder({ page }).include("[data-admin-design]").analyze();
    expect(audit.violations.map(v => v.id)).toEqual([]);
  });

  test("respeta la lectura restringida y el nombre largo", async ({ page }) => {
    await page.setViewportSize({ width: 360, height: 800 });
    await openDashboard(page, "dashboard-view", "4");
    const tools = page.getByRole("region", { name: shortcuts });
    await expect(tools.getByRole("link")).toHaveCount(3);
    await expect(tools.getByRole("link", { name: /^Propiedades/ })).toHaveAttribute("href", "/admin/propiedades");
    await expect(page.getByRole("region", { name: inventory })).toBeVisible();
    await expect(page.getByRole("link", { name: "Nueva propiedad" })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Traducciones" })).toHaveCount(0);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  });

  test("conserva los destinos personales sin módulos asignados", async ({ page }) => {
    await openDashboard(page, "dashboard-member", "5");
    const links = page.getByRole("region", { name: shortcuts }).getByRole("link");
    await expect(links).toHaveCount(2);
    expect(await links.evaluateAll(nodes => nodes.map(n => n.getAttribute("href")))).toEqual(["/admin/profile", "/"]);
    await expect(page.getByRole("region", { name: inventory })).toHaveCount(0);
  });
});
