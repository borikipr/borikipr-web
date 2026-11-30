import { readFile } from "node:fs/promises";
import { degrees, PDFDocument, rgb, StandardFonts, type PDFFont, type PDFPage } from "pdf-lib";
import fontkit from "@pdf-lib/fontkit";
import {
  fieldPointToPagePoint,
  normalizedRectToPdfPlacement,
} from "./coordinates";
import {
  validateBoundedText,
  validateDrawnSignature,
  validateInitials,
  validateTypedSignature,
} from "./capture";
import { canonicalJson, hashFieldDefinitions, sha256Hex } from "./hash";
import type {
  PdfPageGeometry,
  PrototypeEvidenceManifest,
  PrototypeField,
  PrototypeParticipant,
} from "./types";
import {
  DEFAULT_SIGNATURE_STYLE_ID,
  normalizeSignatureStyleId,
  type SignatureStyleId,
} from "../signature-styles";
import {
  fitSignatureText,
  signatureTextPadding,
  SIGNATURE_DATE_PREFERRED_FONT_SIZE,
} from "../text-fit";

function displayDimensions(geometry: PdfPageGeometry, bounds: { width: number; height: number }) {
  return geometry.rotation === 90 || geometry.rotation === 270
    ? { width: bounds.height, height: bounds.width }
    : { width: bounds.width, height: bounds.height };
}

function textOrigin(
  geometry: PdfPageGeometry,
  bounds: { x: number; y: number; width: number; height: number },
  inlineInset: number,
  baselineInset: number
) {
  switch (geometry.rotation) {
    case 0:
      return { x: bounds.x + inlineInset, y: bounds.y + baselineInset };
    case 90:
      return { x: bounds.x + bounds.width - baselineInset, y: bounds.y + inlineInset };
    case 180:
      return { x: bounds.x + bounds.width - inlineInset, y: bounds.y + bounds.height - baselineInset };
    case 270:
      return { x: bounds.x + baselineInset, y: bounds.y + bounds.height - inlineInset };
  }
}

function drawTextValue({
  page,
  geometry,
  bounds,
  font,
  value,
  preferredFontSize,
  minimumFontSize,
}: {
  page: PDFPage;
  geometry: PdfPageGeometry;
  bounds: { x: number; y: number; width: number; height: number };
  font: PDFFont;
  value: string;
  preferredFontSize?: number;
  minimumFontSize?: number;
}) {
  const dimensions = displayDimensions(geometry, bounds);
  const padding = signatureTextPadding(dimensions.width, dimensions.height);
  const availableWidth = Math.max(0, dimensions.width - padding * 2);
  const availableHeight = Math.max(0, dimensions.height - padding * 2);
  const fit = fitSignatureText({
    value,
    availableWidth,
    availableHeight,
    preferredFontSize: preferredFontSize ?? Math.min(26, dimensions.height * 0.62),
    minimumFontSize,
    widthAtSize: (text, size) => font.widthOfTextAtSize(text, size),
    heightAtSize: (size) => font.heightAtSize(size, { descender: true }),
  });
  if (!fit.fits) throw new Error("signature_field_text_does_not_fit");
  const heightWithoutDescender = font.heightAtSize(fit.fontSize, { descender: false });
  const descent = Math.max(0, fit.height - heightWithoutDescender);
  const baselineInset = padding + (availableHeight - fit.height) / 2 + descent;
  page.drawText(value, {
    ...textOrigin(geometry, bounds, padding, baselineInset),
    size: fit.fontSize,
    font,
    rotate: degrees(geometry.rotation),
    color: rgb(0.05, 0.12, 0.25),
  });
}

