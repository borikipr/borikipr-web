import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
import { getSignatureR2BucketName } from "../lib/signatures/storage.ts";

const originalSignatureBucket = process.env.SIGNATURES_R2_BUCKET_NAME;
const originalPublicBucket = process.env.R2_BUCKET_NAME;

afterEach(() => {
  if (originalSignatureBucket === undefined) delete process.env.SIGNATURES_R2_BUCKET_NAME;
  else process.env.SIGNATURES_R2_BUCKET_NAME = originalSignatureBucket;
  if (originalPublicBucket === undefined) delete process.env.R2_BUCKET_NAME;
  else process.env.R2_BUCKET_NAME = originalPublicBucket;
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
