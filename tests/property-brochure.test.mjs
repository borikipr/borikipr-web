import assert from "node:assert/strict";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import test from "node:test";
import { PDFDocument } from "pdf-lib";
import QRCode from "qrcode";
import {
  buildPropertyBrochure,
  formatBrochurePrice,
  normalizePdfText,
  propertyBrochureMetrics,
} from "../lib/brochures/property-brochure.ts";
import { mapPropertyBrochureRow } from "../lib/brochures/property-brochure-data.ts";
import { resolveBrochureEmojiKey } from "../lib/brochures/twemoji-assets.ts";
import { getPublicCharacteristicFacts, resolvePublicCharacteristics } from "../lib/property-characteristics.ts";
import {
  BROCHURE_IMAGE_LIMITS,
  detectSupportedImageFormat,
  fetchPropertyBrochureImages,
  isApprovedPropertyImageUrl,
} from "../lib/brochures/property-brochure-images.ts";

const source = (path) => readFile(new URL(`../${path}`, import.meta.url), "utf8");

function rowFixture({ slug = "casa-prueba-ponce", type = "Casa", legacy = [0, 0, 0, 0],
  counts = [3, 2, 1], construction = ["125", "m2", false], land = [null, null, false],
  reviewed = true, overrides = {} } = {}) {
  return {
    titulo: "Casa de prueba en Ponce", slug, municipio: "Ponce", sector_comunidad: "Sector de prueba",
    tipo_negocio: "venta", tipo_propiedad: type, estado: "disponible", precio: 146000,
    habitaciones: legacy[0], banos: legacy[1], estacionamientos: legacy[2], metros_cuadrados: legacy[3],
    caracteristicas_revisadas: reviewed,
    habitaciones_confirmadas: counts[0], banos_confirmados: counts[1], estacionamientos_confirmados: counts[2],
    area_construccion_valor: construction[0], area_construccion_unidad: construction[1], area_construccion_aproximada: construction[2],
    area_terreno_valor: land[0], area_terreno_unidad: land[1], area_terreno_aproximada: land[2],
    descripcion: "Primer párrafo de la propiedad.\n\nSegundo párrafo con más detalles en Peñuelas.",
    destacado: false, imagenes: [],
    listing_professional: {
      displayName: "Profesional de Prueba",
      avatarUrl: null,
      roleId: "real_estate_broker",
      licenseNumber: "FIXTURE",
      whatsappPhoneE164: "+17875550101",
    },
    ...overrides,
  };
}

function propertyFixture(overrides = {}) {
  return { ...mapPropertyBrochureRow(rowFixture()), ...overrides };
}

test("brochure DTO is an explicit public-safe allowlist with clean canonical URL", () => {
  const mapped = mapPropertyBrochureRow(rowFixture({ overrides: {
    titulo: " Propiedad ", slug: "propiedad-ponce", municipio: " Ponce ", sector_comunidad: null,
    tipo_negocio: "venta", tipo_propiedad: "Casa", estado: "disponible", precio: "100000",
    habitaciones: 3, banos: 2, estacionamientos: 1, metros_cuadrados: 120,
    descripcion: " Descripción ", destacado: false, imagenes: ["https://img.borikipr.com/propiedades/a.jpg", null],
    listing_professional: null,
    account_email: "forbidden@example.com", notas_internas: "forbidden", configuracion_formulario: { private: true },
  } }));
  assert.deepEqual(Object.keys(mapped).sort(), [
    "characteristics", "canonicalUrl", "description", "featured", "imageUrls", "municipality",
    "price", "professional", "propertyType", "sector", "slug", "status",
    "title", "transactionType",
  ].sort());
  assert.equal(mapped.canonicalUrl, "https://borikipr.com/listados/propiedad-ponce");
  assert.equal(JSON.stringify(mapped).includes("forbidden"), false);
});

test("professional projection duplicates the public fail-closed governance conditions", async () => {
  const data = await source("lib/brochures/property-brochure-data.ts");
  for (const condition of [
    /a\.activo = true/, /a\.account_state = 'active'/, /a\.public_profile_enabled = true/,
    /a\.public_profile_approval_state = 'approved'/, /professional_phone_whatsapp_enabled = true/,
    /'real_estate_broker' = ANY/, /'real_estate_salesperson' = ANY/,
  ]) assert.match(data, condition);
  for (const forbidden of ["account email", "recovery_email", "password_hash", "notas_internas", "configuracion_formulario", "lead_events"]) {
    assert.doesNotMatch(data, new RegExp(forbidden, "i"));
  }
});

