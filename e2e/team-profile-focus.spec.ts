import { expect, test } from "@playwright/test";
import { signAdminSessionPayload } from "../lib/admin/auth-core";

test("Equipo conserva el foco al cancelar y Mi perfil permite elegir foto con teclado", async ({ page }) => {
  const { E2E_BASE_URL: base, E2E_TEAM_MEMBER_ID: member, E2E_TEAM_ADMIN_ID: adminId,
    E2E_TEAM_ADMIN_NAME: username, E2E_PROPERTY_FIXTURE_SESSION_SECRET: secret } = process.env;
  if (!base || !["localhost", "127.0.0.1"].includes(new URL(base).hostname) ||
      !adminId || !username || !secret || !member || process.env.ALLOW_ISOLATED_DATABASE !== "true") {
    test.skip(true, "Requiere superadministración y miembro ficticios en PGlite local.");
    return;
  }
  await page.context().addCookies([{
    url: base, name: "boriki_admin_session",
    value: signAdminSessionPayload({ adminId, username, sessionVersion: 1, expiresAt: Math.floor(Date.now() / 1000) + 600 }, secret),
  }]);
  await page.goto("/admin/equipo/" + member);
  const trigger = page.getByRole("button", { name: "Desactivar cuenta", exact: true });
  const dialog = page.getByRole("dialog", { name: "Desactivar cuenta" });
  for (const key of ["Escape", "Enter"]) {
    await trigger.press("Enter");
    await expect(dialog.getByRole("button", { name: "Cancelar" })).toBeFocused();
    await page.keyboard.press(key);
    await expect(dialog).toBeHidden();
    await expect(trigger).toBeFocused();
  }
  await page.goto("/admin/profile");
  const chooser = page.waitForEvent("filechooser");
  await page.getByRole("button", { name: /Añadir foto|Cambiar foto/ }).press("Enter");
  await (await chooser).setFiles({ name: "prueba.txt", mimeType: "text/plain", buffer: Buffer.from("local") });
  await expect(page.getByRole("main").getByRole("alert")).toHaveText("Usa una imagen JPG, PNG o WebP.");
});
