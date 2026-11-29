import assert from "node:assert/strict";
import test from "node:test";
import {
  getSignatureDocumentTypeDefinitionOrCaution,
  isKnownSignatureDocumentType,
  normalizeSignatureDocumentType,
} from "../lib/signatures/document-classification.ts";

test("manual entry maps an established label to its stable classification", () => {
  assert.equal(
    normalizeSignatureDocumentType("  Acuse o informe de transacción  "),
    "transaction_acknowledgment",
  );
});

test("custom labels remain distinct from the predefined classifications", () => {
  const value = normalizeSignatureDocumentType("Acuerdo de prueba interno");
  assert.equal(value, "Acuerdo de prueba interno");
  assert.equal(isKnownSignatureDocumentType(value), false);
  assert.equal(
    getSignatureDocumentTypeDefinitionOrCaution(value).scope,
    "formality_caution",
  );
});

test("manual document types reject empty, overlong, and control-character values", () => {
  assert.equal(normalizeSignatureDocumentType(" "), null);
  assert.equal(normalizeSignatureDocumentType("x".repeat(121)), null);
  assert.equal(normalizeSignatureDocumentType("Tipo\ninválido"), null);
});