export function fitDrawnMark(
  strokes: Extract<PrototypeField["value"], { method: "drawn" }>["strokes"],
  aspectRatio: number,
  dimensions: { width: number; height: number },
) {
  const points = strokes.flat();
  const left = Math.min(...points.map(({ x }) => x));
  const top = Math.min(...points.map(({ y }) => y));
  const width = (Math.max(...points.map(({ x }) => x)) - left) * aspectRatio;
  const height = Math.max(...points.map(({ y }) => y)) - top;
  const thickness = Math.min(1.4, dimensions.width * 0.08, dimensions.height * 0.08);
  const scale = Math.min(
    (dimensions.width - 4 * thickness) / Math.max(width, 0.001),
    (dimensions.height - 4 * thickness) / Math.max(height, 0.001),
  );
  return {
    thickness,
    point: ({ x, y }: { x: number; y: number }) => ({
      x: 0.5 + ((x - left) * aspectRatio - width / 2) * scale / dimensions.width,
      y: 0.5 + ((y - top) - height / 2) * scale / dimensions.height,
    }),
  };
}

function drawField({
  page,
  geometry,
  field,
  typedFonts,
  bodyFont,
}: {
  page: PDFPage;
  geometry: PdfPageGeometry;
  field: PrototypeField;
  typedFonts: ReadonlyMap<SignatureStyleId, PDFFont>;
  bodyFont: PDFFont;
}) {
  const placement = normalizedRectToPdfPlacement(field.rect, geometry);
  if (field.value.method === "checkbox") {
    const { x, y, width, height } = placement.bounds;
    const inset = Math.min(width, height) * 0.16;
    page.drawLine({ start: { x: x + inset, y: y + inset }, end: { x: x + width - inset, y: y + height - inset }, thickness: Math.min(1.8, inset), color: rgb(0.03, 0.08, 0.18) });
    page.drawLine({ start: { x: x + inset, y: y + height - inset }, end: { x: x + width - inset, y: y + inset }, thickness: Math.min(1.8, inset), color: rgb(0.03, 0.08, 0.18) });
    return;
  }
  if (field.value.method === "drawn") {
    validateDrawnSignature(field.value.strokes);
    const dimensions = displayDimensions(geometry, placement.bounds);
    const { point, thickness } = fitDrawnMark(field.value.strokes, field.value.aspectRatio ?? 3, dimensions);
    for (const stroke of field.value.strokes) {
      for (let index = 1; index < stroke.length; index += 1) {
        page.drawLine({
          start: fieldPointToPagePoint(field.rect, point(stroke[index - 1]), geometry),
          end: fieldPointToPagePoint(field.rect, point(stroke[index]), geometry),
          thickness,
          color: rgb(0.03, 0.08, 0.18),
        });
      }
    }
    return;
  }

  let value: string;
  let font = bodyFont;
  if (field.value.method === "typed") {
    value = field.type === "initials"
      ? validateInitials(field.value.value)
      : validateTypedSignature(field.value.value);
    const style = normalizeSignatureStyleId(field.value.style);
    const selectedFont = typedFonts.get(style);
    if (!selectedFont) throw new Error("Typed signature font is unavailable.");
    font = selectedFont;
  } else if (field.value.method === "date") {
    value = validateBoundedText(field.value.value);
  } else {
    value = validateBoundedText(field.value.value);
  }
  drawTextValue({
    page,
    geometry,
    bounds: placement.bounds,
    font,
    value,
    minimumFontSize: field.value.method === "typed" ? 0.25 : undefined,
    preferredFontSize: field.value.method === "date" ? SIGNATURE_DATE_PREFERRED_FONT_SIZE : undefined,
  });
}

