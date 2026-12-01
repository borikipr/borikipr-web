import { expect, test } from "@playwright/test";

const multilingualEnabled =
  process.env.MULTILINGUAL_ENABLED?.trim().toLowerCase() === "true";
const fixtureSlug = process.env.E2E_PHASE4_PROPERTY_SLUG;
const propertyOrderBaseUrl = process.env.E2E_PROPERTY_ORDER_BASE_URL;

test.describe.configure({ timeout: 90_000 });

test("dynamic English property details are inaccessible while multilingual is disabled", async ({
  page,
}) => {
  test.skip(multilingualEnabled, "This assertion covers the disabled mode.");
  const response = await page.goto("/en/listings/phase4-fixture");
  expect(response?.status()).toBe(404);
});

for (const [slug, title, hasBuyerProfile] of [
  ["hacienda-monte-carmelo-cascadas-cafe-guayanilla", /Monte Carmelo/i, true],
  ["casa-cotolaurel-ponce", /Coto\s*Laurel/i, false],
] as const) {
  for (const locale of ["es", "en"] as const) {
    test(`property card order for ${slug} in ${locale}`, async ({ page }, testInfo) => {
      test.skip(!propertyOrderBaseUrl, "Requires a deployment containing both public listings (E2E_PROPERTY_ORDER_BASE_URL).");

      const english = locale === "en";
      const listings = english ? "/en/listings" : "/listados";
      const response = await page.goto(new URL(`${listings}/${slug}`, propertyOrderBaseUrl).href);
      expect(response?.status()).toBe(200);
      await expect(page.locator("html")).toHaveAttribute("lang", english ? "en-US" : "es-PR");

      const main = page.locator("main");
      const heading = main.getByRole("heading", { level: 1 });
      const back = main.getByRole("link", { name: /Volver a listados|Back to listings/i });
      await expect(heading).toHaveText(title);
      await expect(back).toHaveAttribute("href", listings);
      const gallery = main.locator('[data-property-section="gallery"]');
      const facts = main.locator('[data-property-section="facts"]');
      const share = main.locator('[aria-label="Compartir propiedad"], [aria-label="Share property"]');
      const description = main.locator('[data-property-section="description"]:visible');
      const contact = main.locator('[data-property-section="contact"]');
      const footer = page.locator("footer");
      await expect(gallery.getByRole("button", { name: /^Abrir galería:|^Open gallery:/i })).toBeVisible();
      await expect(main.locator('[data-property-section="description"]:visible')).toHaveCount(1);
      await expect(description.locator("p.whitespace-pre-line")).toHaveText(/\S/);
      await expect(contact.locator('section[aria-labelledby="property-interest-title"]')).toHaveCount(1);
      await expect(main.locator("#property-interest-title")).toHaveCount(1);
      await expect(contact.locator('a[href$="/perfil-comprador"], a[href$="/buyer-profile"]')).toHaveCount(Number(hasBuyerProfile));

      const interest = contact.locator('section[aria-labelledby="property-interest-title"]');
      const formCopy = english
        ? {
            title: "I'm interested in this property!",
            name: "Full name",
            email: "Email address",
            phone: "Phone number",
            message: "Message (optional)",
            requiredField: "Complete this field.",
            invalidEmail: "Enter a valid email address.",
            send: "Send message",
            sending: "Sending…",
            success: /Thank you! Your message was sent\./,
            invalid: "Please check your name, email address, and phone number.",
            rateLimited: "We've received several requests. Please try again in a few minutes.",
            sendError: "Your message could not be sent. Please try again later.",
          }
        : {
            title: "¡Me interesa esta propiedad!",
            name: "Nombre completo",
            email: "Correo electrónico",
            phone: "Teléfono",
            message: "Mensaje (opcional)",
            requiredField: "Completa este campo.",
            invalidEmail: "Ingresa un correo electrónico válido.",
            send: "Enviar mensaje",
            sending: "Enviando…",
            success: /¡Gracias! Tu mensaje fue enviado\./,
            invalid: "Verifica tu nombre, correo electrónico y teléfono.",
            rateLimited: "Hemos recibido varias solicitudes. Intenta nuevamente en unos minutos.",
            sendError: "No se pudo enviar el mensaje. Inténtalo nuevamente más tarde.",
          };
      await expect(interest.getByRole("heading", { name: formCopy.title })).toBeVisible();
      await expect(interest.getByLabel(formCopy.name)).toBeVisible();
      await expect(interest.getByLabel(formCopy.email)).toBeVisible();
      await expect(interest.getByLabel(formCopy.phone)).toBeVisible();
      await expect(interest.getByLabel(formCopy.message)).toBeVisible();
      await expect(interest.getByRole("button", { name: formCopy.send })).toBeVisible();
      const fullNameInput = interest.getByLabel(formCopy.name);
      const emailInput = interest.getByLabel(formCopy.email);
      await interest.getByRole("button", { name: formCopy.send }).click();
      await expect(fullNameInput).toHaveJSProperty("validationMessage", formCopy.requiredField);
      await fullNameInput.fill("Test Visitor");
      await emailInput.fill("not-an-email");
      await interest.getByRole("button", { name: formCopy.send }).click();
      await expect(emailInput).toHaveJSProperty("validationMessage", formCopy.invalidEmail);
      await expect(interest.locator("p").first()).toContainText((await heading.innerText()).trim());
      if (english) {
        await expect(interest).not.toContainText(/Nombre completo|Correo electrónico|Teléfono|Enviar mensaje|Atención personalizada/);
        await expect(contact).toContainText("Personalized assistance");
      } else {
        await expect(contact).toContainText("Atención personalizada");
      }

      let mockStatus = 400;
      let mockError = "Verifica tu nombre, correo electrónico y teléfono.";
      let releaseFirstResponse!: () => void;
      const firstResponseGate = new Promise<void>((resolve) => {
        releaseFirstResponse = resolve;
      });
      let requestCount = 0;
      await page.route("**/api/property-interest", async (route) => {
        if (requestCount++ === 0) await firstResponseGate;
        await route.fulfill({
          status: mockStatus,
          contentType: "application/json",
          body: JSON.stringify({
            ok: mockStatus === 200,
            ...(mockError ? { error: mockError } : {}),
          }),
        });
      });
      await interest.getByLabel(formCopy.name).fill("Test Visitor");
      await interest.getByLabel(formCopy.email).fill("test@example.com");
      await interest.getByLabel(formCopy.phone).fill("7875550100");
      await interest.getByRole("button", { name: formCopy.send }).click();
      try {
        await expect(interest.getByRole("button", { name: formCopy.sending })).toBeDisabled();
      } finally {
        releaseFirstResponse();
      }
      await expect(interest.getByRole("alert")).toHaveText(formCopy.invalid);
      mockStatus = 400;
      mockError = "No pudimos identificar esta propiedad. Actualiza la página e inténtalo nuevamente.";
      await interest.getByRole("button", { name: formCopy.send }).click();
      await expect(interest.getByRole("alert")).toContainText(english ? "We couldn't identify this property." : "No pudimos identificar esta propiedad.");
      mockStatus = 429;
      mockError = "Hemos recibido varias solicitudes. Intenta nuevamente en unos minutos.";
      await interest.getByRole("button", { name: formCopy.send }).click();
      await expect(interest.getByRole("alert")).toHaveText(formCopy.rateLimited);
      mockStatus = 502;
      mockError = "";
      await interest.getByRole("button", { name: formCopy.send }).click();
      await expect(interest.getByRole("alert")).toHaveText(formCopy.sendError);
      mockStatus = 200;
      await interest.getByLabel(formCopy.name).fill("Test Visitor");
      await interest.getByLabel(formCopy.email).fill("test@example.com");
      await interest.getByLabel(formCopy.phone).fill("7875550100");
      await interest.getByRole("button", { name: formCopy.send }).click();
      await expect(interest.getByRole("status")).toContainText(formCopy.success);

      const sections = [gallery, facts, share, description, contact, footer];
      for (const section of sections) await expect(section).toBeVisible();
      await page.evaluate(() => document.fonts.ready);

      const boxes = await Promise.all(sections.map(async (section) => (await section.boundingBox())!));
      if (testInfo.project.name === "mobile-chromium") {
        const mobileOrder = [
          back,
          heading.locator("xpath=preceding-sibling::p"),
          heading,
          heading.locator("xpath=following-sibling::p[1]"),
          heading.locator("xpath=following-sibling::p[2]"),
          ...sections,
        ];
        for (let i = 1; i < mobileOrder.length; i += 1) {
          const next = await mobileOrder[i].elementHandle();
          expect(await mobileOrder[i - 1].evaluate((first, second) =>
            Boolean(first.compareDocumentPosition(second!) & Node.DOCUMENT_POSITION_FOLLOWING), next)).toBe(true);
          const previousBox = (await mobileOrder[i - 1].boundingBox())!;
          const nextBox = (await mobileOrder[i].boundingBox())!;
          expect(nextBox.y).toBeGreaterThanOrEqual(previousBox.y + previousBox.height - 1);
        }
        await page.screenshot({ path: testInfo.outputPath(`${slug}-${locale}.png`), fullPage: true });
      } else {
        const [galleryBox, factsBox, shareBox, descriptionBox, contactBox] = boxes;
        expect(descriptionBox.x).toBe(galleryBox.x);
        expect(descriptionBox.y).toBeGreaterThan(galleryBox.y + galleryBox.height);
        expect(contactBox.x).toBeGreaterThan(galleryBox.x + galleryBox.width);
        expect(Math.abs(factsBox.y - galleryBox.y)).toBeLessThanOrEqual(1);
        expect(factsBox.x).toBe(contactBox.x);
        expect(shareBox.x).toBe(contactBox.x);
        expect(shareBox.y).toBeGreaterThanOrEqual(factsBox.y + factsBox.height);
        expect(contactBox.y).toBeGreaterThanOrEqual(shareBox.y + shareBox.height - 1);
        const contactElement = await contact.elementHandle();
        expect(await share.evaluate((first, second) =>
          Boolean(first.compareDocumentPosition(second!) & Node.DOCUMENT_POSITION_FOLLOWING), contactElement)).toBe(true);
      }
      expect(await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth)).toBeLessThanOrEqual(1);
    });
  }
}

