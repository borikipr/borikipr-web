import { expect, test, type Page } from "@playwright/test";

const base = process.env.E2E_BASE_URL;
const isolated = Boolean(process.env.E2E_PROPERTY_CHARACTERISTICS_PUBLIC === "1" && base &&
  ["127.0.0.1", "localhost"].includes(new URL(base).hostname));
const fixtures = [
  ["fase6-casa", "Casa", "House", [["3", "2", "2", "1,500 ft²", "500 m²"], [0, 1, 2, 3, 4]]],
  ["fase6-apartamento", "Apartamento", "Apartment", [["0", "1", "42.5 m²"], [0, 1, 3]]],
  ["fase6-condominio", "Condominio", "Condominium", [["2", "2", "0", "139.35 m²"], [0, 1, 2, 3]]],
  ["fase6-terreno", "Terreno", "Land", [["2.5 cuerdas"], [4]]],
  ["fase6-hacienda-revisada", "Terreno", "Land", [["Aprox. 21 cuerdas"], [4]]],
  ["fase6-mejoras", "Terreno", "Land", [["1", "850 ft²", "21 cuerdas"], [1, 3, 4]]],
  ["fase6-comercial", "Comercial", "Commercial", [["2", "6", "2,400 ft²"], [1, 2, 3]]],
  ["hacienda-monte-carmelo-cascadas-cafe-guayanilla", "Terreno", "Land", [[], []]],
  ["casa-cotolaurel-ponce", "Casa", "House", [["2", "1", "2"], [0, 1, 2]]],
  ["fase6-omitidas", "Casa", "House", [[], []]],
  ["fase6-larga", "Terreno", "Land", [["Aprox. 9,999,999,999.9999 m²"], [4]]],
] as const;

const factsCard = '[data-property-section="facts"]';
const shareCard = '[aria-label="Compartir propiedad"], [aria-label="Share property"]';

async function assertLayout(page: Page) {
  const gallery = page.locator('[data-property-section="gallery"]');
  const facts = page.locator(factsCard);
  const share = page.locator(shareCard);
  const description = page.locator('[data-property-section="description"]:visible');
  const contact = page.locator('[data-property-section="contact"]');
  await expect(description).toHaveCount(1);
  await expect(contact.locator("#property-interest-title")).toHaveCount(1);
  const [g, f, s, d, c, footer] = await Promise.all(
    [gallery, facts, share, description, contact, page.locator("footer").first()].map((node) => node.boundingBox()),
  );
  if (!g || !f || !s || !d || !c || !footer) throw new Error("Missing property layout geometry");
  expect(f.y + f.height).toBeLessThanOrEqual(s.y + 1);
  if ((page.viewportSize()?.width ?? 0) >= 1024) {
    expect(g.x + g.width).toBeLessThan(f.x);
    expect(d.x).toBeCloseTo(g.x, 0);
    expect(d.y).toBeGreaterThanOrEqual(g.y + g.height - 1);
    expect(c.y).toBeGreaterThan(s.y);
  } else {
    expect(f.y).toBeGreaterThanOrEqual(g.y + g.height - 1);
    expect(d.y).toBeGreaterThanOrEqual(s.y + s.height - 1);
    expect(c.y).toBeGreaterThanOrEqual(d.y + d.height - 1);
    expect(footer.y).toBeGreaterThanOrEqual(c.y + c.height - 1);
  }
}

