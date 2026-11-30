import { createHash } from "node:crypto";
import { S3Client, GetObjectCommand, HeadObjectCommand, ListObjectsV2Command, PutObjectCommand } from "@aws-sdk/client-s3";
import postgres from "postgres";
import dotenv from "dotenv";

dotenv.config({ path: ".env.local", quiet: true });

const SOURCE_BUCKET = required("R2_BUCKET_NAME");
const TARGET_BUCKET = required("SIGNATURES_R2_BUCKET_NAME");
if (SOURCE_BUCKET === TARGET_BUCKET) throw new Error("signature_migration_buckets_must_differ");
if (process.env.SIGNING_ISOLATED_ENVIRONMENT === "true") {
  throw new Error("signature_migration_production_only");
}

const APPLY = process.argv.includes("--apply");
const endpoint = `https://${required("R2_ACCOUNT_ID")}.r2.cloudflarestorage.com`;
const source = client(required("R2_ACCESS_KEY_ID"), required("R2_SECRET_ACCESS_KEY"));
const target = client(required("SIGNATURES_R2_ACCESS_KEY_ID"), required("SIGNATURES_R2_SECRET_ACCESS_KEY"));
const database = postgres(required("DATABASE_URL"), { max: 1, ssl: "require", prepare: false });

function required(name) {
  const value = process.env[name]?.trim();
  if (!value) throw new Error(`signature_migration_missing_${name.toLowerCase()}`);
  return value;
}

function client(accessKeyId, secretAccessKey) {
  return new S3Client({ endpoint, region: "auto", credentials: { accessKeyId, secretAccessKey } });
}

function sha256(bytes) {
  return createHash("sha256").update(bytes).digest("hex");
}

async function listAll() {
  const result = [];
  let continuationToken;
  do {
    const page = await source.send(new ListObjectsV2Command({
      Bucket: SOURCE_BUCKET,
      Prefix: "signatures/",
      ContinuationToken: continuationToken,
    }));
    result.push(...(page.Contents ?? []).filter((item) => item.Key && !item.Key.endsWith("/")));
    continuationToken = page.IsTruncated ? page.NextContinuationToken : undefined;
  } while (continuationToken);
  return result;
}

async function databaseReferences() {
  return database.begin(async (tx) => {
    await tx.unsafe("SET TRANSACTION READ ONLY");
    return tx.unsafe(`
      SELECT source_r2_key AS key, byte_count::bigint AS byte_count, source_sha256 AS sha256
        FROM public.signature_document_versions
       WHERE source_deleted_at IS NULL
      UNION ALL
      SELECT final_r2_key, final_byte_count::bigint, final_pdf_sha256
        FROM public.signature_document_versions
       WHERE final_r2_key IS NOT NULL
      UNION ALL
      SELECT certificate_r2_key, certificate_byte_count::bigint, certificate_sha256
        FROM public.signature_document_versions
       WHERE certificate_r2_key IS NOT NULL
    `);
  });
}

async function readObject(key) {
  const result = await source.send(new GetObjectCommand({ Bucket: SOURCE_BUCKET, Key: key }));
  if (!result.Body || result.ContentType !== "application/pdf") {
    throw new Error("signature_migration_source_not_pdf");
  }
  const bytes = await result.Body.transformToByteArray();
  return { bytes, sha256: sha256(bytes), contentType: result.ContentType };
}

async function verifyTarget(key, byteCount, expectedHash) {
  const head = await target.send(new HeadObjectCommand({ Bucket: TARGET_BUCKET, Key: key }));
  if (Number(head.ContentLength) !== byteCount || head.ContentType !== "application/pdf") {
    throw new Error("signature_migration_target_metadata_mismatch");
  }
  const result = await target.send(new GetObjectCommand({ Bucket: TARGET_BUCKET, Key: key }));
  if (!result.Body) throw new Error("signature_migration_target_unavailable");
  const bytes = await result.Body.transformToByteArray();
  if (bytes.byteLength !== byteCount || sha256(bytes) !== expectedHash) {
    throw new Error("signature_migration_target_hash_mismatch");
  }
}

try {
  const [objects, references] = await Promise.all([listAll(), databaseReferences()]);
  const objectByKey = new Map(objects.map((item) => [item.Key, item]));
  for (const reference of references) {
    const object = objectByKey.get(reference.key);
    if (!object || Number(object.Size) !== Number(reference.byte_count)) {
      throw new Error("signature_migration_database_reference_missing_or_size_mismatch");
    }
  }

  const kinds = new Map();
  for (const object of objects) {
    const key = object.Key;
    if (!/^signatures\/(source|final|certificates|recovery-proof)\//.test(key)) {
      throw new Error("signature_migration_unexpected_key_prefix");
    }
    const kind = key.split("/")[1];
    const group = kinds.get(kind) ?? { objects: 0, bytes: 0 };
    group.objects += 1;
    group.bytes += Number(object.Size ?? 0);
    kinds.set(kind, group);
  }

  let copied = 0;
  for (const object of objects) {
    const key = object.Key;
    const sourceHead = await source.send(new HeadObjectCommand({ Bucket: SOURCE_BUCKET, Key: key }));
    if (Number(sourceHead.ContentLength) !== Number(object.Size) || sourceHead.ContentType !== "application/pdf") {
      throw new Error("signature_migration_source_size_mismatch");
    }
    const reference = references.find((item) => item.key === key);
    const metadataHash = sourceHead.Metadata?.sha256;
    if (reference && metadataHash && reference.sha256 !== metadataHash) {
      throw new Error("signature_migration_database_hash_mismatch");
    }
    if (!APPLY) continue;

    const { bytes, sha256: objectHash } = await readObject(key);
    if (bytes.byteLength !== Number(object.Size)) {
      throw new Error("signature_migration_source_size_mismatch");
    }
    if (reference && reference.sha256 !== objectHash) {
      throw new Error("signature_migration_database_hash_mismatch");
    }

    try {
      await target.send(new PutObjectCommand({
        Bucket: TARGET_BUCKET,
        Key: key,
        Body: bytes,
        ContentLength: bytes.byteLength,
        ContentType: "application/pdf",
        Metadata: { sha256: objectHash },
        IfNoneMatch: "*",
      }));
      copied += 1;
    } catch (error) {
      const status = error?.$metadata?.httpStatusCode;
      if (status !== 412 && error?.name !== "PreconditionFailed") {
        throw new Error("signature_migration_target_write_failed");
      }
    }
    await verifyTarget(key, bytes.byteLength, objectHash);
  }

  console.log(JSON.stringify({
    mode: APPLY ? "apply-copy-and-verify" : "dry-run-read-and-verify",
    sourceObjects: objects.length,
    databaseReferences: references.length,
    targetObjectsCopied: copied,
    targetBucket: TARGET_BUCKET,
    categories: Object.fromEntries(kinds),
    originalsRetained: true,
  }));
} finally {
  await database.end();
  source.destroy();
  target.destroy();
}
