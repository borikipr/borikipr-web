import { GetObjectCommand } from "@aws-sdk/client-s3";
import { AdminAccessError, requireModuleAccess } from "@/lib/admin/access-context";
import { publicMediaStorage } from "@/lib/r2";

const headers = {
  "Cache-Control": "private, no-store",
  "X-Content-Type-Options": "nosniff",
  "Cross-Origin-Resource-Policy": "same-origin",
  "Content-Security-Policy": "default-src 'none'; sandbox",
};
const fail = (status: number) => new Response(null, { status, headers });

export async function GET(request: Request, context: { params: Promise<{ path: string[] }> }) {
  if (process.env.VERCEL_ENV !== "preview") return fail(404);
  const key = (await context.params).path.join("/");
  const name = "[a-f0-9]{64}-[a-f0-9]{64}";
  const photo = new RegExp("^(propiedades|testimonios)/" + name + "\\.(jpg|jpeg|png|webp)$");
  const video = new RegExp("^propiedades/videos/" + name + "\\.(mp4|mov|webm)$");
  if (!photo.test(key) && !video.test(key)) return fail(404);

  try {
    await requireModuleAccess(key.startsWith("testimonios/") ? "testimonials" : "properties");
    const range = request.headers.get("range");
    if (range && !/^bytes=(?:\d+-\d*|-\d+)$/.test(range)) return fail(416);
    const { client, bucket } = publicMediaStorage();
    const object = await client.send(new GetObjectCommand({
      Bucket: bucket, Key: key, Range: range || undefined,
    }), { abortSignal: request.signal });
    if (!object.Body) return fail(404);
    const type = key.endsWith(".mov") ? "video/quicktime" :
      (video.test(key) ? "video/" : "image/") + key.split(".").pop()!.replace(/^jpg$/, "jpeg");
    return new Response(object.Body.transformToWebStream(), {
      status: object.ContentRange ? 206 : 200,
      headers: {
        ...headers,
        "Content-Type": type,
        "Accept-Ranges": "bytes",
        ...(object.ContentLength != null && { "Content-Length": String(object.ContentLength) }),
        ...(object.ContentRange && { "Content-Range": object.ContentRange }),
      },
    });
  } catch (error) {
    if (error instanceof AdminAccessError) return fail(error.code === "unauthenticated" ? 401 : 403);
    const status = (error as { $metadata?: { httpStatusCode?: number } }).$metadata?.httpStatusCode;
    return fail(status === 416 || status === 404 ? status : 503);
  }
}