test.describe("public characteristics on isolated properties", () => {
  test.skip(!isolated, "Requires the disposable bilingual public property fixture.");

  test.beforeEach(async ({ page }, info) => {
    if (info.project.name === "desktop-chromium") await page.setViewportSize({ width: 1440, height: 900 });
  });

  for (const locale of ["es", "en"]) {
    test(`details and metadata (${locale})`, async ({ page }, info) => {
      test.setTimeout(90_000);
      const english = locale === "en";
      const names = english
        ? ["Bedrooms", "Bathrooms", "Parking spaces", "Construction area", "Land area"]
        : ["Habitaciones", "Baños", "Estacionamientos", "Área de construcción", "Área de terreno"];
      let completeCardHeight = 0;
      for (const [slug, es, en, [values, keys]] of fixtures) {
        const response = await page.goto(`${english ? "/en/listings" : "/listados"}/${slug}`);
        expect(response?.status()).toBe(200);
        await expect(page.locator("html")).toHaveAttribute("lang", english ? "en-US" : "es-PR");
        const facts = page.locator(factsCard);
        const labels = [english ? "Type" : "Tipo", english ? "Status" : "Estado", ...keys.map((key) => names[key])];
        await expect(facts.locator(":scope > div > p:first-child")).toHaveText(labels);
        await expect(facts.locator(":scope > div > p:nth-child(2)")).toHaveText([
          english ? en : es,
          slug.includes("coto") || slug === "fase6-larga" ? (english ? "Sold" : "Vendida") : (english ? "Available" : "Disponible"),
          ...values.map((value) => english ? value.replace("Aprox.", "Approx.") : value),
        ]);
        const fits = await facts.evaluate((card) =>
          [...card.querySelectorAll("p")].every((text) => text.scrollWidth <= text.clientWidth + 1) &&
          document.documentElement.scrollWidth <= window.innerWidth + 1,
        );
        expect(fits).toBe(true);
        const cardHeight = (await facts.boundingBox())?.height ?? 0;
        if (slug === "fase6-casa") completeCardHeight = cardHeight;
        if (keys.length === 0) expect(cardHeight).toBeLessThan(completeCardHeight);
        const metadata = await page.locator('script[type="application/ld+json"]').evaluateAll((scripts) =>
          scripts.flatMap((script) => JSON.parse(script.textContent ?? "{}")).find((item) => item["@type"] === "Offer")?.itemOffered,
        );
        expect(metadata).toBeDefined();
        const bedroomIndex = Array.from<number>(keys).indexOf(0);
        const bathIndex = Array.from<number>(keys).indexOf(1);
        expect(metadata.numberOfBedrooms).toBe(bedroomIndex < 0 ? undefined : Number(values[bedroomIndex]));
        expect(metadata.numberOfBathroomsTotal).toBe(bathIndex < 0 ? undefined : Number(values[bathIndex]));
        const constructionIndex = Array.from<number>(keys).indexOf(3);
        if (constructionIndex < 0) expect(metadata.floorSize).toBeUndefined();
        else {
          const area = values[constructionIndex];
          expect(metadata.floorSize).toMatchObject({
            value: Number(area.split(" ")[0].replaceAll(",", "")),
            unitCode: area.endsWith("ft²") ? "FTK" : "MTK",
          });
        }
        if (slug === "fase6-casa" || slug.startsWith("hacienda-")) await assertLayout(page);
        if (info.project.name === "desktop-chromium" || english) {
          await facts.screenshot({ path: info.outputPath(`${locale}-${slug}.png`) });
        }
      }
    });
  }

  test("laptop layout and long measurement", async ({ page }, info) => {
    test.skip(info.project.name !== "desktop-chromium", "The dedicated laptop viewport runs on desktop Chromium.");
    await page.setViewportSize({ width: 1280, height: 800 });
    await page.goto("/listados/fase6-larga");
    await assertLayout(page);
    await expect(page.locator(factsCard)).toContainText("Aprox. 9,999,999,999.9999 m²");
    await page.locator(factsCard).screenshot({ path: info.outputPath("laptop-ficha.png") });
  });

  test("listings, featured and recommendations use the same known values and filters", async ({ page }, info) => {
    for (const [prefix, lang] of [["/listados", "es"], ["/en/listings", "en"]]) {
      await page.goto(`${prefix}?q=Fase%206`);
      const card = (name: string) => page.locator("article").filter({ has: page.getByRole("heading", { name, exact: true }) });
      await expect(card("Apartamento Fase 6")).toContainText("42.5 m²");
      await expect(card("Casa Fase 6")).toContainText("1,500 ft²");
      await expect(card("Casa Fase 6")).not.toContainText("500 m²");
      await expect(card("Terreno con mejoras Fase 6")).toContainText("21 cuerdas");
      await expect(card("Terreno con mejoras Fase 6")).not.toContainText("850 ft²");
      await card("Casa Fase 6").screenshot({ path: info.outputPath(`${lang}-tarjeta-listado.png`) });
      await page.goto(`${prefix}?habitaciones=0`);
      await expect(card("Apartamento Fase 6")).toHaveCount(1);
      await expect(card("Histórica positiva Fase 6")).toHaveCount(1);
      for (const name of ["Comercial Fase 6", "Terreno Fase 6", "Características desconocidas Fase 6", "Hacienda Monte Carmelo"]) {
        await expect(card(name)).toHaveCount(0);
      }
      await page.goto(`${prefix}?habitaciones=2%2B`);
      await expect(card("Histórica positiva Fase 6")).toHaveCount(1);
      await expect(card("Apartamento Fase 6")).toHaveCount(0);
      await page.goto(`${prefix}?banos=0`);
      await expect(card("Cero baños Fase 6")).toHaveCount(1);
      await expect(card("Características desconocidas Fase 6")).toHaveCount(0);
      await expect(card("Hacienda Monte Carmelo")).toHaveCount(0);
      await page.goto(`${prefix}?banos=1%2B`);
      await expect(card("Cero baños Fase 6")).toHaveCount(0);
      await expect(card("Comercial Fase 6")).toHaveCount(1);
    }
    await page.goto("/");
    const studio = page.locator("article").filter({ hasText: "Apartamento Fase 6" });
    await expect(studio.locator('[aria-label="Habitaciones: 0"]')).toBeVisible();
    await expect(page.locator("article").filter({ hasText: "Características desconocidas Fase 6" })
      .locator('[aria-label^="Habitaciones:"]')).toHaveCount(0);
    await page.goto("/listados/hacienda-monte-carmelo-cascadas-cafe-guayanilla");
    const recommendation = page.locator("article").filter({ hasText: "Apartamento Fase 6" });
    await expect(recommendation).toContainText(/0\s+hab/i);
    await page.goto("/listados/fase6-proximamente");
    const priority = page.locator('[data-property-section="contact"] a[href$="/registro-prioritario"]');
    await expect(priority).toBeVisible();
    if (info.project.name === "desktop-chromium") {
      expect((await priority.boundingBox())?.y).toBeLessThan((await page.locator(factsCard).boundingBox())?.y ?? 0);
    }
  });
});
