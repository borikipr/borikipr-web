import { expect, test, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
import { signAdminSessionPayload } from "../lib/admin/auth-core";

const base = process.env.E2E_BASE_URL;
const secret = process.env.E2E_LEAD_FIXTURE_SECRET;
const person = process.env.E2E_LEAD_PRIMARY;
const candidate = process.env.E2E_LEAD_SECONDARY;
const property = process.env.E2E_LEAD_PROPERTY;
const cases = "/admin/leads/casos/30000000-0000-4000-8000-000000000001";
const directory = "/admin/leads";
const detail = directory + "/" + person;
const merge = detail + "/fusionar/" + candidate;
const local = !!base && ["127.0.0.1", "localhost"].includes(new URL(base).hostname);
const isolated = local && !!secret && !!person && !!candidate && !!property &&
  process.env.E2E_LEAD_WORKSPACE === "1" && process.env.ALLOW_ISOLATED_DATABASE === "true";

async function session(page: Page, account: "admin" | "view" | "denied") {
  const suffix = { admin: 1, view: 2, denied: 3 }[account];
  await page.context().addCookies([{
    name: "boriki_admin_session", url: base!,
    value: signAdminSessionPayload({
      adminId: "10000000-0000-4000-8000-00000000000" + suffix, username: "lead-" + account,
      sessionVersion: 1, expiresAt: Math.floor(Date.now() / 1000) + 600,
    }, secret!),
  }]);
}

test.describe("Lead 360 con PGlite desechable", () => {
  test.skip(!isolated, "Requiere una base PGlite local preparada para Lead 360.");

  test("alias históricos, filtros combinados, menú, diálogo y descarga CSV", async ({ page }) => {
    await session(page, "view");
    await page.goto("/admin/lead-groups/30000000-0000-4000-8000-000000000001");
    await expect(page).toHaveURL(base + cases);
    await page.goto("/admin/lead-groups");
    await expect(page).toHaveURL(base + directory);
    const search = page.locator('input[name="q"]');
    await search.fill("Sintética");
    await page.locator('[name="source"]').selectOption("priority_registration");
    await page.locator('[name="property"]').selectOption(property!);
    await page.locator('[name="sort"]').selectOption("name_asc");
    await page.getByRole("button", { name: "Aplicar filtros" }).click();
    const row = page.getByRole("heading", { name: "Persona Sintética Uno" });
    await expect(row).toBeVisible();
    await expect(page.getByRole("heading", { name: "Persona Sintética Dos" })).toHaveCount(0);
    const trigger = page.getByRole("button", { name: "Acciones de Persona Sintética Uno" });
    await trigger.focus();
    await trigger.press("ArrowDown");
    await expect(page.getByRole("menuitem", { name: "Ver detalle" })).toBeFocused();
    await page.keyboard.press("End");
    await expect(page.getByRole("menuitem", { name: "Ver seguimientos" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(trigger).toBeFocused();
    const exp = page.getByRole("button", { name: "Exportar", exact: true });
    await exp.click();
    await expect(page.getByRole("button", { name: "Cancelar" })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(exp).toBeFocused();
    await exp.click();
    const response = page.waitForResponse(r => r.url().includes("/api/admin/leads/export"));
    const download = page.waitForEvent("download");
    await page.getByRole("button", { name: "Descargar CSV" }).click();
    const file = await download;
    expect(file.suggestedFilename()).toMatch(/\.csv$/);
    const csv = await response;
    expect(csv.status()).toBe(200);
    const content = await readFile((await file.path())!, "utf8");
    expect(content).toContain("Persona Sintética Uno");
    expect(content).not.toContain("Persona Sintética Dos");
    await page.getByRole("link", { name: "Mostrar personas individuales" }).click();
    await expect(exp).toBeDisabled();
  });

  test("protege lectura, exportación y escritura con la sesión real del fixture", async ({ page }) => {
    await page.goto(directory);
    await expect(page).toHaveURL(/\/admin\/login/);
    await session(page, "denied");
    await page.goto(detail);
    await expect(page).toHaveURL(/\/admin\/sin-acceso/);
    expect((await page.request.get("/api/admin/leads/export")).status()).toBe(403);
    await session(page, "view");
    await page.goto(detail);
    await expect(page).toHaveURL(detail);
    await expect(page.locator('textarea[name="body"]')).toHaveCount(0);
    await expect(page.getByRole("button", { name: "Guardar nota" })).toHaveCount(0);

    // A form already open when the session changes must still be denied by the action.
    await session(page, "admin");
    await page.goto(detail);
    const note = "Intento denegado de prueba";
    await page.locator('textarea[name="body"]').fill(note);
    await session(page, "view");
    const submission = page.waitForResponse(r => r.request().method() === "POST" && r.url().includes(detail));
    await page.getByRole("button", { name: "Guardar nota" }).click();
    // Next may stream the denial page with HTTP 200 for a Server Action.
    const denial = await submission;
    expect(denial.headers()["x-action-redirect"]).toBe("/admin/sin-acceso;push");
    await expect(page).toHaveURL(base + "/admin/sin-acceso");
    await expect(page.getByRole("heading", { name: "No tienes acceso a esta sección" })).toBeVisible();
    await session(page, "admin");
    await page.goto(detail);
    await expect(page.locator('textarea[name="body"]')).toBeVisible();
    await expect(page.getByText(note, { exact: true })).toHaveCount(0);
  });

  test("persiste cambios y fusiona dos identidades de la base temporal", async ({ page }) => {
    test.skip(process.env.E2E_LEAD_MUTATIONS !== "1", "Consume un par ficticio una sola vez.");
    await session(page, "admin");
    await page.goto(detail);
    const note = "Visita ficticia confirmada para la prueba de persistencia.";
    await page.locator('[name="status"]').selectOption("active");
    await page.getByRole("button", { name: "Guardar estado" }).click();
    await expect(page).toHaveURL(/ok=/);
    await page.locator('[name="next_follow_up_at"]').fill("2027-03-09T10:30");
    await page.getByRole("button", { name: "Guardar seguimiento" }).click();
    await expect(page).toHaveURL(/Seguimiento/);
    await page.locator('[name="body"]').fill(note);
    await page.getByRole("button", { name: "Guardar nota" }).click();
    await expect(page).toHaveURL(/Nota/);
    await page.reload();
    await expect(page.locator('[name="status"]')).toHaveValue("active");
    await expect(page.locator('[name="next_follow_up_at"]')).toHaveValue(/2027-03-09/);
    await expect(page.getByText(note, { exact: true }).first()).toBeVisible();
    await page.goto(merge);
    const confirm = page.getByRole("button", { name: "Fusionar de forma segura" });
    await expect(confirm).toBeDisabled();
    await page.locator('[name="primary_lead_id"]').nth(1).check();
    await page.locator('[name="review_acknowledged"]').check();
    await expect(confirm).toBeDisabled();
    await page.locator('[name="confirmation"]').fill("FUSIONAR");
    await confirm.click();
    await expect(page).toHaveURL(directory + "/" + candidate + "?merged=1");
    await page.goto(detail);
    await expect(page).toHaveURL(directory + "/" + candidate + "?merged_alias=1");
    await page.reload();
    await expect(page.getByRole("heading", { level: 1 })).toHaveText("Persona Sintética Dos");
    await expect(page.getByText(note, { exact: true }).first()).toBeVisible();
    await expect(page.getByText("Interés en Ponce. Visita por coordinar.", { exact: true }).first()).toBeVisible();
    await expect(page.getByText("shared@example.invalid", { exact: true }).first()).toBeVisible();
    await expect(page.getByRole("heading", { name: "Propiedad sintética" }).first()).toBeVisible();
    await expect(page.locator('[name="next_follow_up_at"]')).toHaveValue(/2027-03-09/);
  });
});
