import { createHash, createHmac } from "node:crypto";
import { DeleteObjectCommand, GetObjectCommand, PutObjectCommand } from "@aws-sdk/client-s3";
import { getSignedUrl } from "@aws-sdk/s3-request-presigner";
import { publicMediaStorage } from "@/lib/r2";
import { getSessionSecret } from "./auth";
import { matchesDeclaredType, validateMedia, type MediaPurpose } from "./media-upload";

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
  const meta = file ?? { name: String(data.get("name")), size: Number(data.get("size")), type: String(data.get("type")) };
  if (!targetPattern.test(target) || !/^[a-f0-9]{64}$/.test(hash) ||
      (!file && action !== "sign" && action !== "finish")) return fail(400);
  if (validateMedia(meta, purpose)) return fail(415);
  const { client, bucket: Bucket, base } = publicMediaStorage();
  const folder = meta.type.startsWith("video/") ? "propiedades/videos" : root;
  const ext = meta.name.split(".").pop()!.toLowerCase();
  const path = folder + "/" + hash + "." + ext;
  const key = folder + "/" + hash + "-" + proof(actor, target, path) + "." + ext;
  const temp = { Bucket, Key: folder + "/pending/" + proof(actor, target, "pending/" + path + "/" + meta.size) };
  if (!file && action === "sign") {
    const command = new PutObjectCommand({ ...temp, ContentLength: meta.size, ContentType: "application/octet-stream",
      ContentDisposition: "attachment", IfNoneMatch: "*" });
    const put = await getSignedUrl(client, command, { expiresIn: 300, signableHeaders: new Set(["content-type", "content-length", "if-none-match", "content-disposition"]) });
    return Response.json({ ok: true, put }, { headers: { "Cache-Control": "no-store" } });
  }

  try {
    let bytes: Uint8Array;
    if (file) {
      bytes = new Uint8Array(await file.arrayBuffer());
    } else {
      const object = await client.send(new GetObjectCommand({ ...temp, Range: "bytes=0-" + meta.size }));
      if (!object.Body || object.ContentLength !== meta.size) return fail(400);
      bytes = await object.Body.transformToByteArray();
    }
    if (!matchesDeclaredType(meta.type, bytes) || createHash("sha256").update(bytes).digest("hex") !== hash) return fail(415);
    try {
      await client.send(new PutObjectCommand({ Bucket, Key: key, Body: bytes, ContentType: meta.type, IfNoneMatch: "*" }));
    } catch (error) {
      // The same actor, resource, type and content already completed on a lost response.
      if ((error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode !== 412) throw error;
    }
    return Response.json({ ok: true, urls: [base + "/" + key] });
  } finally {
    // Abandoned transfers stay within the existing public-media reconciliation prefixes.
    if (!file) await client.send(new DeleteObjectCommand(temp)).catch(() => undefined);
  }
}
