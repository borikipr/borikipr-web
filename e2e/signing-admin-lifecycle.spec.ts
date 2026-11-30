import { expect, test, type Page } from "@playwright/test";
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { PDFDocument, StandardFonts } from "pdf-lib";

const enabled = process.env.E2E_SIGNING_ADMIN_QA === "1";
const fixture = path.resolve("tmp/signatures/admin-lifecycle-synthetic.pdf");

function futureExpiryDate() {
  const date = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000);
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: "America/Puerto_Rico", year: "numeric", month: "2-digit", day: "2-digit",
  }).formatToParts(date);
  const value = (type: string) => parts.find((part) => part.type === type)?.value ?? "";
  return `${value("year")}-${value("month")}-${value("day")}`;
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
  await page.goto("/admin/signatures/nuevo");
  await page.getByLabel(/T.tulo interno/).fill(title);
  await page.getByLabel(/Tipo de documento/).fill("Prueba administrativa sintética");
  await page.getByLabel("Forma de firma").selectOption("parallel");
  await page.getByLabel(/Fecha de expiraci.n/).fill(futureExpiryDate());
  await page.getByLabel(/Arrastra tu PDF aqu/i).setInputFiles(fixture);
  const [response] = await Promise.all([
    page.waitForResponse((response) => response.url().endsWith("/api/admin/signatures/drafts") && response.request().method() === "POST"),
    page.getByRole("button", { name: "Guardar y continuar" }).click(),
  ]);
  expect(response.status()).toBe(201);
  const created = await response.json() as { documentId: string };
  await page.goto(`/admin/signatures/${created.documentId}`);
  return created.documentId;
}

async function openCardActions(page: Page, title: string) {
  const card = page.locator("article.signature-document-row").filter({ hasText: title });
  await expect(card).toBeVisible();
  await card.getByRole("button", { name: "Acciones" }).click();
}

test.describe("Borikí Sign administrative lifecycle", () => {
  test.skip(!enabled, "Requires the disposable isolated signing Admin runtime.");
  test.describe.configure({ mode: "serial", timeout: 240_000 });

  test.beforeAll(async () => {
    const pdf = await PDFDocument.create();
    const page = pdf.addPage([612, 792]);
    const font = await pdf.embedFont(StandardFonts.Helvetica);
    page.drawText("SYNTHETIC ADMIN LIFECYCLE TEST — NO CUSTOMER DATA", { x: 54, y: 730, size: 13, font });
    await mkdir(path.dirname(fixture), { recursive: true });
    await writeFile(fixture, await pdf.save({ useObjectStreams: false }));
  });

  test("duplicates with a valid default expiration, archives/restores, and permanently deletes only the copy", async ({ page }) => {
    await login(page);
    const title = `TEST admin lifecycle ${Date.now()}`;
    const sourceId = await createDraft(page, title);
    await page.goto(`/admin/signatures/${sourceId}`);
    await expect(page.getByText("Guardar como plantilla", { exact: true })).toHaveCount(0);
    await expect(page.getByText("Quitar solicitud", { exact: true })).toHaveCount(0);

    await page.goto("/admin/signatures?view=drafts");
    await openCardActions(page, title);
    await page.getByRole("menuitem", { name: "Duplicar" }).click();
    const duplicateDialog = page.getByRole("dialog", { name: "Duplicar solicitud" });
    const expiresOn = duplicateDialog.locator('input[name="expiresOn"]');
    const defaultExpiry = await expiresOn.inputValue();
    expect(defaultExpiry).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    expect(defaultExpiry >= (await expiresOn.getAttribute("min") ?? "")).toBeTruthy();
    await duplicateDialog.getByRole("button", { name: "Duplicar solicitud" }).click();
    await page.waitForURL(/\/admin\/signatures\/[0-9a-f-]+$/);
    const copiedId = new URL(page.url()).pathname.split("/").at(-1);
    expect(copiedId).not.toBe(sourceId);
    await expect(page.getByRole("heading", { name: `Copia de ${title}` })).toBeVisible();

    const copiedTitle = `Copia de ${title}`;
    await page.goto("/admin/signatures?view=drafts");
    await openCardActions(page, copiedTitle);
    await page.getByRole("menuitem", { name: "Archivar" }).click();
    const archiveDialog = page.getByRole("dialog", { name: "Archivar" });
    await expect(archiveDialog.locator('input[type="checkbox"]')).toHaveCount(0);
    await archiveDialog.getByRole("button", { name: "Archivar" }).click();

    await page.goto("/admin/signatures?view=archived");
    const archivedCard = page.locator("article.signature-document-row").filter({ hasText: copiedTitle });
    await expect(archivedCard.getByText("Archivado", { exact: true })).toBeVisible();
    await openCardActions(page, copiedTitle);
    await page.getByRole("menuitem", { name: "Desarchivar" }).click();
    await page.getByRole("dialog", { name: "Desarchivar" }).getByRole("button", { name: "Desarchivar" }).click();

    await page.goto("/admin/signatures?view=drafts");
    await expect(page.getByText(copiedTitle, { exact: true })).toBeVisible();
    await openCardActions(page, copiedTitle);
    await page.getByRole("menuitem", { name: "Eliminar definitivamente" }).click();
    const deleteDialog = page.getByRole("dialog", { name: "Eliminar definitivamente" });
    await deleteDialog.getByRole("checkbox").check();
    await deleteDialog.getByRole("button", { name: "Eliminar definitivamente" }).click();
    // A successful deletion revalidates the list and unmounts the card/dialog.
    // Wait for that authoritative list update instead of navigating away while
    // the server action may still be in flight.
    await expect(page.getByText(copiedTitle, { exact: true })).toHaveCount(0);
    await page.goto("/admin/signatures?view=drafts");
    await expect(page.getByText(title, { exact: true })).toBeVisible();
    await expect(page.getByText(copiedTitle, { exact: true })).toHaveCount(0);
  });

  test("view navigation returns to the page heading and mobile actions do not overflow", async ({ page }, testInfo) => {
    await login(page);
    if (testInfo.project.name === "mobile-chromium") {
      await page.setViewportSize({ width: 390, height: 844 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
    }
    await page.goto("/admin/signatures?view=drafts");
    await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
    await page.getByRole("link", { name: "Completados", exact: true }).click();
    await expect(page.getByRole("heading", { name: "Solicitudes de firma" })).toBeVisible();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeLessThan(100);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  });
});
