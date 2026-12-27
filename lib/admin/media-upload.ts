export const PART_SIZE = 4 * 1024 * 1024;
export type MediaPurpose = "property" | "testimonial";

const extensions: Record<string, string[]> = {
  "image/jpeg": ["jpg", "jpeg"], "image/jpg": ["jpg", "jpeg"],
  "image/png": ["png"], "image/webp": ["webp"],
  "video/mp4": ["mp4"], "video/webm": ["webm"], "video/quicktime": ["mov"],
};

export function validateMedia(file: Pick<File, "name" | "type" | "size">, purpose: MediaPurpose) {
  const video = file.type.startsWith("video/");
  const extension = /\.([a-z0-9]+)$/i.exec(file.name)?.[1].toLowerCase();
  if (!extension || !Object.hasOwn(extensions, file.type) || !extensions[file.type].includes(extension)
      || (purpose === "testimonial" && video)) return "El formato del archivo no es compatible.";
  if (!Number.isSafeInteger(file.size) || file.size <= 0) return "El archivo está vacío o dañado.";
  const limit = purpose === "testimonial" ? 5 : video ? 50 : 10;
  return file.size > limit * 1024 * 1024 ? `El archivo supera el máximo de ${limit} MB.` : "";
}

export class UploadError extends Error {}

const errors: Record<number, string> = {
  400: "Revisa el archivo seleccionado.",
  401: "La sesión caducó. Vuelve a iniciar sesión.",
  403: "No tienes permiso para realizar esta carga.",
  413: "El servidor rechazó la carga por su tamaño.",
  415: "El formato del archivo no es compatible.",
  429: "Demasiadas solicitudes. Espera antes de reintentar.",
};

export function matchesDeclaredType(type: string, bytes: Uint8Array) {
  const ascii = (start: number, length: number) => String.fromCharCode(...bytes.slice(start, start + length));
  if (type === "image/jpeg" || type === "image/jpg") return bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff;
  if (type === "image/png") return bytes[0] === 0x89 && ascii(1, 7) === "PNG\r\n\x1a\n";
  if (type === "image/webp") return ascii(0, 4) === "RIFF" && ascii(8, 4) === "WEBP";
  if (type === "video/webm") return bytes[0] === 0x1a && bytes[1] === 0x45 && bytes[2] === 0xdf && bytes[3] === 0xa3;
  if (type === "video/mp4" || type === "video/quicktime") return ascii(4, 4) === "ftyp" && /^(isom|iso[2-9]|mp4[12]|avc1|qt  |M4V |MSNV|dash)/.test(ascii(8, 4));
  return false;
}


const failure = "No se pudo completar la carga. Intenta nuevamente.";

async function send(url: string, options: RequestInit) {
  let response: Response;
  try {
    response = await fetch(url, { ...options, signal: AbortSignal.timeout(180000), redirect: "error" });
  } catch {
    throw new UploadError("La conexión se interrumpió. Intenta nuevamente.");
  }
  if (!response.ok) {
    throw new UploadError(errors[response.status] || failure);
  }
  return response;
}

async function request(body: FormData) {
  const response = await send("/api/admin/upload", { method: "POST", body });
  if (!response.headers.get("content-type")?.includes("application/json")) throw new UploadError(failure);
  const data = await response.json().catch(() => null);
  if (data?.ok !== true) throw new UploadError(failure);
  return data;
}

export async function uploadMedia(file: File, purpose: MediaPurpose, target: string) {
  const validation = validateMedia(file, purpose);
  if (validation) throw new UploadError(validation);
  const bytes = await file.arrayBuffer();
  if (!matchesDeclaredType(file.type, new Uint8Array(bytes, 0, Math.min(bytes.byteLength, 16)))) {
    throw new UploadError(errors[415]);
  }
  const hash = await crypto.subtle.digest("SHA-256", bytes);
  const body = new FormData();
  body.set("purpose", purpose);
  body.set("target", target);
  body.set("hash", Array.from(new Uint8Array(hash), b => b.toString(16).padStart(2, "0")).join(""));
  if (file.size <= PART_SIZE) {
    body.set("files", file);
  } else {
    body.set("name", file.name);
    body.set("size", String(file.size));
    body.set("type", file.type);
    body.set("attempt", crypto.randomUUID());
    body.set("action", "part");
    try {
      for (let start = 0; start < file.size; start += PART_SIZE) {
        body.set("index", String(start / PART_SIZE));
        body.set("files", file.slice(start, start + PART_SIZE), "part.bin");
        await request(body);
      }
    } catch (error) {
      body.delete("files");
      body.set("action", "cancel");
      await request(body).catch(() => undefined);
      throw error;
    }
    body.delete("files");
    body.set("action", "finish");
  }
  const { urls } = await request(body);
  if (!Array.isArray(urls) || urls.length !== 1 || typeof urls[0] !== "string" ||
      !/^(?:https:\/\/|\/api\/admin\/media\/)[^\s,]+$/.test(urls[0])) throw new UploadError(failure);
  return urls[0] as string;
}
