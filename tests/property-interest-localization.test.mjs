import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";

const [spanish, english, form, page] = await Promise.all([
  readFile(new URL("../locales/es-PR.ts", import.meta.url), "utf8"),
  readFile(new URL("../locales/en-US.ts", import.meta.url), "utf8"),
  readFile(new URL("../components/PropertyInterestForm.tsx", import.meta.url), "utf8"),
  readFile(new URL("../app/(public)/listados/[slug]/page.tsx", import.meta.url), "utf8"),
]);

test("property interest form copy is provided by both locale dictionaries", () => {
  const requiredKeys = [
    "title", "introduction", "websiteLabel", "fullName", "email", "phone", "message",
    "optional", "requiredField", "invalidEmail", "send", "sending", "success", "invalidFields", "propertyNotFound",
    "rateLimited", "sendError",
  ];
  for (const key of requiredKeys) {
    assert.match(spanish, new RegExp(`${key}:`));
    assert.match(english, new RegExp(`${key}:`));
  }
  assert.match(spanish, /title: "¡Me interesa esta propiedad!"/);
  assert.match(english, /title: "I'm interested in this property!"/);
  assert.match(spanish, /personalAttentionTitle: "Atención personalizada"/);
  assert.match(english, /personalAttentionTitle: "Personalized assistance"/);
});

test("localized copy is passed to the single property interest form without changing its API", () => {
  assert.match(page, /copy=\{copy\.interestForm\}/);
  assert.match(page, /professionalName=\{propiedad\.listingProfessional\?\.displayName \?\? copy\.defaultProfessionalName\}/);
  assert.equal((page.match(/<PropertyInterestForm\b/g) ?? []).length, 1);
  assert.match(form, /fetch\("\/api\/property-interest"/);
  assert.match(form, /propertyId, propertySlug/);
  assert.match(form, /copy\.introduction[\s\S]*replaceAll\("\{property\}"/);
  assert.doesNotMatch(form, /¡Me interesa esta propiedad!|Nombre completo|Correo electrónico|Teléfono|Enviar mensaje|Enviando…/);
});
