import { Resend } from "resend";
import { getPropiedadBySlug } from "@/lib/queries/propiedades";
import { checkRateLimit, getClientIp, rateLimitResponse } from "@/lib/rate-limit";
import { buildPropertyInterestEmail } from "@/lib/leads/property-interest-email";

export const runtime = "nodejs";

type Inquiry = { name?: unknown; email?: unknown; phone?: unknown; message?: unknown; website?: unknown; propertyId?: unknown; propertySlug?: unknown };

function text(value: unknown, max: number) {
  return typeof value === "string" ? value.trim().slice(0, max) : "";
}

export async function POST(request: Request) {
  try {
    const limit = await checkRateLimit({ key: `property-interest:${getClientIp(request)}`, limit: 5, windowMs: 10 * 60 * 1000 });
    if (!limit.allowed) return rateLimitResponse();
    const body = await request.json() as Inquiry;
    if (text(body.website, 200)) return Response.json({ ok: true });
    const name = text(body.name, 120);
    const email = text(body.email, 254);
    const phone = text(body.phone, 40);
    const message = text(body.message, 2000);
    const propertyId = text(body.propertyId, 80);
    const slug = text(body.propertySlug, 180);
    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || phone.length < 7 || !/^[+\d(][\d\s().+-]{5,39}$/.test(phone) || !slug || !propertyId) {
      return Response.json({ ok: false, error: "Verifica tu nombre, correo electrónico y teléfono." }, { status: 400 });
    }
    const property = await getPropiedadBySlug(slug);
    if (!property || property.id !== propertyId) return Response.json({ ok: false, error: "No pudimos identificar esta propiedad. Actualiza la página e inténtalo nuevamente." }, { status: 400 });

    const apiKey = process.env.RESEND_API_KEY?.trim();
    if (!apiKey) throw new Error("RESEND_API_KEY is not configured");
    const recipient = process.env.CONTACT_TO_EMAIL?.trim() || "ericksonrealestatepr@gmail.com";
    const from = process.env.CONTACT_FROM_EMAIL?.trim() || "onboarding@resend.dev";
    const resend = new Resend(apiKey);
    const { error } = await resend.emails.send({
      from,
      to: recipient,
      replyTo: email,
      subject: `Interés en propiedad: ${property.titulo}`,
      html: buildPropertyInterestEmail({
        property: {
          id: property.id,
          slug: property.slug,
          title: property.titulo,
          municipality: property.municipio,
        },
        customer: { name, email, phone, message },
      }),
    });
    if (error) {
      console.error("PROPERTY INTEREST EMAIL", { name: error.name, statusCode: error.statusCode });
      return Response.json({ ok: false, error: "No se pudo enviar el mensaje. Inténtalo nuevamente más tarde." }, { status: 502 });
    }
    return Response.json({ ok: true });
  } catch (error) {
    console.error("PROPERTY INTEREST SUBMISSION", error instanceof Error ? error.message : "unknown_error");
    return Response.json({ ok: false, error: "No se pudo enviar el mensaje. Inténtalo nuevamente más tarde." }, { status: 500 });
  }
}