test("image origin, formats, redirects, and size limits fail closed", async () => {
  assert.equal(isApprovedPropertyImageUrl("https://img.borikipr.com/propiedades/2026/a.jpg"), true);
  assert.equal(isApprovedPropertyImageUrl("https://img.borikipr.com.evil.test/propiedades/a.jpg"), false);
  assert.equal(isApprovedPropertyImageUrl("http://img.borikipr.com/propiedades/a.jpg"), false);
  assert.equal(isApprovedPropertyImageUrl("https://img.borikipr.com/testimonios/a.jpg"), false);

  const jpeg = Uint8Array.from([0xff, 0xd8, 0xff, 0xdb, 0, 1]);
  const png = Uint8Array.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a, 0]);
  assert.equal(detectSupportedImageFormat(jpeg), "jpeg");
  assert.equal(detectSupportedImageFormat(png), "png");
  assert.equal(detectSupportedImageFormat(Uint8Array.from([1, 2, 3])), null);

  const safeFetch = async () => new Response(jpeg, { status: 200, headers: { "content-type": "image/jpeg" } });
  const assets = await fetchPropertyBrochureImages([
    "https://img.borikipr.com/propiedades/video.mp4",
    "https://img.borikipr.com/propiedades/photo.webp",
    "https://img.borikipr.com/propiedades/photo.jpg",
  ], safeFetch);
  assert.equal(assets.length, 1);
  assert.equal(assets[0].format, "jpeg");

  const unsafeRedirect = async () => new Response(null, { status: 302, headers: { location: "https://evil.test/a.jpg" } });
  assert.equal((await fetchPropertyBrochureImages(["https://img.borikipr.com/propiedades/a.jpg"], unsafeRedirect)).length, 0);
  const oversized = async () => new Response(jpeg, { status: 200, headers: { "content-length": String(BROCHURE_IMAGE_LIMITS.maxImageBytes + 1) } });
  assert.equal((await fetchPropertyBrochureImages(["https://img.borikipr.com/propiedades/a.jpg"], oversized)).length, 0);
});

test("land metrics suppress irrelevant zeros while residential metrics remain useful", () => {
  assert.deepEqual(propertyBrochureMetrics(mapPropertyBrochureRow(rowFixture({ type: "Terreno", reviewed: false }))), [
    { label: "Tipo", value: "Terreno" },
  ]);
  assert.equal(propertyBrochureMetrics(propertyFixture()).length, 5);
  assert.equal(formatBrochurePrice(0, "venta"), "Precio próximamente");
  assert.equal(formatBrochurePrice(1200, "renta"), "$1,200/mes");
});