test("isolated bilingual property detail renders responsively and switches to the same Spanish slug", async ({
  page,
}, testInfo) => {
  test.skip(!multilingualEnabled, "English preview is intentionally disabled.");
  test.skip(
    !process.env.E2E_DATABASE_URL || !fixtureSlug,
    "Requires an isolated migrated and seeded Phase 4 PostgreSQL fixture plus E2E_PHASE4_PROPERTY_SLUG."
  );

  const response = await page.goto(`/en/listings/${fixtureSlug}`);
  expect(response?.status()).toBe(200);
  await expect(page.locator("html")).toHaveAttribute("lang", "en-US");
  await expect(page.locator("h1")).toBeVisible();
  await expect(page.locator("main")).not.toContainText(/source_hash|job_id|provider_error/i);

  const description = page.locator("section").filter({ hasText: "Description" });
  await expect(description).toBeVisible();
  await expect(description.locator("p.whitespace-pre-line")).toHaveCSS(
    "white-space",
    "pre-line"
  );

  const overflow = await page.evaluate(
    () => document.documentElement.scrollWidth - document.documentElement.clientWidth
  );
  expect(overflow).toBeLessThanOrEqual(1);

  if (testInfo.project.name === "mobile-chromium") {
    await page.getByRole("button", { name: /menu/i }).click();
  }
  const selector = page.locator("[data-language-selector]:visible");
  await expect(selector.getByRole("link", { name: /Espa.*ol \(ES\)/ })).toHaveAttribute(
    "href",
    `/listados/${fixtureSlug}`
  );
});
