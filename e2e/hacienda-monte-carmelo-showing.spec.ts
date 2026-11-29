import { expect, test } from "@playwright/test";

const route = "/listados/hacienda-monte-carmelo-cascadas-cafe-guayanilla/registro-showing";
const closedMessage = "El período de registro para el Showing de Hacienda Monte Carmelo ha concluido.";

test("completed Hacienda showing is clearly closed and responsive", async ({ page }) => {
  for (const width of [360, 390, 412, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(route);

    await expect(page).toHaveTitle(/Registro Showing \| Hacienda Monte Carmelo/);
    await expect(page.getByRole("heading", { level: 1 })).toHaveText(
      "21 CUERDAS DE TERRENO | HACIENDA MONTE CARMELO"
    );
    await expect(page.getByText("Domingo, 25 de octubre de 2026")).toBeVisible();
    await expect(page.getByRole("heading", { level: 2 })).toHaveText(closedMessage);
    await expect(page.getByLabel("Nombre completo")).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Confirmar y enviar información" })).toHaveCount(0);

    expect(await page.evaluate(() => ({
      overflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
      viewport: window.innerWidth,
    }))).toEqual({ overflow: 0, viewport: width });
  }
});

test("completed Hacienda showing API rejects new registrations", async ({ request }) => {
  const response = await request.post("/api/hacienda-monte-carmelo-showing", {
    data: {},
  });

  expect(response.status()).toBe(410);
  expect(await response.json()).toEqual({ ok: false, error: closedMessage });
});