test("PDF generation is valid, selectable-text based, paginated, branded, and image-optional", async () => {
  const qr = new Uint8Array(await QRCode.toBuffer("https://borikipr.com/listados/casa-prueba-ponce", { type: "png" }));
  const shortResult = await buildPropertyBrochure({ property: propertyFixture(), images: [], qrPng: qr, logoPng: null });
  assert.equal(Buffer.from(shortResult.bytes).subarray(0, 4).toString(), "%PDF");
  assert.equal((await PDFDocument.load(shortResult.bytes)).getPageCount(), 2);

  const longResult = await buildPropertyBrochure({
    property: propertyFixture({
      title: "Una propiedad con un título deliberadamente extenso que debe envolver de forma segura",
      description: Array.from({ length: 40 }, (_, index) => `Párrafo ${index + 1}. ${"Contenido descriptivo seguro y seleccionable. ".repeat(6)}`).join("\n\n"),
    }),
    images: [{ bytes: qr, format: "png", sourceUrl: "https://img.borikipr.com/propiedades/qa.png" }, { bytes: qr, format: "png", sourceUrl: "https://img.borikipr.com/propiedades/qa-2.png" }],
    qrPng: qr,
    logoPng: null,
  });
  assert.ok(longResult.pageCount > 4);
  assert.equal((await PDFDocument.load(longResult.bytes)).getPageCount(), longResult.pageCount);
  assert.equal(normalizePdfText("Café — Borikí\u0000"), "Café - Borikí");
  assert.equal(normalizePdfText("𝐔𝐛𝐢𝐜𝐚𝐝𝐚 𝐞𝐧 𝐂𝐨𝐭𝐨 𝐋𝐚𝐮𝐫𝐞𝐥"), "Ubicada en Coto Laurel");
  assert.equal(normalizePdfText("Área, Ñ, ñ, 139.35 m² y 1,500 ft²"), "Área, Ñ, ñ, 139.35 m² y 1,500 ft²");
  assert.equal(normalizePdfText("Ubicación 📍"), "Ubicación [símbolo gráfico no disponible]");
  assert.equal(normalizePdfText("Viñeta • y símbolo ™"), "Viñeta • y símbolo TM");

  const renderer = await source("lib/brochures/property-brochure.ts");
  assert.match(renderer, /page\.drawText/);
  assert.doesNotMatch(renderer, /signatures\//);
});

test("brochure emoji resolver covers common real estate pictographs and ZWJ sequences", () => {
  for (const emoji of [
    "🏡", "🏠", "🏘️", "🏢", "🏬", "🏗️", "🛏️", "🛁", "🚿", "🚽", "🚗", "🅿️", "🏊", "🏊‍♂️", "🔑", "🚪", "🪟",
    "📍", "🗺️", "📌", "🚘", "🛣️", "✈️", "🚶", "🌱", "🌿", "🌳", "🌴", "🌺", "🌊", "🏖️", "⛰️", "☀️", "🌅",
    "💰", "💵", "💲", "💸", "📈", "🤝", "📝", "📋", "📐", "📏", "📞", "☎️", "📱", "📧", "✉️", "📲", "✅", "✔️",
    "⭐", "✨", "🔥", "❤️", "➡️", "🔹", "🔸", "⚠️", "❗", "☕️", "🍽️", "🛒", "🐶", "🐱", "🎉",
  ]) assert.ok(resolveBrochureEmojiKey(emoji), `expected local asset for ${emoji}`);
  assert.equal(resolveBrochureEmojiKey("🧑‍💻"), null);
});

test("brochure descriptions render supported Twemoji locally and use a clean fallback for unsupported sequences", async () => {
  const output = process.env.BROCHURE_SYMBOL_PDF_OUTPUT;
  const qrPng = await QRCode.toBuffer("https://borikipr.com/listados/casa-prueba-ponce");
  const description = [
    "Café, Peñuelas y Borikí: ubicación 📍; naturaleza 🌱 🌿 🌳 🌴 🌺 🌊 🏖️ ⛰️ ☀️ 🌅; precio 💰 💵 💲 💸 📈; brillo ✨; café ☕️.",
    "Hogar 🏡 🏠 🏘️ 🏢 🏬 🏗️; amenidades 🛏️ 🛁 🚿 🚽 🚗 🅿️ 🏊 🏊‍♂️ 🔑 🚪 🪟; ubicación 🗺️ 📌 🚘 🛣️ ✈️ 🚶.",
    "Contacto 📞 ☎️ 📱 📧 ✉️ 📲; presentación ✅ ✔️ ⭐ 🔥 ❤️ ➡️ 🔹 🔸 ⚠️ ❗; estilo 🍽️ 🛒 🐶 🐱 🎉 🤝 📝 📋 📐 📏.",
    "Símbolos: •, m², ft², 21 cuerdas aproximadamente. Secuencia no incluida: 🧑‍💻.",
    ...Array.from({ length: 45 }, (_, index) => `Párrafo largo ${index + 1}: ${"Texto normal con acentos, viñetas • y símbolos legibles. ".repeat(7)}`),
  ].join("\n\n");
  const result = await buildPropertyBrochure({
    property: propertyFixture({ description }), images: [], qrPng, logoPng: null,
  });
  assert.ok(result.pageCount > 4, "description should retain normal multi-page pagination");
  assert.equal((await PDFDocument.load(result.bytes)).getPageCount(), result.pageCount);
  const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const loadingTask = getDocument({ data: new Uint8Array(result.bytes), useSystemFonts: true });
  try {
    const pdf = await loadingTask.promise;
    const contents = [];
    for (let number = 1; number <= pdf.numPages; number++) {
      const page = await pdf.getPage(number);
      contents.push((await page.getTextContent()).items.map(({ str }) => str).join(" "));
    }
    const extracted = contents.join(" ");
    assert.match(extracted, /Café, Peñuelas y Borikí/);
    assert.match(extracted, /•, m², ft², 21 cuerdas aproximadamente/);
    assert.match(extracted, /\[símbolo gráfico no disponible\]/);
    assert.doesNotMatch(extracted, /\[emoji U\+|Café\?+|\?+;/);
    if (output) await writeFile(output, result.bytes);
  } finally {
    await loadingTask.destroy();
  }
});

const noCounts = [null, null, null];
const noMeasurement = [null, null, false];
const fixtures = [
  ["casa", { counts: [3, 2, 2], construction: ["1500", "ft2", false], land: ["500", "m2", false] },
    ["Habitaciones: 3", "Baños: 2", "Estacionamientos: 2", "Área de construcción: 1,500 ft²", "Área de terreno: 500 m²"]],
  ["apartamento", { type: "Apartamento", counts: [0, 1, null], construction: [42.5, "m2", false] },
    ["Habitaciones: 0", "Baños: 1", "Área de construcción: 42.5 m²"]],
  ["condominio", { type: "Condominio", counts: [2, 2, 0], construction: ["139.3500", "m2", false] },
    ["Habitaciones: 2", "Baños: 2", "Estacionamientos: 0", "Área de construcción: 139.35 m²"]],
  ["terreno", { type: "Terreno", counts: [6, null, null], construction: noMeasurement, land: ["2.5000", "cuerda", false] },
    ["Área de terreno: 2.5 cuerdas"]],
  ["terreno-mejoras", { type: "Terreno", counts: [null, 1, null], construction: ["850", "ft2", false], land: ["21", "cuerda", true] },
    ["Baños: 1", "Área de construcción: 850 ft²", "Área de terreno: Aprox. 21 cuerdas"]],
  ["comercial", { type: "Comercial", legacy: [7, 0, 0, 0], counts: [7, 2, 6], construction: ["2400", "ft2", false] },
    ["Baños: 2", "Estacionamientos: 6", "Área de construcción: 2,400 ft²"]],
  ["hacienda-historica", { type: "Terreno", reviewed: false, overrides: {
    titulo: "Fixture Hacienda Monte Carmelo", municipio: "Guayanilla", descripcion: "Descripción de prueba. Aproximadamente 21 cuerdas.",
  } }, []],
  ["hacienda-revisada", { type: "Terreno", counts: noCounts, construction: noMeasurement, land: ["21", "cuerda", true],
    overrides: { titulo: "Fixture Hacienda Monte Carmelo revisada", municipio: "Guayanilla" } },
    ["Área de terreno: Aprox. 21 cuerdas"]],
  ["coto-laurel-historica", { reviewed: false, legacy: [2, 1, 2, 0], overrides: { titulo: "Fixture Coto Laurel", estado: "vendida" } },
    ["Habitaciones: 2", "Baños: 1", "Estacionamientos: 2"]],
  ["confirmadas-borradas", { legacy: [8, 7, 6, 999], counts: noCounts, construction: noMeasurement }, []],
  ["cuerda-singular", { type: "Terreno", counts: noCounts, construction: noMeasurement, land: ["1.0000", "cuerda", false] },
    ["Área de terreno: 1 cuerda"]],
  ["valores-largos", {
    counts: [2147483647, 2147483647, 2147483647],
    construction: ["9999999999.9999", "ft2", true], land: ["9999999999.9999", "cuerda", true],
    overrides: {
      titulo: "Propiedad sintética con un título extenso en la zona de Peñuelas para comprobar el diseño de portada en tres líneas",
      descripcion: Array.from({ length: 20 }, (_, index) => `Párrafo ${index + 1}. ${"Contenido sintético para verificar que la descripción sigue siendo legible. ".repeat(3)}`).join("\n\n"),
    },
  }, ["Habitaciones: 2147483647", "Baños: 2147483647", "Estacionamientos: 2147483647",
    "Área de construcción: Aprox. 9,999,999,999.9999 ft²", "Área de terreno: Aprox. 9,999,999,999.9999 cuerdas"]],
];

test("brochure fixtures match public facts and preserve readable, extractable PDF text", async (t) => {
  const { getDocument } = await import("pdfjs-dist/legacy/build/pdf.mjs");
  const output = process.env.PHASE7_PDF_FIXTURE_OUTPUT;
  const logoPng = output ? await readFile(new URL("../public/logo-erickson.png", import.meta.url)) : null;
  const images = output ? await Promise.all(["fixture-hero.png", "fixture-gallery.png"].map(async (file) => ({
    bytes: await readFile(join(output, file)), format: "png", sourceUrl: file,
  }))) : [];
  for (const [slug, options, expected] of fixtures) {
    await t.test(slug, async () => {
      const row = rowFixture({ slug, ...options, overrides: { titulo: `Propiedad sintética: ${slug}`, ...options.overrides } });
      const property = mapPropertyBrochureRow(row);
      const publicFacts = getPublicCharacteristicFacts(resolvePublicCharacteristics(row.tipo_propiedad, row), "es-PR");
      assert.deepEqual(propertyBrochureMetrics(property), [
        { label: "Tipo", value: row.tipo_propiedad },
        ...publicFacts.map(({ label, value }) => ({ label, value: String(value) })),
      ]);
      assert.deepEqual(publicFacts.map(({ label, value }) => `${label}: ${value}`), expected);
      const qrPng = await QRCode.toBuffer(property.canonicalUrl);
      const result = await buildPropertyBrochure({ property, images, qrPng, logoPng });
      assert.equal(Buffer.from(result.bytes).subarray(0, 4).toString(), "%PDF");
      assert.equal(result.embeddedImageCount, images.length);
      const loadingTask = getDocument({ data: new Uint8Array(result.bytes), useSystemFonts: true });
      const pdf = await loadingTask.promise;
      try {
        const pages = [];
        for (let number = 1; number <= pdf.numPages; number++) {
          const page = await pdf.getPage(number);
          assert.deepEqual(page.view, [0, 0, 612, 792]);
          pages.push((await page.getTextContent()).items.filter((item) => item.str?.trim()));
        }
        const metricItems = pages[0].filter((item) => item.transform[5] > 36 && item.transform[5] < 250 &&
          [7.5, 11].includes(item.transform[0]) && !item.str.endsWith("Puerto Rico"));
        const rendered = metricItems.map(({ str }) => str).join(" ").replace(/\s+/g, " ");
        const expectedText = [`TIPO ${row.tipo_propiedad}`, ...publicFacts.map(({ label, value }) => `${label.toUpperCase()} ${value}`)].join(" ");
        assert.equal(rendered, expectedText);
        for (const item of metricItems) {
          const [, , , height, x, y] = item.transform;
          assert.ok(x >= 40 && x + item.width <= 572, `Out of horizontal bounds: ${item.str}`);
          for (const other of metricItems) {
            if (other === item) continue;
            const [, , , otherHeight, otherX, otherY] = other.transform;
            const overlapX = Math.min(x + item.width, otherX + other.width) - Math.max(x, otherX);
            const overlapY = Math.min(y + height * 0.75, otherY + otherHeight * 0.75) - Math.max(y, otherY);
            assert.ok(overlapX <= 0 || overlapY <= 0, `Overlapping metrics: ${item.str} / ${other.str}`);
          }
        }
        const allText = pages.flatMap((items) => items.map(({ str }) => str)).join(" ");
        assert.match(allText, /Profesional de Prueba.*Lic\. FIXTURE.*WhatsApp: \(787\) 555-0101/);
        assert.match(allText, /Puerto Rico/);
        assert.ok(allText.includes(property.description.split(/[.\n]/)[0]));
        for (const page of pages) assert.ok(page.some(({ str }) => str === "borikipr.com"));
        if (output) await writeFile(join(output, `fixture-${slug}.pdf`), result.bytes);
      } finally {
        await loadingTask.destroy();
      }
    });
  }
});

test("route and Admin action enforce the locked architecture", async () => {
  const [route, actions, imageModule] = await Promise.all([
    source("app/api/admin/propiedades/[id]/brochure/route.ts"),
    source("app/admin/propiedades/PropiedadRowActions.tsx"),
    source("lib/brochures/property-brochure-images.ts"),
  ]);
  assert.match(actions, /Ver en sitio[\s\S]*Generar brochure[\s\S]*Enlace privado de visita/);
  assert.match(actions, /\/api\/admin\/propiedades\/\$\{id\}\/brochure/);
  assert.match(actions, /_blank/);
  assert.match(route, /requireModuleAccess\("properties", "view"\)/);
  assert.match(route, /Content-Type": "application\/pdf"/);
  assert.match(route, /Content-Disposition": `inline;/);
  assert.match(route, /Cache-Control": "private, no-store"/);
  assert.match(route, /X-Robots-Tag": "noindex"/);
  assert.match(route, /QRCode\.toBuffer\(property\.canonicalUrl/);
  assert.doesNotMatch(route, /utm_|property-share|signatures\//i);
  assert.doesNotMatch(`${route}\n${imageModule}`, /PutObject|INSERT|UPDATE|DELETE FROM|cron|scheduler|\/api\/track/i);
});
