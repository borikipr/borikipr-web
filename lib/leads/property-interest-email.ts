export type PropertyInterestEmailInput = {
  property: {
    id: string;
    slug: string;
    title: string;
    municipality: string;
  };
  customer: {
    name: string;
    email: string;
    phone: string;
    message: string;
  };
};

export function buildPropertyInterestEmail({
  property,
  customer,
}: PropertyInterestEmailInput) {
  const propertyUrl = `https://borikipr.com/listados/${encodeURIComponent(property.slug)}`;
  const messageSection = customer.message
    ? `<h3 style="margin: 20px 0 12px;">Mensaje del interesado</h3>
       <div style="border: 1px solid #e8e8e8; border-radius: 10px; background: #f8f8f8; padding: 16px; color: #4d4d4d; white-space: pre-line; overflow-wrap: break-word; word-break: break-word;">${escapeHtml(customer.message)}</div>`
    : "";

  return `<!doctype html>
    <html lang="es">
    <head>
      <meta charset="UTF-8">
      <meta http-equiv="Content-Type" content="text/html; charset=UTF-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Nuevo interés en una propiedad</title>
    </head>
    <body style="margin: 0; padding: 0;">
      <div style="font-family: Arial, Helvetica, sans-serif; color: #111; line-height: 1.6; padding: 24px;">
        <div style="max-width: 680px; margin: 0 auto; border: 1px solid #e8e8e8; border-radius: 18px; overflow: hidden;">
          <div style="background: #11518b; padding: 20px 24px;">
            <h2 style="margin: 0; color: #d4af37; font-size: 22px;">
              Nuevo interés en una propiedad
            </h2>
            <p style="margin: 6px 0 0; color: rgba(255,255,255,0.85); font-size: 14px;">
              Erickson Real Estate
            </p>
          </div>

          <div style="padding: 24px;">
            <h3 style="margin: 0 0 12px;">Información de la propiedad</h3>
            <p style="margin: 0 0 12px; overflow-wrap: break-word; word-break: break-word;"><strong>Propiedad:</strong> ${escapeHtml(property.title)}</p>
            <p style="margin: 0 0 12px;"><strong>Municipio:</strong> ${escapeHtml(property.municipality)}</p>
            <p style="margin: 0 0 12px; overflow-wrap: break-word; word-break: break-word;"><strong>ID:</strong> ${escapeHtml(property.id)}</p>
            <p style="margin: 0 0 20px; overflow-wrap: break-word; word-break: break-word;"><strong>Enlace:</strong> <a href="${escapeHtml(propertyUrl)}" style="color: #11518b;">${escapeHtml(propertyUrl)}</a></p>

            <h3 style="margin: 20px 0 12px;">Información de contacto</h3>
            <p style="margin: 0 0 12px;"><strong>Nombre:</strong> ${escapeHtml(customer.name)}</p>
            <p style="margin: 0 0 12px;"><strong>Teléfono:</strong> ${escapeHtml(customer.phone)}</p>
            <p style="margin: 0 0 20px; overflow-wrap: break-word; word-break: break-word;"><strong>Correo electrónico:</strong> ${escapeHtml(customer.email)}</p>

            ${messageSection}
          </div>

          <div style="background: #f8f8f8; padding: 20px 24px; border-top: 1px solid #e8e8e8;">
            <p style="margin: 0; font-size: 12px; color: #666;">
              Erickson Real Estate · Solicitud recibida desde borikipr.com
            </p>
          </div>
        </div>
      </div>
    </body>
    </html>`;
}

function escapeHtml(value: string) {
  return value
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#39;");
}
