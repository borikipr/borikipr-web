import assert from "node:assert/strict";
import { afterEach, test } from "node:test";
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
