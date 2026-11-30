import assert from "node:assert/strict";
import { after, test } from "node:test";
import { createCompletionReceipt, readCompletionReceipt } from "../lib/signatures/signer/completion-receipt.ts";
import { completionPresentation } from "../lib/signatures/signer/completion-presentation.ts";

const keysEnv = process.env.SIGNATURE_EVENT_HMAC_KEYS_JSON;
const versionEnv = process.env.SIGNATURE_EVENT_HMAC_CURRENT_VERSION;
const networkKeyEnv = process.env.SIGNATURE_NETWORK_EVIDENCE_HMAC_KEY;
const testKey = Buffer.alloc(32, 7).toString("base64url");
process.env.SIGNATURE_EVENT_HMAC_KEYS_JSON = JSON.stringify({ 1: testKey });
process.env.SIGNATURE_EVENT_HMAC_CURRENT_VERSION = "1";
process.env.SIGNATURE_NETWORK_EVIDENCE_HMAC_KEY = testKey;
after(() => {
  if (keysEnv === undefined) delete process.env.SIGNATURE_EVENT_HMAC_KEYS_JSON;
  else process.env.SIGNATURE_EVENT_HMAC_KEYS_JSON = keysEnv;
  if (versionEnv === undefined) delete process.env.SIGNATURE_EVENT_HMAC_CURRENT_VERSION;
  else process.env.SIGNATURE_EVENT_HMAC_CURRENT_VERSION = versionEnv;
  if (networkKeyEnv === undefined) delete process.env.SIGNATURE_NETWORK_EVIDENCE_HMAC_KEY;
  else process.env.SIGNATURE_NETWORK_EVIDENCE_HMAC_KEY = networkKeyEnv;
});

const ids = {
  documentId: "123e4567-e89b-42d3-a456-426614174000",
  documentVersionId: "123e4567-e89b-42d3-a456-426614174001",
};

test("completion receipt is signed, short-lived, and not controlled by URL parameters", () => {
  const now = 1_800_000_000_000;
  const token = createCompletionReceipt({ ...ids, finalization: "completed" }, now);
  assert.deepEqual(readCompletionReceipt(token, now), {
    ...ids, finalization: "completed", expiresAt: Math.floor(now / 1000) + 20 * 60,
  });
  assert.equal(readCompletionReceipt(`${token.slice(0, -1)}${token.endsWith("0") ? "1" : "0"}`, now), null);
  assert.equal(readCompletionReceipt(token, now + 21 * 60_000), null);
  assert.equal(readCompletionReceipt(undefined, now), null);
});

test("single recipient is only described as fully signed after stored final artifacts exist", () => {
  assert.deepEqual(completionPresentation({
    documentStatus: "completed", finalized: true, activeParticipantCount: 1,
    completedParticipantCount: 1, finalization: "completed",
  }), {
    title: "Documento firmado",
    message: "El documento ha sido firmado correctamente. Todas las firmas requeridas han sido completadas.",
  });
  assert.deepEqual(completionPresentation({
    documentStatus: "partially_signed", finalized: false, activeParticipantCount: 2,
    completedParticipantCount: 1, finalization: "awaiting_signers",
  }), {
    title: "Firma completada",
    message: "Tu participación fue completada correctamente. El documento continuará con los demás firmantes.",
  });
});

test("last signer, processing, and temporary finalization failure have distinct confirmations", () => {
  assert.deepEqual(completionPresentation({
    documentStatus: "completed", finalized: true, activeParticipantCount: 3,
    completedParticipantCount: 3, finalization: "completed",
  }), {
    title: "Documento firmado", message: "Todas las firmas requeridas han sido completadas correctamente.",
  });
  assert.equal(completionPresentation({
    documentStatus: "partially_signed", finalized: false, activeParticipantCount: 2,
    completedParticipantCount: 2, finalization: "processing",
  }).message, "Todas las firmas requeridas han sido completadas. Estamos preparando el documento final.");
  assert.deepEqual(completionPresentation({
    documentStatus: "partially_signed", finalized: false, activeParticipantCount: 1,
    completedParticipantCount: 1, finalization: "pending",
  }), {
    title: "Firma registrada", message: "Tu firma fue registrada correctamente. La preparación del documento final está pendiente.",
  });
});
