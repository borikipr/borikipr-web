import { expect, test, type Browser } from "@playwright/test";
import { mkdir } from "node:fs/promises";
import { tmpdir } from "node:os";
import path from "node:path";

const evidenceDir = process.env.LOGIN_EVIDENCE_DIR || path.join(tmpdir(), "boriki-admin-2-login-evidence");

test("admin login keeps its field contract and password visibility is reversible", async ({ page }) => {
  await mkdir(evidenceDir, { recursive: true });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/admin/login");
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });

  await expect(page.getByRole("heading", { name: "Bienvenido" })).toBeVisible();
  const username = page.getByLabel("Usuario");
  const password = page.locator('input[name="password"]');
  await expect(username).toHaveAttribute("name", "username");
  await expect(username).toHaveAttribute("autocomplete", "username");
  await expect(username).toHaveAttribute("required", "");
  await expect(password).toHaveAttribute("name", "password");
  await expect(password).toHaveAttribute("autocomplete", "current-password");
  await expect(password).toHaveAttribute("required", "");
  await expect(page.getByRole("link", { name: "¿Olvidaste tu contraseña?" })).toHaveAttribute("href", "/admin/forgot-password");
  const footerBackground = await page.locator(".admin-app > footer").evaluate((element) => getComputedStyle(element).backgroundColor);
  expect(footerBackground).toBe("rgba(5, 20, 34, 0.82)");
  const autofillSupport = await page.evaluate(() => ({
    standard: CSS.supports("selector(:autofill)"),
    chromium: CSS.supports("selector(:-webkit-autofill)"),
  }));
  expect(autofillSupport.chromium).toBeTruthy();

  const autofillRules = await page.evaluate(() => Array.from(document.styleSheets).flatMap((sheet) => {
    try { return Array.from(sheet.cssRules, (rule) => rule.cssText); } catch { return []; }
  }).filter((rule) => rule.includes("autofill")).join("\n"));
  expect(autofillRules).toContain(":-webkit-autofill");
  expect(autofillRules).toContain("-webkit-text-fill-color");

  await page.screenshot({ path: path.join(evidenceDir, "01-desktop-1440x900.png"), fullPage: true });
  await username.focus();
  await page.screenshot({ path: path.join(evidenceDir, "08-focused-input.png"), fullPage: true });
  await username.blur();

  await password.fill("solo-visual-no-es-una-credencial");
  await page.getByRole("button", { name: "Mostrar contraseña" }).click();
  await expect(password).toHaveAttribute("type", "text");
  await expect(password).toHaveValue("solo-visual-no-es-una-credencial");
  await page.getByRole("button", { name: "Ocultar contraseña" }).click();
  await expect(password).toHaveAttribute("type", "password");
  await expect(password).toHaveValue("solo-visual-no-es-una-credencial");
  await password.fill("");
  await page.getByRole("button", { name: "Mostrar contraseña" }).click();
  await page.screenshot({ path: path.join(evidenceDir, "05-password-visible-synthetic.png"), fullPage: true });
  await page.getByRole("button", { name: "Ocultar contraseña" }).click();

  for (const viewport of [
    { width: 1280, height: 800, name: "02-laptop-1280x800.png" },
    { width: 390, height: 844, name: "03-mobile-390x844.png" },
    { width: 360, height: 800, name: "04-mobile-360x800.png" },
  ]) {
    await page.setViewportSize({ width: viewport.width, height: viewport.height });
    await expect(page.getByRole("heading", { name: "Bienvenido" })).toBeVisible();
    const widths = await page.evaluate(() => ({ document: document.documentElement.scrollWidth, viewport: window.innerWidth }));
    expect(widths.document).toBeLessThanOrEqual(widths.viewport);
    await page.screenshot({ path: path.join(evidenceDir, viewport.name), fullPage: true });
  }

  await page.goto("/admin/forgot-password");
  const footer = page.locator(".admin-app > footer");
  await expect(footer).toHaveClass(/bg-white\/70/);
  const recoveryFooterPixel = await footer.evaluate((element) => {
    const canvas = document.createElement("canvas");
    canvas.width = 1;
    canvas.height = 1;
    const context = canvas.getContext("2d")!;
    context.fillStyle = getComputedStyle(element).backgroundColor;
    context.fillRect(0, 0, 1, 1);
    return Array.from(context.getImageData(0, 0, 1, 1).data);
  });
  expect(recoveryFooterPixel.slice(0, 3)).toEqual([255, 255, 255]);
  expect(recoveryFooterPixel[3]).toBeGreaterThanOrEqual(177);
  expect(recoveryFooterPixel[3]).toBeLessThanOrEqual(180);
});

test("synthetic error and loading states remain accessible and stable", async ({ page }) => {
  await mkdir(evidenceDir, { recursive: true });
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/admin/login?visualState=error");
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  await expect(page.locator('p[role="alert"]')).toContainText("Credenciales inválidas.");
  await page.screenshot({ path: path.join(evidenceDir, "06-error-state-synthetic.png"), fullPage: true });

  await page.goto("/admin/login?visualState=loading");
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  const submit = page.getByRole("button", { name: "Entrando..." });
  await expect(submit).toBeDisabled();
  await expect(submit).toHaveAttribute("aria-busy", "true");
  await page.screenshot({ path: path.join(evidenceDir, "07-loading-state-synthetic.png"), fullPage: true });
});

test("reduced motion removes login animations", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/admin/login");
  const animationNames = await page.evaluate(() => ({
    content: getComputedStyle(document.querySelector(".admin-app main > div:not([aria-hidden])")!).animationName,
    card: getComputedStyle(document.querySelector(".admin-app main section")!).animationName,
  }));
  expect(animationNames).toEqual({ content: "none", card: "none" });
});

test("records synthetic login interactions", async ({ browser }, testInfo) => {
  test.skip(testInfo.project.name !== "desktop-chromium", "One desktop recording is sufficient.");
  await mkdir(evidenceDir, { recursive: true });
  const context = await (browser as Browser).newContext({
    viewport: { width: 1440, height: 900 },
    recordVideo: { dir: evidenceDir, size: { width: 1440, height: 900 } },
  });
  const page = await context.newPage();
  await page.goto("/admin/login");
  await page.addStyleTag({ content: "nextjs-portal { display: none !important; }" });
  await page.locator("#username").fill("prueba-visual");
  const password = page.locator('input[name="password"]');
  await password.fill("valor-sintetico");
  await page.locator("#username").focus();
  await page.waitForTimeout(500);
  await page.getByRole("button", { name: "Mostrar contraseña" }).click();
  await page.waitForTimeout(500);
  const submit = page.getByRole("button", { name: "Entrar al panel" });
  await submit.hover();
  await page.waitForTimeout(650);
  const submitBox = await submit.boundingBox();
  if (!submitBox) throw new Error("Login button was not visible for the interaction recording.");
  await page.mouse.move(submitBox.x + submitBox.width / 2, submitBox.y + submitBox.height / 2);
  await page.mouse.down();
  await page.waitForTimeout(180);
  await page.mouse.move(submitBox.x + submitBox.width + 24, submitBox.y + submitBox.height + 24);
  await page.mouse.up();
  await page.goto("/admin/login?visualState=loading");
  await page.waitForTimeout(900);
  const video = page.video();
  await context.close();
  if (video) await video.saveAs(path.join(evidenceDir, "09-login-interactions.webm"));
});