export async function finalizePrototypePdf({
  sourceBytes,
  sourceTitle,
  sourceSha256,
  geometries,
  fields,
  participants,
  requestId,
  verificationId,
  consentVersion,
  completedAt,
  typedSignatureFontPath,
  typedSignatureFontPaths,
}: {
  sourceBytes: Uint8Array;
  sourceTitle: string;
  sourceSha256: string;
  geometries: readonly PdfPageGeometry[];
  fields: readonly PrototypeField[];
  participants: readonly PrototypeParticipant[];
  requestId: string;
  verificationId: string;
  consentVersion: string;
  completedAt: string;
  typedSignatureFontPath?: string;
  typedSignatureFontPaths?: Readonly<Partial<Record<SignatureStyleId, string>>>;
}): Promise<{
  finalBytes: Uint8Array;
  fieldDefinitionSha256: string;
  manifest: PrototypeEvidenceManifest;
}> {
  if (sha256Hex(sourceBytes) !== sourceSha256) {
    throw new Error("Source PDF hash changed before finalization.");
  }
  const document = await PDFDocument.load(new Uint8Array(sourceBytes), {
    ignoreEncryption: false,
    updateMetadata: false,
  });
  document.registerFontkit(fontkit);
  document.setTitle(`${sourceTitle} — completado`);
  document.setAuthor("Borikí Sign");
  document.setCreator("Borikí Sign");
  document.setProducer("pdf-lib 1.17.1");
  const completionDate = new Date(completedAt);
  document.setCreationDate(completionDate);
  document.setModificationDate(completionDate);
  const bodyFont = await document.embedFont(StandardFonts.Helvetica);
  const requiredTypedStyles = new Set<SignatureStyleId>(fields
    .filter((field) => field.value.method === "typed")
    .map((field) => field.value.method === "typed"
      ? normalizeSignatureStyleId(field.value.style)
      : DEFAULT_SIGNATURE_STYLE_ID));
  const typedFonts = new Map<SignatureStyleId, PDFFont>();
  for (const style of requiredTypedStyles) {
    const fontPath = typedSignatureFontPaths?.[style]
      ?? (style === DEFAULT_SIGNATURE_STYLE_ID ? typedSignatureFontPath : undefined);
    if (!fontPath) throw new Error(`Typed signature font is unavailable for style ${style}.`);
    // Some script fonts rely on OpenType tables that fontkit's subsetter can
    // discard, producing a browser/PDF mismatch. Embed the selected font in
    // full so the adopted representation remains deterministic in the final PDF.
    typedFonts.set(style, await document.embedFont(await readFile(fontPath), { subset: false }));
  }
  const pages = document.getPages();

  for (const field of [...fields].sort((left, right) => left.id.localeCompare(right.id))) {
    const geometry = geometries[field.pageIndex];
    const page = pages[field.pageIndex];
    if (!geometry || !page) throw new Error("Field references a page that does not exist.");
    if (!participants.some((participant) => participant.id === field.participantId)) {
      throw new Error("Field references an unknown participant.");
    }
    drawField({ page, geometry, field, typedFonts, bodyFont });
  }

  const finalBytes = await document.save({
    addDefaultPage: false,
    objectsPerTick: 50,
    useObjectStreams: false,
    updateFieldAppearances: false,
  });
  const fieldDefinitionSha256 = hashFieldDefinitions(fields);
  const finalPdfSha256 = sha256Hex(finalBytes);
  const manifest: PrototypeEvidenceManifest = {
    schemaVersion: "boriki-sign-final-v1",
    requestId,
    verificationId,
    sourceSha256,
    finalPdfSha256,
    fieldDefinitionSha256,
    certificate: { appended: false, consentVersion, completedAt },
    participants: participants.map(({ id, role, completedAt: participantCompletedAt }) => ({
      id,
      role,
      completedAt: participantCompletedAt,
    })),
    fieldCaptures: [...fields]
      .sort((left, right) => left.id.localeCompare(right.id))
      .map((field) => ({
        fieldId: field.id,
        participantId: field.participantId,
        fieldType: field.type,
        captureMethod: field.value.method,
        ...(field.value.method === "typed"
          ? {
              adoptedValue: field.value.value,
              adoptedStyle: normalizeSignatureStyleId(field.value.style),
            }
          : {}),
        captureSha256: sha256Hex(canonicalJson(field.value)),
      })),
    eventPlaceholders: [
      "consent_accepted",
      "field_completed",
      "participant_completed",
      "document_completed",
    ],
  };
  return { finalBytes, fieldDefinitionSha256, manifest };
}
