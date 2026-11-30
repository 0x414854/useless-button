import sanitizeHtml from "sanitize-html";

export const MAX_SKIN_ASSET_BYTES = 5 * 1024 * 1024;
const MAX_SVG_BYTES = 512 * 1024;

const RASTER_TYPES = {
  png: "image/png",
  webp: "image/webp",
  gif: "image/gif",
};

const SVG_OPTIONS = {
  allowedTags: [
    "svg",
    "g",
    "path",
    "circle",
    "rect",
    "ellipse",
    "line",
    "polyline",
    "polygon",
  ],
  allowedAttributes: {
    svg: ["xmlns", "viewBox", "width", "height", "fill", "stroke", "stroke-width"],
    g: [
      "fill",
      "fill-opacity",
      "fill-rule",
      "stroke",
      "stroke-width",
      "stroke-linecap",
      "stroke-linejoin",
      "stroke-opacity",
      "opacity",
      "transform",
    ],
    path: [
      "d",
      "fill",
      "fill-opacity",
      "fill-rule",
      "stroke",
      "stroke-width",
      "stroke-linecap",
      "stroke-linejoin",
      "stroke-opacity",
      "opacity",
      "transform",
    ],
    circle: [
      "cx",
      "cy",
      "r",
      "fill",
      "fill-opacity",
      "stroke",
      "stroke-width",
      "stroke-opacity",
      "opacity",
      "transform",
    ],
    rect: [
      "x",
      "y",
      "width",
      "height",
      "rx",
      "ry",
      "fill",
      "fill-opacity",
      "stroke",
      "stroke-width",
      "stroke-opacity",
      "opacity",
      "transform",
    ],
    ellipse: [
      "cx",
      "cy",
      "rx",
      "ry",
      "fill",
      "fill-opacity",
      "stroke",
      "stroke-width",
      "stroke-opacity",
      "opacity",
      "transform",
    ],
    line: [
      "x1",
      "y1",
      "x2",
      "y2",
      "stroke",
      "stroke-width",
      "stroke-linecap",
      "stroke-opacity",
      "opacity",
      "transform",
    ],
    polyline: [
      "points",
      "fill",
      "fill-opacity",
      "stroke",
      "stroke-width",
      "stroke-linecap",
      "stroke-linejoin",
      "stroke-opacity",
      "opacity",
      "transform",
    ],
    polygon: [
      "points",
      "fill",
      "fill-opacity",
      "fill-rule",
      "stroke",
      "stroke-width",
      "stroke-linecap",
      "stroke-linejoin",
      "stroke-opacity",
      "opacity",
      "transform",
    ],
  },
  allowedSchemes: [],
  allowProtocolRelative: false,
  parser: { xmlMode: true },
};

function hasPngSignature(bytes) {
  return (
    bytes.length >= 8 &&
    bytes.subarray(0, 8).equals(
      Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    )
  );
}

function hasWebpSignature(bytes) {
  return (
    bytes.length >= 12 &&
    bytes.toString("ascii", 0, 4) === "RIFF" &&
    bytes.toString("ascii", 8, 12) === "WEBP"
  );
}

function hasGifSignature(bytes) {
  const signature = bytes.toString("ascii", 0, 6);
  return signature === "GIF87a" || signature === "GIF89a";
}

function sanitizeSvg(bytes) {
  if (bytes.length > MAX_SVG_BYTES) {
    return { error: "Un fichier SVG ne peut pas dépasser 512 Ko." };
  }

  let source;
  try {
    source = new TextDecoder("utf-8", { fatal: true }).decode(bytes);
  } catch {
    return { error: "Le fichier SVG doit être encodé en UTF-8." };
  }

  const svg = source.replace(/^\s*<\?xml[^?]*\?>/i, "").trim();
  if (
    !/^<svg(?:\s|>)/i.test(svg) ||
    (svg.match(/<svg\b/gi) || []).length !== 1 ||
    /<!doctype|<!entity|javascript:|data:|url\s*\(|\b(?:href|src)\s*=/i.test(
      svg,
    )
  ) {
    return { error: "Le SVG contient une structure ou une référence interdite." };
  }

  const sanitized = sanitizeHtml(svg, SVG_OPTIONS).trim();
  if (
    !/^<svg(?:\s|>)/i.test(sanitized) ||
    !/<\/svg\s*>$/i.test(sanitized) ||
    /javascript:|data:|url\s*\(|\b(?:href|src)\s*=/i.test(sanitized)
  ) {
    return { error: "Le fichier SVG n’a pas pu être assaini." };
  }

  const rootEnd = sanitized.indexOf(">");
  const rootTag = sanitized.slice(0, rootEnd + 1);
  const namespace = rootTag.match(/\bxmlns\s*=\s*(["'])(.*?)\1/i)?.[2];
  if (namespace && namespace !== "http://www.w3.org/2000/svg") {
    return { error: "Le SVG utilise un espace de noms interdit." };
  }
  const normalizedSvg = namespace
    ? sanitized
    : sanitized.replace(
        /^<svg(?=\s|>)/i,
        '<svg xmlns="http://www.w3.org/2000/svg"',
      );

  return {
    bytes: Buffer.from(normalizedSvg, "utf8"),
    extension: "svg",
    mimeType: "image/svg+xml",
  };
}

export function prepareSkinAsset(fileName, declaredType, bytes) {
  if (!Buffer.isBuffer(bytes) || bytes.length === 0) {
    return { error: "Le fichier est vide ou invalide." };
  }
  if (bytes.length > MAX_SKIN_ASSET_BYTES) {
    return { error: "Un fichier ne peut pas dépasser 5 Mo." };
  }

  const extension = String(fileName || "").split(".").at(-1)?.toLowerCase();
  const mimeType = RASTER_TYPES[extension];
  if (extension === "svg") {
    if (declaredType && declaredType !== "image/svg+xml") {
      return { error: "Le type du fichier SVG ne correspond pas à son contenu." };
    }
    return sanitizeSvg(bytes);
  }

  if (!mimeType || (declaredType && declaredType !== mimeType)) {
    return { error: "Formats acceptés : PNG, WebP, GIF et SVG." };
  }

  const signatureMatches =
    (extension === "png" && hasPngSignature(bytes)) ||
    (extension === "webp" && hasWebpSignature(bytes)) ||
    (extension === "gif" && hasGifSignature(bytes));
  if (!signatureMatches) {
    return { error: "Le contenu réel du fichier ne correspond pas à son format." };
  }

  return { bytes, extension, mimeType };
}
