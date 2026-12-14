import { expect, test, type Page } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument, StandardFonts } from "pdf-lib";

const enabled = process.env.E2E_SIGNING_ADMIN_QA === "1";
const fixturePath = path.resolve("tmp/signatures/phase2p-admin-draft.pdf");
const visualArtifactPath = path.resolve("tmp/admin-ux-artifacts");

function futureExpiryDate() {
  return new Date(Date.now() + 90 * 24 * 60 * 60 * 1000).toISOString().slice(0, 10);
}

async function login(page: Page) {
  await page.goto("/admin/login");
  await page.getByLabel("Usuario").fill(process.env.E2E_ADMIN_USERNAME || "synthetic-signing-admin");
  await page.getByLabel(/Contrase/).fill(process.env.E2E_SIGNING_ADMIN_PASSWORD || "");
  await Promise.all([
    page.waitForURL((url) => url.pathname === "/admin", { timeout: 60_000 }),
    page.getByRole("button", { name: "Entrar" }).click(),
  ]);
}

async function createDraft(page: Page, title: string) {
  await page.goto("/admin/signatures/nuevo", { waitUntil: "domcontentloaded" });
  await page.getByLabel(/T.tulo interno/).fill(title);
  await page.getByLabel(/Tipo de documento/).fill("ordinary_brokerage_agreement");
  await page.getByLabel("Forma de firma").selectOption("grouped");
  await page.getByLabel(/Fecha de expiraci.n/).fill(futureExpiryDate());
  await page.getByLabel(/Arrastra tu PDF aqu/i).setInputFiles(fixturePath);
  const [response] = await Promise.all([
    page.waitForResponse((item) => item.url().endsWith("/api/admin/signatures/drafts") && item.request().method() === "POST", { timeout: 120_000 }),
    page.getByRole("button", { name: "Guardar y continuar" }).click(),
  ]);
  expect(response.status()).toBe(201);
  const created = await response.json() as { documentId: string };
  await page.waitForURL((url) => url.pathname === `/admin/signatures/${created.documentId}`, { timeout: 60_000 });
  return created.documentId;
}

async function addRecipient(page: Page, input: { name: string; email: string; role: string; order: string }) {
  const form = page.locator("form").filter({ has: page.getByRole("button", { name: "Añadir destinatario" }) });
  await form.getByLabel("Nombre").fill(input.name);
  await form.getByLabel("Correo").fill(input.email);
  await form.getByLabel("Rol").fill(input.role);
  await form.getByLabel(/Grupo de firma/).fill(input.order);
  await form.getByRole("button", { name: "Añadir destinatario" }).click();
  await expect(page.getByText(input.email, { exact: true })).toBeVisible({ timeout: 60_000 });
}

