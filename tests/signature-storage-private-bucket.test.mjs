import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { createHash } from "node:crypto";
import { DeleteObjectCommand, GetObjectCommand, HeadObjectCommand, S3Client } from "@aws-sdk/client-s3";
import {
  createPrivateSignatureR2Storage,
  getSignatureR2BucketName,
} from "../lib/signatures/storage.ts";

const originalSignatureBucket = process.env.SIGNATURES_R2_BUCKET_NAME;
const originalPublicBucket = process.env.R2_BUCKET_NAME;
const originalSignatureAccessKey = process.env.SIGNATURES_R2_ACCESS_KEY_ID;
const originalSignatureSecretKey = process.env.SIGNATURES_R2_SECRET_ACCESS_KEY;
const originalPublicAccessKey = process.env.R2_ACCESS_KEY_ID;
const originalPublicSecretKey = process.env.R2_SECRET_ACCESS_KEY;

afterEach(() => {
  if (originalSignatureBucket === undefined) delete process.env.SIGNATURES_R2_BUCKET_NAME;
  else process.env.SIGNATURES_R2_BUCKET_NAME = originalSignatureBucket;
  if (originalPublicBucket === undefined) delete process.env.R2_BUCKET_NAME;
  else process.env.R2_BUCKET_NAME = originalPublicBucket;
  if (originalSignatureAccessKey === undefined) delete process.env.SIGNATURES_R2_ACCESS_KEY_ID;
  else process.env.SIGNATURES_R2_ACCESS_KEY_ID = originalSignatureAccessKey;
  if (originalSignatureSecretKey === undefined) delete process.env.SIGNATURES_R2_SECRET_ACCESS_KEY;
  else process.env.SIGNATURES_R2_SECRET_ACCESS_KEY = originalSignatureSecretKey;
  if (originalPublicAccessKey === undefined) delete process.env.R2_ACCESS_KEY_ID;
  else process.env.R2_ACCESS_KEY_ID = originalPublicAccessKey;
  if (originalPublicSecretKey === undefined) delete process.env.R2_SECRET_ACCESS_KEY;
  else process.env.R2_SECRET_ACCESS_KEY = originalPublicSecretKey;
});

test("signature storage requires its dedicated private bucket", () => {
  delete process.env.SIGNATURES_R2_BUCKET_NAME;
  process.env.R2_BUCKET_NAME = "public-images";
  assert.throws(() => getSignatureR2BucketName(), /signature_r2_bucket_not_configured/);
});

test("signature storage uses the dedicated bucket, never the public images bucket", () => {
  process.env.R2_BUCKET_NAME = "public-images";
  process.env.SIGNATURES_R2_BUCKET_NAME = "private-signatures";
  assert.equal(getSignatureR2BucketName(), "private-signatures");
});

test("signature storage never falls back to the image bucket credentials", () => {
  process.env.SIGNATURES_R2_BUCKET_NAME = "private-signatures";
  process.env.R2_ACCOUNT_ID = "account";
  process.env.R2_ACCESS_KEY_ID = "image-key";
  process.env.R2_SECRET_ACCESS_KEY = "image-secret";
  delete process.env.SIGNATURES_R2_ACCESS_KEY_ID;
  delete process.env.SIGNATURES_R2_SECRET_ACCESS_KEY;
  assert.throws(() => createPrivateSignatureR2Storage(), /signature_r2_not_configured/);
});

test("R2 verifies historical PDF bytes before deleting objects without SHA-256 metadata", async (t) => {
  process.env.R2_ACCOUNT_ID = "synthetic-account";
  process.env.SIGNATURES_R2_BUCKET_NAME = "private-signatures";
  process.env.SIGNATURES_R2_ACCESS_KEY_ID = "synthetic-key";
  process.env.SIGNATURES_R2_SECRET_ACCESS_KEY = "synthetic-secret";
  const bytes = Buffer.from("%PDF-1.7\nsynthetic");
  const sha256 = createHash("sha256").update(bytes).digest("hex");
  const headers = { ContentLength: bytes.length, ContentType: "application/pdf" };
  let body = bytes;
  let metadata;
  const commands = [];
  t.mock.method(S3Client.prototype, "send", async (command) => {
    commands.push(command);
    assert.equal(command.input.Bucket, "private-signatures");
    if (command instanceof HeadObjectCommand) return { ...headers, ETag: '"etag"', Metadata: metadata };
    if (command instanceof GetObjectCommand) {
      assert.equal(command.input.IfMatch, '"etag"');
      return { ...headers, Body: { transformToByteArray: async () => body } };
    }
    assert.ok(command instanceof DeleteObjectCommand);
    return {};
  });
  const storage = createPrivateSignatureR2Storage();
  const base = "00000000-0000-4000-8000-000000000001/1/" + sha256 + ".pdf";
  const source = { key: "signatures/source/" + base, byteCount: bytes.length, sourceSha256: sha256 };
  const final = { key: "signatures/final/" + base, byteCount: bytes.length, sha256 };
  const certificate = { ...final, key: "signatures/certificates/" + base };
  assert.equal(await storage.deleteSourceIfExact(source), true);
  assert.equal(await storage.deleteFinalIfExact(final), true);
  assert.equal(await storage.deleteCertificateIfExact(certificate), true);

  body = Buffer.alloc(bytes.length);
  assert.equal(await storage.deleteSourceIfExact(source), false);
  metadata = { sha256: "0".repeat(64) };
  assert.equal(await storage.deleteFinalIfExact(final), false);
  assert.equal(commands.filter((c) => c instanceof DeleteObjectCommand).length, 3);
  assert.equal(commands.filter((c) => c instanceof GetObjectCommand).length, 4);
});
