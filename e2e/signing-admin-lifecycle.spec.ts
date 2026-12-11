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

  test("permanently deletes a synthetic draft and archived draft without extra confirmation controls", async ({ page }, testInfo) => {
    await login(page);
    const suffix = `${Date.now()} ${testInfo.project.name}`;
    const directTitle = `TEST delete draft ${suffix}`;
    const directId = await createDraft(page, directTitle);
    await page.goto(`/admin/signatures/${directId}`);
    await expect(page.getByText("Guardar como plantilla", { exact: true })).toHaveCount(0);
    await expect(page.getByText("Quitar solicitud", { exact: true })).toHaveCount(0);
    await page.goto("/admin/signatures?view=drafts");
    await openCardActions(page, directTitle);
    await expect(page.getByRole("menuitem", { name: "Duplicar" })).toHaveCount(0);
    await page.getByRole("menuitem", { name: "Eliminar definitivamente" }).click();
    const directDeleteDialog = page.getByRole("dialog", { name: "Eliminar definitivamente" });
    await expect(directDeleteDialog.getByRole("checkbox")).toHaveCount(0);
    await expect(directDeleteDialog.getByLabel("Nota opcional")).toHaveCount(0);
    await directDeleteDialog.getByRole("button", { name: "Eliminar definitivamente" }).click();
    await expect(page.getByText(directTitle, { exact: true })).toHaveCount(0);

    const archivedTitle = `TEST archived delete ${suffix}`;
    await createDraft(page, archivedTitle);
    await page.goto("/admin/signatures?view=drafts");
    await openCardActions(page, archivedTitle);
    await page.getByRole("menuitem", { name: "Archivar" }).click();
    await page.getByRole("dialog", { name: "Archivar" }).getByRole("button", { name: "Archivar" }).click();

    await page.goto("/admin/signatures?view=archived");
    const archivedCard = page.locator("article.signature-document-row").filter({ hasText: archivedTitle });
    await expect(archivedCard.getByText("Archivado", { exact: true })).toBeVisible();
    await openCardActions(page, archivedTitle);
    await page.getByRole("menuitem", { name: "Desarchivar" }).click();
    await page.getByRole("dialog", { name: "Desarchivar" }).getByRole("button", { name: "Desarchivar" }).click();

    await page.goto("/admin/signatures?view=drafts");
    await expect(page.getByText(archivedTitle, { exact: true })).toBeVisible();
    await openCardActions(page, archivedTitle);
    await page.getByRole("menuitem", { name: "Archivar" }).click();
    await page.getByRole("dialog", { name: "Archivar" }).getByRole("button", { name: "Archivar" }).click();

    await page.goto("/admin/signatures?view=archived");
    await openCardActions(page, archivedTitle);
    await page.getByRole("menuitem", { name: "Eliminar definitivamente" }).click();
    const deleteDialog = page.getByRole("dialog", { name: "Eliminar definitivamente" });
    await deleteDialog.getByRole("button", { name: "Eliminar definitivamente" }).click();
    // A successful deletion revalidates the list and unmounts the card/dialog.
    // Wait for that authoritative list update instead of navigating away while
    // the server action may still be in flight.
    await expect(page.getByText(archivedTitle, { exact: true })).toHaveCount(0);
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
    await expect(page).toHaveURL(/view=completed/);
    await expect(page.getByRole("link", { name: "Completados", exact: true })).toHaveAttribute("aria-current", "page");
    const heading = page.getByRole("heading", { name: "Solicitudes de firma" });
    await expect(heading).toBeVisible();
    const headingTop = await heading.evaluate((element) => element.getBoundingClientRect().top);
    const stickyNavigationBottom = await page.locator("header").first().evaluate((element) => element.getBoundingClientRect().bottom);
    expect(headingTop).toBeGreaterThanOrEqual(stickyNavigationBottom);
    expect(headingTop).toBeLessThan(400);
    expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBe(0);
  });
});
