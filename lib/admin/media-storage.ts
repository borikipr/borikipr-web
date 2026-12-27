import { createCipheriv, createDecipheriv, randomBytes, createHash, createHmac } from "node:crypto";
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { publicMediaStorage } from "@/lib/r2";
import { getSessionSecret } from "./auth";
import { PART_SIZE, matchesDeclaredType, validateMedia, type MediaPurpose } from "./media-upload";

const targetPattern = /^(?:new-)?[a-f0-9]{8}-(?:[a-f0-9]{4}-){3}[a-f0-9]{12}$/;
const fail = (status: number) => Response.json({ ok: false }, { status });

function proof(actor: string, target: string, path: string) {
  return createHmac("sha256", getSessionSecret())
    .update(JSON.stringify(["admin-media-v1", actor, target, path])).digest("hex");
}

// Only the server returns a signed permanent key, after checking the bytes and writing the object.
export function assertMedia(urls: string[], existing: string[], actor: string, target: string, purpose: MediaPurpose, draft = false) {
  const seen = new Set<string>();
  for (const url of urls) {
    if (seen.has(url)) throw new Error("Duplicate media");
    seen.add(url);
    if (existing.includes(url)) continue;
    const { base } = publicMediaStorage();
    const key = url.slice(base.length + 1);
    const match = /^(propiedades(?:\/videos)?|testimonios)\/([a-f0-9]{64})-([a-f0-9]{64})\.(jpg|jpeg|png|webp|mov|mp4|webm)$/.exec(key);
    if (draft !== target.startsWith("new-") || !targetPattern.test(target) || !match || url !== base + "/" + key ||
        (purpose === "testimonial") !== (match[1] === "testimonios") ||
        match[3] !== proof(actor, target, match[1] + "/" + match[2] + "." + match[4])) {
      throw new Error("Invalid media");
    }
  }
}

export async function handleMedia(data: FormData, root: "testimonios" | "propiedades", actor: string, file?: File) {
  const purpose = root === "testimonios" ? "testimonial" : "property";
  const target = String(data.get("target"));
  const hash = String(data.get("hash"));
  const action = data.get("action");
  const single = action === null && file;
  const meta = single || { name: String(data.get("name")), size: Number(data.get("size")), type: String(data.get("type")) };
  if (!targetPattern.test(target) || !/^[a-f0-9]{64}$/.test(hash)) return fail(400);
  if (validateMedia(meta, purpose)) return fail(415);
  const { client, bucket: Bucket, base } = publicMediaStorage();
  const folder = meta.type.startsWith("video/") ? "propiedades/videos" : root;
  const ext = meta.name.split(".").pop()!.toLowerCase();
  const path = folder + "/" + hash + "." + ext;
  const key = folder + "/" + hash + "-" + proof(actor, target, path) + "." + ext;

  let bytes: Uint8Array;
  if (single) {
    if (single.size > PART_SIZE) return fail(413);
    bytes = new Uint8Array(await single.arrayBuffer());
  } else {
    // Each attempt has independent encrypted parts, including on the public production bucket.
    const attempt = String(data.get("attempt"));
    if (meta.size <= PART_SIZE || !targetPattern.test(attempt)) return fail(400);
    const scope = [path, meta.size, attempt].join("/");
    const prefix = folder + "/pending/" + proof(actor, target, "parts/" + scope) + "/";
    const secret = Buffer.from(proof(actor, target, "encryption/" + scope), "hex");
    const count = Math.ceil(meta.size / PART_SIZE);
    const parts = Array.from({ length: count }, (_, index) => ({
      Key: prefix + index, length: Math.min(PART_SIZE, meta.size - index * PART_SIZE),
    }));
    if (action === "part" && file) {
      const index = Number(data.get("index"));
      const part = parts[index];
      if (!data.has("index") || !part || file.size !== part.length) return fail(400);
      const raw = Buffer.from(await file.arrayBuffer());
      if (index === 0 && !matchesDeclaredType(meta.type, raw)) return fail(415);
      const iv = randomBytes(12);
      const cipher = createCipheriv("aes-256-gcm", secret, iv);
      cipher.setAAD(Buffer.from(part.Key));
      const ciphertext = Buffer.concat([iv, cipher.update(raw), cipher.final(), cipher.getAuthTag()]);
      await client.send(new PutObjectCommand({
        Bucket, Key: part.Key, Body: ciphertext, ContentType: "application/octet-stream",
        CacheControl: "no-store", IfNoneMatch: "*",
      }));
      return Response.json({ ok: true });
    }
    if (file || (action !== "finish" && action !== "cancel")) return fail(400);
    try {
      if (action === "cancel") return Response.json({ ok: true });
      const output = Buffer.alloc(meta.size);
      // Bound parallel R2 reads and place each part at its declared offset.
      for (let start = 0; start < count; start += 3) {
        await Promise.all(parts.slice(start, start + 3).map(async ({ Key, length }, offset) => {
          const object = await client.send(new GetObjectCommand({ Bucket, Key }));
          if (!object.Body || object.ContentLength !== length + 28) throw new Error("Incomplete upload");
          const encrypted = await object.Body.transformToByteArray();
          const decipher = createDecipheriv("aes-256-gcm", secret, encrypted.subarray(0, 12));
          decipher.setAAD(Buffer.from(Key));
          decipher.setAuthTag(encrypted.subarray(-16));
          const chunk = decipher.update(encrypted.subarray(12, -16));
          decipher.final();
          chunk.copy(output, (start + offset) * PART_SIZE);
        }));
      }
      bytes = output;
    } finally {
      // Abandoned transfers stay inside the existing media reconciliation prefixes.
      await Promise.allSettled(parts.map(({ Key }) => client.send(new DeleteObjectCommand({ Bucket, Key }))));
    }
  }
  if (!matchesDeclaredType(meta.type, bytes) || createHash("sha256").update(bytes).digest("hex") !== hash) return fail(415);
  try {
    await client.send(new PutObjectCommand({ Bucket, Key: key, Body: bytes, ContentType: meta.type, IfNoneMatch: "*" }));
  } catch (error) {
    // Only this actor, target and content can produce this permanent object key.
    if ((error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode !== 412) throw error;
  }
  return Response.json({ ok: true, urls: [base + "/" + key] });
}
