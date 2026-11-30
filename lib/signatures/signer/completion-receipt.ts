import { createHmac, timingSafeEqual } from "node:crypto";
import { getSignatureSecurityConfig } from "../config";

const RECEIPT_TTL_SECONDS = 20 * 60;

export type CompletionReceipt = Readonly<{
  documentId: string;
  documentVersionId: string;
  finalization: "completed" | "awaiting_signers" | "processing" | "pending";
  expiresAt: number;
}>;

function validUuid(value: unknown): value is string {
  return typeof value === "string" &&
    /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(value);
}

export function createCompletionReceipt(input: Omit<CompletionReceipt, "expiresAt">, now = Date.now()) {
  const config = getSignatureSecurityConfig();
  const receipt: CompletionReceipt = { ...input, expiresAt: Math.floor(now / 1000) + RECEIPT_TTL_SECONDS };
  const payload = Buffer.from(JSON.stringify(receipt)).toString("base64url");
  const unsigned = `${config.currentVersion}.${payload}`;
  const signature = createHmac("sha256", config.currentKey).update(unsigned).digest("hex");
  return `${unsigned}.${signature}`;
}

export function readCompletionReceipt(value: string | undefined, now = Date.now()): CompletionReceipt | null {
  if (!value || value.length > 2048) return null;
  const match = value.match(/^([1-9][0-9]{0,6})\.([A-Za-z0-9_-]+)\.([0-9a-f]{64})$/i);
  if (!match) return null;
  const version = Number(match[1]);
  const config = getSignatureSecurityConfig();
  const key = config.resolveEventHmacKey(version);
  if (!key) return null;
  const expected = createHmac("sha256", key).update(`${match[1]}.${match[2]}`).digest();
  const actual = Buffer.from(match[3], "hex");
  if (actual.byteLength !== expected.byteLength || !timingSafeEqual(actual, expected)) return null;
  let parsed: unknown;
  try {
    parsed = JSON.parse(Buffer.from(match[2], "base64url").toString("utf8"));
  } catch {
    return null;
  }
  if (!parsed || typeof parsed !== "object") return null;
  const receipt = parsed as Partial<CompletionReceipt>;
  if (!validUuid(receipt.documentId) || !validUuid(receipt.documentVersionId) ||
      !["completed", "awaiting_signers", "processing", "pending"].includes(receipt.finalization ?? "") ||
      !Number.isInteger(receipt.expiresAt) || receipt.expiresAt! <= Math.floor(now / 1000) ||
      receipt.expiresAt! > Math.floor(now / 1000) + RECEIPT_TTL_SECONDS + 5) return null;
  return receipt as CompletionReceipt;
}
