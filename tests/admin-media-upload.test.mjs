import assert from "node:assert/strict";
import test from "node:test";
import { S3Client } from "@aws-sdk/client-s3";
import { uploadMedia, validateMedia, matchesDeclaredType } from "../lib/admin/media-upload.ts";

const MB = 1024 * 1024;
const image = new File([Uint8Array.of(255,216,255,217)], "foto.jpg", { type: "image/jpeg" });
const target = crypto.randomUUID();

test("límites por archivo y formatos por módulo", () => {
  for (const [type, ext, max] of [
    ["image/jpeg","jpeg",10], ["image/png","png",10], ["image/webp","webp",10],
    ["video/mp4","mp4",50], ["video/webm","webm",50], ["video/quicktime","mov",50],
  ]) {
    const file = { type, name: "x." + ext, size: max * MB };
    assert.equal(validateMedia(file, "property"), "");
    assert.ok(validateMedia({ ...file, size: file.size + 1 }, "property"));
    assert.ok(validateMedia(file, "testimonial"));
    assert.equal(Boolean(validateMedia({ ...file, size: 5 * MB }, "testimonial")), max === 50);
    assert.ok(validateMedia({ ...file, name: "x.svg" }, "property"));
    assert.equal(matchesDeclaredType(type, new Uint8Array(16)), false);
  }
  assert.ok(validateMedia({ type: "image/gif", name: "a.gif", size: 100 }, "property"));
});

test("errores HTTP, JSON inválido y desconexión no revelan el cuerpo", async t => {
  const raw = "Request Entity Too Large";
  await assert.rejects(new Response(raw, { status: 413 }).json(), SyntaxError);
  const mock = t.mock.method(globalThis, "fetch");
  for (const status of [400,401,403,413,415,429,500,502,503,504,200]) {
    mock.mock.mockImplementation(async () => new Response(raw, { status }));
    await assert.rejects(uploadMedia(image, "property", target), e => !/Request|JSON|token/.test(e.message));
  }
  mock.mock.mockImplementation(async () => new Response("{", { headers: { "content-type": "application/json" } }));
  await assert.rejects(uploadMedia(image, "testimonial", target), /completar/);
  mock.mock.mockImplementation(async () => { throw new Error("private"); });
  await assert.rejects(uploadMedia(image, "testimonial", target), /conexión/);
  assert.equal(mock.mock.callCount(), 13);
});

test("partes cifradas locales, S3 simulado, reenvío idempotente y aislamiento de recursos", async t => {
  Object.assign(process.env, {
    DATABASE_URL: "postgresql://test:test@127.0.0.1:65432/test",
    SESSION_SECRET: "synthetic-session-not-for-production-12345",
    R2_ACCOUNT_ID: "fixture", R2_ACCESS_KEY_ID: "fixture", R2_SECRET_ACCESS_KEY: "fixture",
    R2_BUCKET_NAME: "fixture", R2_PUBLIC_BASE_URL: "https://example.invalid",
  });
  const { handleMedia, assertMedia } = await import("../lib/admin/media-storage.ts");
  const stored = new Map();
  t.mock.method(S3Client.prototype, "send", async command => {
    const { Key, Body, IfNoneMatch } = command.input;
    if (command.constructor.name === "GetObjectCommand") {
      const bytes = stored.get(Key);
      return { ContentLength: bytes.length, Body: { transformToByteArray: async () => bytes } };
    }
    if (command.constructor.name === "DeleteObjectCommand") return stored.delete(Key);
    assert.equal(IfNoneMatch, "*");
    if (stored.has(Key)) throw { $metadata: { httpStatusCode: 412 } };
    if (Key.includes("/pending/")) assert.notDeepEqual(Body.subarray(0,3), Buffer.from([255,216,255]));
    stored.set(Key, Body);
  });
  let fault = "disconnect";
  t.mock.method(globalThis, "fetch", async (url, { body, method }) => {
    assert.equal(url, "/api/admin/upload");
    assert.equal(method, "POST");
    assert.ok((body.get("files")?.size ?? 0) <= 4 * MB);
    if (fault === "disconnect" && body.get("action") === "part" && body.get("index") === "1") throw new TypeError();
    if (fault === "corrupt" && body.get("action") === "finish") stored.values().next().value[25] ^= 1;
    const root = body.get("purpose") === "property" ? "propiedades" : "testimonios";
    return handleMedia(body, root, "actor", body.get("files"));
  });
  const big = new File([image, new Uint8Array(10 * MB - image.size)], image.name, { type: image.type });
  await assert.rejects(uploadMedia(big, "property", target), /conexión/);
  assert.equal(stored.size, 0);
  fault = "corrupt";
  await assert.rejects(uploadMedia(big, "property", target));
  assert.equal(stored.size, 0);
  fault = "";
  const url = await uploadMedia(big, "property", target);
  assert.equal(await uploadMedia(big, "property", target), url);
  assert.equal(stored.size, 1);
  assertMedia([url], [], "actor", target, "property");
  assert.throws(() => assertMedia([url], [], "other", target, "property"));
  assert.throws(() => assertMedia([url], [], "actor", crypto.randomUUID(), "property"));
  assert.throws(() => assertMedia([url], [], "actor", target, "testimonial"));
  assert.throws(() => assertMedia([url,url], [], "actor", target, "property"));
  const photo = await uploadMedia(image, "testimonial", target);
  assertMedia([photo], [], "actor", target, "testimonial");
  assertMedia([photo], [photo], "other", target, "testimonial");
});

test("Preview exige bucket aislado, URL relativa y lectura privada", async () => {
  const { publicMediaStorage } = await import("../lib/r2.ts");
  const prior = { ...process.env };
  try {
    Object.assign(process.env, { VERCEL_ENV: "preview", R2_ACCOUNT_ID: "fixture",
      R2_ACCESS_KEY_ID: "fixture", R2_SECRET_ACCESS_KEY: "fixture", R2_BUCKET_NAME: "fixture" });
    delete process.env.R2_PUBLIC_BASE_URL;
    assert.throws(() => publicMediaStorage());
    process.env.R2_BUCKET_NAME = "boriki-imagesre-preview";
    assert.equal(publicMediaStorage().base, "/api/admin/media");
    process.env.R2_PUBLIC_BASE_URL = "https://example.invalid";
    assert.throws(() => publicMediaStorage());
    process.env.VERCEL_ENV = "production";
    assert.throws(() => publicMediaStorage());
  } finally {
    for (const key of Object.keys(process.env)) if (!(key in prior)) delete process.env[key];
    Object.assign(process.env, prior);
  }
});
