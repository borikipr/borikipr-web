import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const gallery = await readFile(
  new URL("../components/GaleriaPropiedad.tsx", import.meta.url),
  "utf8"
);
const detail = await readFile(
  new URL("../app/(public)/listados/[slug]/page.tsx", import.meta.url),
  "utf8"
);

test("property detail delegates localized canonical sharing to the compact share kit", () => {
  assert.match(detail, /const propiedadUrl = `https:\/\/borikipr\.com\$\{propiedadPath\}`/);
  assert.match(detail, /<PropertyShareKit/);
  assert.match(detail, /canonicalUrl=\{propiedadUrl\}/);
  assert.match(detail, /propertySlug=\{propiedad\.slug\}/);
  assert.match(detail, /locale=\{locale\}/);
});

test("main gallery exposes direct previous and next navigation with current position", () => {
  assert.match(gallery, /onClick=\{irAnterior\}/);
  assert.match(gallery, /onClick=\{irSiguiente\}/);
  assert.match(gallery, /\{indiceVisible \+ 1\} \/ \{totalImagenes\}/);
  assert.match(gallery, /aria-live="polite"/);
});

test("gallery thumbnails form a bounded horizontal filmstrip", () => {
  assert.match(gallery, /flex max-w-full snap-x gap-3 overflow-x-auto/);
  assert.match(gallery, /h-20 w-28 shrink-0 snap-start/);
  assert.match(gallery, /miniaturasRef\.current\[indiceVisible\]\?\.scrollIntoView/);
  assert.doesNotMatch(gallery, /mt-6 grid grid-cols-2 gap-4 sm:grid-cols-3/);
  assert.match(gallery, /aria-current=\{activa \? "true" : undefined\}/);
});

test("lightbox is a labelled keyboard-contained dialog", () => {
  assert.match(gallery, /role="dialog"/);
  assert.match(gallery, /aria-modal="true"/);
  assert.match(gallery, /dictionary\.gallery\.dialog/);
  assert.match(gallery, /e\.key === "Escape"/);
  assert.match(gallery, /e\.key === "ArrowLeft"/);
  assert.match(gallery, /e\.key === "ArrowRight"/);
  assert.match(gallery, /e\.key === "Tab"/);
  assert.match(gallery, /botonAbrirRef\.current\?\.focus\(\)/);
});

test("gallery keeps responsive image loading and original ordering", () => {
  assert.match(gallery, /imagenesValidas\.map\(\(item, index\)/);
  assert.match(gallery, /sizes="\(max-width: 1280px\) 100vw, 60vw"/);
  assert.match(gallery, /className="object-cover/);
  assert.match(gallery, /className="object-contain"/);
});

test("property details precede the intact contact card in reading order", () => {
  const main = detail.slice(detail.indexOf("<main"));
  const sections = [
    "<h1",
    "<GaleriaPropiedad",
    "{copy.facts.type}",
    "<PropertyShareKit",
    'data-property-section="description"',
    "priority_registration_cta_click",
    "showing_profile_cta_click",
    "<ListingProfessionalCard",
    "<PropertyInterestForm",
    "<WhatsAppTrackerButton",
    "{copy.buyerProfile}",
  ];
  let previousPosition = -1;
  for (const section of sections) {
    const position = main.indexOf(section);
    assert.ok(position > previousPosition, `Unexpected position for ${section}`);
    previousPosition = position;
  }
  assert.doesNotMatch(main, /\border-(?:\d+|none)\b/);
  assert.equal(detail.match(/\{copy\.descriptionTitle\}/g)?.length, 1);
  assert.equal(detail.match(/<PropertyInterestForm\b/g)?.length, 1);
});
