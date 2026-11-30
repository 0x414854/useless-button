import { normalizeSkinConfig } from "./skinConfig";

const MAX_CONFIG_BYTES = 32_000;
const MAX_CONFIG_DEPTH = 10;
const SAFE_SKIN_ASSET_PATH =
  /^icons\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(?:png|webp|gif|svg)$/i;
const DANGEROUS_KEYS = new Set([
  "__proto__",
  "prototype",
  "constructor",
]);
function findUnsafeStructure(value, depth = 0) {
  if (depth > MAX_CONFIG_DEPTH) return "Configuration trop profonde.";
  if (typeof value === "string" && value.length > 4_096) {
    return "Une valeur de la configuration est trop longue.";
  }
  if (!value || typeof value !== "object") return null;
  if (Array.isArray(value) && value.length > 100) {
    return "La configuration contient trop d’éléments.";
  }

  const entries = Array.isArray(value)
    ? value.entries()
    : Object.entries(value);
  for (const [key, nestedValue] of entries) {
    if (typeof key === "string" && DANGEROUS_KEYS.has(key)) {
      return "La configuration contient une propriété interdite.";
    }
    const error = findUnsafeStructure(nestedValue, depth + 1);
    if (error) return error;
  }
  return null;
}

export function validateSkinConfig(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) {
    return { error: "Configuration de skin invalide." };
  }

  const structureError = findUnsafeStructure(input);
  if (structureError) return { error: structureError };

  let serialized;
  try {
    serialized = JSON.stringify(input);
  } catch {
    return { error: "Configuration de skin invalide." };
  }

  if (Buffer.byteLength(serialized, "utf8") > MAX_CONFIG_BYTES) {
    return { error: "Configuration trop volumineuse." };
  }

  const customCss = input.customCss;
  if (
    customCss !== undefined &&
    customCss !== null &&
    (typeof customCss !== "object" || Array.isArray(customCss))
  ) {
    return { error: "La configuration du CSS personnalisé est invalide." };
  }
  if (
    customCss &&
    (customCss.enabled === true ||
      (typeof customCss.source === "string" &&
        customCss.source.trim().length > 0))
  ) {
    return {
      error:
        "Le CSS personnalisé n’est pas encore disponible. Utilise les options visuelles intégrées.",
    };
  }

  const icon = input.icon;
  if (
    icon !== undefined &&
    icon !== null &&
    (typeof icon !== "object" || Array.isArray(icon))
  ) {
    return { error: "La configuration de l’icône est invalide." };
  }
  if (icon?.type === "image") {
    if (
      typeof icon.storagePath !== "string" ||
      !SAFE_SKIN_ASSET_PATH.test(icon.storagePath)
    ) {
      return { error: "Le chemin de l’image du skin est invalide." };
    }
  }

  if (icon?.type === "svg" || icon?.svg !== undefined) {
    return {
      error:
        "Les SVG bruts ne sont pas acceptés. Utilise une icône intégrée ou une image validée.",
    };
  }

  return { config: normalizeSkinConfig(input) };
}
