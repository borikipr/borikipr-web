import assert from "node:assert/strict";
import { readFile } from "node:fs/promises";
import test from "node:test";
import { buildPropertyInterestEmail } from "../lib/leads/property-interest-email.ts";

const route = await readFile(
  new URL("../app/api/property-interest/route.ts", import.meta.url),
  "utf8"
);

function sample(overrides = {}) {
  return {
    property: {
      id: "property-id-123",
      slug: "casa-prueba-ponce",
      title: "Casa de prueba, Ponce",
      municipality: "Ponce",
    },
    customer: {
      name: "Persona de prueba",
      email: "preview@example.test",
      phone: "787-555-0101",
      message: "Interés de prueba.\nSegunda línea con acentos: café, información.",
    },
    ...overrides,
  };
}

test("renders the approved corporate header, sections, link, and footer", () => {
  const html = buildPropertyInterestEmail(sample());

  assert.match(html, /Nuevo interés en una propiedad/);
  assert.match(html, /Erickson Real Estate/);
  assert.match(html, /background: #11518b/);
  assert.match(html, /color: #d4af37/);
  assert.match(html, /Información de la propiedad/);
  assert.match(html, /Información de contacto/);
  assert.match(html, /Mensaje del interesado/);
  assert.match(html, /property-id-123/);
  assert.match(html, /href="https:\/\/borikipr\.com\/listados\/casa-prueba-ponce"/);
  assert.match(html, /Erickson Real Estate · Solicitud recibida desde borikipr\.com/);
});

test("preserves submitted values, accents, and message line breaks", () => {
  const html = buildPropertyInterestEmail(sample());

  assert.match(html, /Persona de prueba/);
  assert.match(html, /preview@example\.test/);
  assert.match(html, /787-555-0101/);
  assert.match(html, /café, información/);
  assert.match(html, /white-space: pre-line/);
  assert.match(html, /Segunda línea/);
});

test("escapes user and property values and safely encodes the property URL", () => {
  const html = buildPropertyInterestEmail(sample({
    property: {
      id: "<property&\"id>",
      slug: "casa & lote?ver=1",
      title: "Casa <Grande> & Café",
      municipality: "Ponce & Juana Díaz",
    },
    customer: {
      name: "Ana <script>alert('x')</script>",
      email: "ana&preview@example.test",
      phone: "787-555-0101",
      message: "<script>no ejecutar</script> & gracias",
    },
  }));

  assert.match(html, /Casa &lt;Grande&gt; &amp; Café/);
  assert.match(html, /Ponce &amp; Juana Díaz/);
  assert.match(html, /&lt;property&amp;&quot;id&gt;/);
  assert.match(html, /Ana &lt;script&gt;alert\(&#39;x&#39;\)&lt;\/script&gt;/);
  assert.match(html, /&lt;script&gt;no ejecutar&lt;\/script&gt; &amp; gracias/);
  assert.match(html, /href="https:\/\/borikipr\.com\/listados\/casa%20%26%20lote%3Fver%3D1"/);
  assert.doesNotMatch(html, /<script>/);
});

test("wraps long dynamic content and omits an empty optional message section", () => {
  const html = buildPropertyInterestEmail(sample({
    property: {
      id: "id-long",
      slug: "property-long",
      title: "Propiedad extensa ".repeat(35),
      municipality: "Municipio",
    },
    customer: {
      name: "Persona de prueba",
      email: "preview@example.test",
      phone: "787-555-0101",
      message: "Mensaje largo con texto. ".repeat(250),
    },
  }));
  const withoutMessage = buildPropertyInterestEmail(sample({
    customer: { ...sample().customer, message: "" },
  }));

  assert.match(html, /max-width: 680px/);
  assert.match(html, /overflow-wrap: break-word/);
  assert.match(html, /word-break: break-word/);
  assert.match(html, /Mensaje del interesado/);
  assert.doesNotMatch(withoutMessage, /Mensaje del interesado/);
  assert.doesNotMatch(withoutMessage, /Segunda línea/);
});

test("keeps the property-interest sending contract and routing unchanged", () => {
  assert.match(route, /subject: `Interés en propiedad: \$\{property\.titulo\}`/);
  assert.match(route, /to: recipient/);
  assert.match(route, /from,/);
  assert.match(route, /replyTo: email/);
  assert.match(route, /buildPropertyInterestEmail\(/);
  assert.match(route, /checkRateLimit\(/);
  assert.doesNotMatch(route, /customer confirmation|confirmation email/i);
});
