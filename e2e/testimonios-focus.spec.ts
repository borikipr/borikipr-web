import { expect, test } from "@playwright/test";
import { signAdminSessionPayload } from "../lib/admin/auth-core";

const base = process.env.E2E_BASE_URL;
const secret = process.env.E2E_PROPERTY_FIXTURE_SESSION_SECRET;
const id = process.env.E2E_TESTIMONIO_ADMIN_ID;
const username = process.env.E2E_TESTIMONIO_ADMIN_NAME;

test("cancelar o escapar al eliminar devuelve el foco al mismo testimonio", async ({ page }) => {
  test.skip(!base || !["localhost", "127.0.0.1"].includes(new URL(base).hostname) || !secret || !id || !username, "Requiere administrador y testimonios ficticios en PGlite local.");
  await page.context().addCookies([{
    name: "boriki_admin_session", url: base!,
    value: signAdminSessionPayload({ adminId: id!, username: username!, sessionVersion: 1, expiresAt: Math.floor(Date.now() / 1000) + 600 }, secret!),
  }]);
  await page.goto("/admin/testimonios");
  const row = page.getByRole("article").first();
  const name = await row.getByRole("heading").innerText();
  const trigger = row.getByRole("button", { name: "Acciones de " + name });
  await row.getByRole("link", { name: "Editar" }).focus();
  await page.keyboard.press("Tab");
  for (const key of ["Enter", "Escape"]) {
    await expect(trigger).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.getByRole("menuitem", { name: "Editar" })).toBeFocused();
    await page.keyboard.press("End");
    await expect(page.getByRole("menuitem", { name: "Eliminar" })).toBeFocused();
    await page.keyboard.press("Enter");
    const dialog = page.getByRole("dialog", { name: "Eliminar testimonio" });
    const cancel = dialog.getByRole("button", { name: "Cancelar" });
    await expect(cancel).toBeFocused();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(dialog.getByRole("button", { name: "Cerrar diálogo" })).toBeFocused();
    await page.keyboard.press("Tab");
    await expect(cancel).toBeFocused();
    await page.keyboard.press(key);
    await expect(dialog).toHaveCount(0);
    await expect(trigger).toBeFocused();
  }
  await page.reload();
  await expect(row.getByRole("heading")).toHaveText(name);
});