test.describe("Phase 2P operational signing UX", () => {
  test.skip(!enabled, "Requires the disposable isolated signing Admin runtime.");
  test.describe.configure({ mode: "serial", timeout: 600_000 });

  test.beforeAll(async () => {
    if (!enabled) return;
    const pdf = await PDFDocument.create();
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    for (let index = 0; index < 2; index += 1) {
      const page = pdf.addPage([612, 792]);
      page.drawText(`SYNTHETIC PHASE 2P ADMIN UX - PAGE ${index + 1}`, { x: 54, y: 730, size: 14, font });
    }
    await mkdir(path.dirname(fixturePath), { recursive: true });
    await mkdir(visualArtifactPath, { recursive: true });
    await writeFile(fixturePath, await pdf.save({ useObjectStreams: false }));
  });

  test.beforeEach(async ({ page }) => login(page));

  test("desktop user can prepare recipients and fields, then sees consistent send readiness", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-chromium", "Desktop journey runs once in desktop Chromium.");
    const errors: string[] = [];
    page.on("pageerror", (error) => errors.push(error.message));
    await page.goto("/admin/signatures");
    await expect(page.getByRole("heading", { name: "Solicitudes de firma" })).toBeVisible();
    await mkdir(visualArtifactPath, { recursive: true });
    await page.screenshot({ fullPage: true, path: path.join(visualArtifactPath, "firmas-directory-desktop.png") });
    await page.getByRole("link", { name: "Nuevo documento" }).first().click();
    const documentId = await createDraft(page, "TEST Phase 2P normal preparation");

    await addRecipient(page, { name: "Destinatario Uno", email: "phase2p-one@example.test", role: "Comprador", order: "1" });
    await addRecipient(page, { name: "Destinatario Dos", email: "phase2p-two@example.test", role: "Vendedor", order: "2" });
    await expect(page.getByText("2/8", { exact: true })).toBeVisible();

    const second = page.locator("article").filter({ hasText: "phase2p-two@example.test" });
    await second.getByRole("button", { name: "Editar" }).click();
    await second.getByLabel("Rol").fill("Agente listador");
    await second.getByRole("button", { name: "Guardar" }).click();
    await expect(second.getByText("Agente listador", { exact: false })).toBeVisible({ timeout: 60_000 });
    await second.getByRole("button", { name: "Eliminar destinatario" }).click();
    await expect(page.getByText("1/8", { exact: true })).toBeVisible({ timeout: 60_000 });

    await page.getByRole("button", { name: "Campos", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Coloca los campos" })).toBeVisible();
    await page.getByRole("button", { name: "Firma", exact: true }).click();
    const field = page.getByRole("button", { name: /Mover Firma/ });
    await expect(field).toBeVisible({ timeout: 60_000 });
    await field.focus();
    await field.press("ArrowRight");
    await page.getByRole("combobox", { name: "Página", exact: true }).selectOption("1");
    await expect(page.getByLabel("Página 2 del PDF")).toBeVisible();
    await page.getByRole("button", { name: "Revisar", exact: true }).last().click();
    await page.screenshot({ fullPage: true, path: path.join(visualArtifactPath, "firmas-editor-desktop.png") });
    await expect(page.getByText("LISTO", { exact: true }).or(page.getByText("BLOQUEADO", { exact: true }))).toBeVisible();
    await expect(page.getByText(/Readiness SHA-256/)).toBeHidden();
    const governance = page.getByRole("link", { name: "Ver estado", exact: true });
    await expect(governance).toBeVisible();
    await expect(governance).toHaveAttribute("href", "/admin/signatures/gobernanza");
    await page.goto("/admin/signatures/gobernanza", { waitUntil: "domcontentloaded" });
    await expect(page).toHaveURL(/\/admin\/signatures\/gobernanza/);
    await page.screenshot({ fullPage: true, path: path.join(visualArtifactPath, "configuracion-desktop.png") });
    await page.goBack();
    await expect(page).toHaveURL(new RegExp(`/admin/signatures/${documentId}`));
    await page.getByRole("button", { name: "Enviar", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Enviar para firma" })).toBeVisible();
    await expect(page.getByRole("button", { name: "Siguiente", exact: true })).toHaveCount(0);
    const sendButton = page.getByRole("button", { name: /Enviar para firma|Envío bloqueado/ });
    if (await sendButton.isEnabled()) {
      await expect(page.getByText("LISTO", { exact: true })).toBeVisible();
    } else {
      await expect(page.getByText("BLOQUEADO", { exact: true })).toBeVisible();
    }
    // The signing-only fixture intentionally omits the unrelated propiedades catalog;
    // production Admin route health is verified separately after deployment.
    expect(errors.filter((message) => !message.includes('relation "propiedades" does not exist'))).toEqual([]);
  });

  test("archive, restore and permanent deletion use concise administrative actions", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "desktop-chromium", "Lifecycle mutation journey runs once in desktop Chromium.");
    const runId = Date.now().toString(36);
    const title = `TEST Phase 2P archive ${runId}`;
    const documentId = await createDraft(page, title);
    await page.goto(`/admin/signatures/${documentId}`);
    await expect(page.getByText("Quitar solicitud", { exact: true })).toHaveCount(0);
    await expect(page.getByRole("heading", { name: "Guardar como plantilla", exact: true })).toHaveCount(0);

    await page.goto("/admin/signatures?view=drafts");
    const card = page.locator("article.signature-document-row").filter({ hasText: title });
    await card.getByRole("button", { name: "Acciones" }).click();
    await page.getByRole("menuitem", { name: "Archivar" }).click();
    const archive = page.getByRole("dialog", { name: "Archivar" });
    await expect(archive.locator('input[type="checkbox"]')).toHaveCount(0);
    await archive.getByRole("button", { name: "Archivar" }).click();

    await page.goto("/admin/signatures?view=archived");
    const archived = page.locator("article.signature-document-row").filter({ hasText: title });
    await expect(archived.getByText("Borrador", { exact: true })).toBeVisible();
    await expect(archived.getByText("Archivado", { exact: true })).toBeVisible();
    await archived.getByRole("button", { name: "Acciones" }).click();
    await page.getByRole("menuitem", { name: "Desarchivar" }).click();
    const restore = page.getByRole("dialog", { name: "Desarchivar" });
    await restore.getByRole("button", { name: "Desarchivar" }).click();

    await page.goto("/admin/signatures?view=drafts");
    const restored = page.locator("article.signature-document-row").filter({ hasText: title });
    await expect(restored).toBeVisible();
    await restored.getByRole("button", { name: "Acciones" }).click();
    await page.getByRole("menuitem", { name: "Eliminar definitivamente" }).click();
    const deletion = page.getByRole("dialog", { name: "Eliminar definitivamente" });
    await expect(deletion.getByRole("checkbox")).toHaveCount(0);
    await expect(deletion).toContainText(title);
    await deletion.getByRole("button", { name: "Eliminar definitivamente" }).click();
    await expect(page.getByText(title, { exact: true })).toHaveCount(0);
    await page.goto("/admin/signatures?view=drafts");
    await expect(page.getByText(title, { exact: true })).toHaveCount(0);
  });

  test("signature field resizes horizontally and vertically on the PDF", async ({ page }, testInfo) => {
    await createDraft(page, "TEST compact signature field");
    await addRecipient(page, { name: "Prueba compacta", email: "compact@example.test", role: "Firmante", order: "1" });
    await page.getByRole("button", { name: "Campos", exact: true }).click();
    await page.getByRole("button", { name: "Firma", exact: true }).click();
    const field = page.getByRole("button", { name: /Mover Firma/ });
    const handle = page.getByRole("button", { name: /Redimensionar Firma/ });
    await handle.scrollIntoViewIfNeeded();
    const size = () => field.evaluate((element) => {
      const parent = element.parentElement!;
      return { width: parseFloat(parent.style.width), height: parseFloat(parent.style.height) };
    });
    const before = await size();
    const box = (await handle.boundingBox())!;
    const x = box.x + box.width / 2;
    const y = box.y + box.height / 2;
    const pageHeight = (await field.boundingBox())!.height * 100 / before.height;
    const endY = y - pageHeight * (before.height - 1) / 100;
    if (testInfo.project.name === "mobile-chromium") {
      const touch = await page.context().newCDPSession(page);
      await touch.send("Input.dispatchTouchEvent", { type: "touchStart", touchPoints: [{ x, y }] });
      await touch.send("Input.dispatchTouchEvent", { type: "touchMove", touchPoints: [{ x, y: endY }] });
      await touch.send("Input.dispatchTouchEvent", { type: "touchEnd", touchPoints: [] });
      await touch.detach();
    } else {
      await page.mouse.move(x, y);
      await page.mouse.down();
      await page.mouse.move(x, endY, { steps: 5 });
      await page.mouse.up();
    }
    await expect.poll(async () => (await size()).height).toBeLessThan(2);
    expect((await size()).width).toBeCloseTo(before.width, 2);
    await expect(handle).toBeEnabled();
    await handle.press("Shift+ArrowLeft");
    await expect.poll(async () => (await size()).width).toBeLessThan(before.width);
    expect((await size()).height).toBeLessThan(2);
  });

  test("mobile drawer, directory cards and preparation steps fit 360, 390 and 412px", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile-chromium", "Mobile journey runs in the touch-capable project.");
    for (const width of [360, 390, 412]) {
      await page.setViewportSize({ width, height: 915 });
      await page.goto("/admin/signatures");
      const closedWidth = await page.locator("main").evaluate((element) => element.getBoundingClientRect().width);
      await testInfo.attach(`admin-drawer-${width}-closed`, { body: await page.screenshot(), contentType: "image/png" });
      if (width === 390) await page.screenshot({ fullPage: true, path: path.join(visualArtifactPath, "firmas-directory-mobile.png") });
      const menu = page.getByRole("button", { name: "Abrir menú de administración" });
      await menu.click();
      const drawer = page.getByRole("dialog", { name: "Menú de administración" });
      await expect(drawer).toBeVisible();
      await page.waitForTimeout(300);
      await expect(drawer.getByRole("link", { name: "Firmas" })).toHaveAttribute("aria-current", "page");
      const openGeometry = await page.evaluate(() => {
        const panel = document.querySelector<HTMLElement>("[data-admin-mobile-drawer]");
        const overlay = document.querySelector<HTMLElement>("[data-admin-drawer-overlay]");
        const backdrop = document.querySelector<HTMLElement>("[data-admin-drawer-backdrop]");
        const main = document.querySelector<HTMLElement>("main");
        if (!panel || !overlay || !backdrop || !main) throw new Error("drawer elements missing");
        const panelBox = panel.getBoundingClientRect();
        const backdropBox = backdrop.getBoundingClientRect();
        return {
          portalParent: overlay.parentElement === document.body,
          overlayPosition: getComputedStyle(overlay).position,
          panelPosition: getComputedStyle(panel).position,
          backdropPosition: getComputedStyle(backdrop).position,
          panelBox: { left: panelBox.left, top: panelBox.top, right: panelBox.right, bottom: panelBox.bottom, width: panelBox.width, height: panelBox.height },
          backdropBox: { left: backdropBox.left, top: backdropBox.top, right: backdropBox.right, bottom: backdropBox.bottom },
          mainWidth: main.getBoundingClientRect().width,
          bodyOverflow: document.body.style.overflow,
          pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        };
      });
      expect(openGeometry.portalParent).toBe(true);
      expect(openGeometry.overlayPosition).toBe("fixed");
      expect(openGeometry.panelPosition).toBe("fixed");
      expect(openGeometry.backdropPosition).toBe("absolute");
      expect(openGeometry.panelBox.left).toBe(0);
      expect(openGeometry.panelBox.top).toBe(0);
      expect(openGeometry.panelBox.bottom).toBe(915);
      expect(openGeometry.panelBox.width).toBeLessThan(width);
      expect(openGeometry.panelBox.width).toBeGreaterThanOrEqual(width * .8);
      expect(openGeometry.backdropBox).toEqual({ left: 0, top: 0, right: width, bottom: 915 });
      expect(openGeometry.mainWidth).toBe(closedWidth);
      expect(openGeometry.bodyOverflow).toBe("hidden");
      expect(openGeometry.pageOverflow).toBe(0);
      await testInfo.attach(`admin-drawer-${width}-open`, { body: await page.screenshot(), contentType: "image/png" });
      await page.keyboard.press("Escape");
      await expect(drawer).toBeHidden();
      await menu.click();
      await expect(drawer.getByRole("link", { name: "Dashboard", exact: true })).toBeVisible();
      await drawer.getByRole("link", { name: "Mi perfil" }).click();
      await expect(page).toHaveURL(/\/admin\/profile$/);
      await expect(drawer).toBeHidden();
      await page.getByRole("button", { name: "Abrir menú de administración" }).click();
      await page.getByRole("dialog").getByRole("link", { name: "Firmas" }).click();
      await expect(page).toHaveURL(/\/admin\/signatures$/);
      await page.getByRole("button", { name: "Abrir menú de administración" }).click();
      await page.getByRole("button", { name: "Cerrar menú de administración" }).click();
      await expect(drawer).toBeHidden();
      await page.getByRole("button", { name: "Abrir menú de administración" }).click();
      await page.locator("[data-admin-drawer-backdrop]").click({ position: { x: width - 2, y: 450 } });
      await expect(drawer).toBeHidden();
      const overflow = await page.evaluate(() => ({
        page: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        controls: [...document.querySelectorAll("button,input,select,textarea,a")].filter((element) => {
          const box = element.getBoundingClientRect();
          return !element.closest("[inert]") && (box.left < -1 || box.right > innerWidth + 1);
        }).map((element) => ({ tag: element.tagName, text: element.textContent?.trim().slice(0, 60), box: element.getBoundingClientRect().toJSON() })),
      }));
      expect(overflow.page).toBe(0);
      expect(overflow.controls).toEqual([]);
    }
  });

  test("professionalized governance remains readable at 360, 390 and 412px", async ({ page }, testInfo) => {
    test.skip(testInfo.project.name !== "mobile-chromium", "Responsive governance journey runs in the mobile project.");
    const pageErrors: string[] = [];
    page.on("pageerror", (error) => pageErrors.push(error.message));
    for (const width of [360, 390, 412]) {
      await page.setViewportSize({ width, height: 915 });
      await page.goto("/admin/signatures/gobernanza", { waitUntil: "domcontentloaded" });
      await expect(page.getByRole("heading", { name: "Estado y soporte", exact: true })).toBeVisible();
      await expect(page.getByText("Firma pública", { exact: true })).toBeVisible();
      await expect(page.getByText("Idiomas", { exact: true })).toBeVisible();
      await expect(page.getByRole("heading", { name: "Recuperación", exact: true })).toBeVisible();
      await expect(page.getByText("Neon", { exact: true })).toBeVisible();
      await expect(page.getByText("R2", { exact: true })).toBeVisible();
      const geometry = await page.evaluate(() => ({
        pageOverflow: document.documentElement.scrollWidth - document.documentElement.clientWidth,
        clippedControls: [...document.querySelectorAll<HTMLElement>("button,input,select,textarea,a")].filter((element) => {
          const box = element.getBoundingClientRect();
          return !element.closest("[inert]") && (box.left < -1 || box.right > innerWidth + 1);
        }).map((element) => element.textContent?.trim().slice(0, 50) || element.tagName),
        rawStatesVisible: document.body.innerText.includes("BLOCKED") || document.body.innerText.includes("PASS"),
      }));
      expect(geometry.pageOverflow).toBe(0);
      expect(geometry.clippedControls).toEqual([]);
      expect(geometry.rawStatesVisible).toBe(false);
      await testInfo.attach(`governance-professional-${width}`, { body: await page.screenshot({ fullPage: true }), contentType: "image/png" });
      if (width === 390) await page.screenshot({ fullPage: true, path: path.join(visualArtifactPath, "gobernanza-mobile.png") });
    }
    expect(pageErrors.filter((message) => !message.includes('relation "propiedades" does not exist'))).toEqual([]);
  });
});
