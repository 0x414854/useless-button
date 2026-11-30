import { ALLOWED_ANIMATION_IDS } from "./skinAnimations";
import { ALLOWED_DECORATION_IDS } from "./skinDecorations";

export const SKIN_CONFIG_VERSION = 2;

const HEX_COLOR = /^#[0-9a-f]{6}$/i;
const BORDER_RADIUS = /^([0-9]{1,2}|100)%$/;
const SHAPES = new Set([
  "circle",
  "oval",
  "square",
  "rounded",
  "rounded-square",
  "capsule",
  "geometric",
  "custom",
]);
const ICON_TYPES = new Set(["none", "library", "emoji", "image"]);
export const SKIN_ICON_LIBRARY = [
  { id: "star", name: "Étoile", symbol: "★" },
  { id: "heart", name: "Cœur", symbol: "♥" },
  { id: "bolt", name: "Éclair", symbol: "⚡" },
  { id: "flame", name: "Flamme", symbol: "🔥" },
  { id: "sparkles", name: "Étincelles", symbol: "✦" },
  { id: "snowflake", name: "Flocon", symbol: "❄" },
  { id: "smile", name: "Sourire", symbol: "☺" },
  { id: "crown", name: "Couronne", symbol: "♛" },
  { id: "trophy", name: "Trophée", symbol: "🏆" },
];
const ICON_IDS = new Set(SKIN_ICON_LIBRARY.map(({ id }) => id));
const TEXT_TARGETS = new Set(["main", "secondary", "hover", "afterClick"]);
const ANIMATION_TARGETS = ["button", "icon", "text", "border", "decorations"];
const clamp = (value, min, max, fallback) =>
  Number.isFinite(Number(value))
    ? Math.min(max, Math.max(min, Number(value)))
    : fallback;

export const DEFAULT_SKIN_CONFIG = {
  version: 1,
  schemaVersion: SKIN_CONFIG_VERSION,
  theme: "classic",
  colors: {
    primary: "#f05a3a",
    secondary: "#ffb347",
    hover: "#e94b2c",
    text: "#ffffff",
    shadow: "#b83b25",
    border: "#c63d24",
  },
  shape: { type: "circle", borderRadius: "50%", width: 190, height: 190 },
  appearance: {
    shape: { type: "circle", borderRadius: "50%" },
    dimensions: { width: 190, height: 190 },
    border: { enabled: false, width: 2, style: "solid" },
    shadow: { enabled: false, x: 0, y: 10, blur: 20, spread: 0 },
    relief: true,
  },
  animation: { type: "none", duration: 1, intensity: 0.7 },
  animations: {
    button: { type: "none", duration: 1, intensity: 0.7, enabled: true },
    icon: { type: "none", duration: 1, intensity: 0.7, enabled: true },
    text: { type: "none", duration: 1, intensity: 0.7, enabled: true },
    border: { type: "none", duration: 1, intensity: 0.7, enabled: true },
    decorations: { type: "none", duration: 1, intensity: 0.7, enabled: true },
  },
  gradient: {
    enabled: false,
    type: "linear",
    colors: ["#f05a3a", "#ffb347"],
    angle: 135,
    position: { x: 50, y: 50 },
    animated: false,
    duration: 3,
  },
  hoverGradient: {
    enabled: false,
    colors: ["#e94b2c", "#ff7657"],
    position: { x: 50, y: 50 },
  },
  icon: {
    type: "none",
    libraryId: "star",
    emoji: "",
    storagePath: "",
    size: 32,
    position: { x: 50, y: 50 },
    rotation: 0,
    opacity: 1,
    color: "#ffffff",
  },
  decorations: [],
  interactions: {
    hover: { scale: 1.02, rotation: 0, brightness: 1, glow: false },
    press: { scale: 0.96, rotation: 0, translateY: 6, glow: false },
    afterClick: { scale: 1, rotation: 0, brightness: 1, glow: false },
  },
  effects: {
    glow: false,
    glowColor: "#f05a3a",
    glowIntensity: 20,
    border: false,
    borderWidth: 2,
    borderStyle: "solid",
    transparency: 0,
    relief: true,
    threeD: false,
  },
  text: {
    main: "CLIQUE",
    secondary: "POUR RIEN",
    hover: "",
    afterClick: "",
    typography: {
      fontFamily: "system",
      size: 32,
      color: "#ffffff",
      weight: 900,
      align: "center",
      shadow: false,
      shadowColor: "#000000",
    },
    secondaryTypography: {
      fontFamily: "system",
      size: 11,
      color: "#ffffff",
      weight: 800,
      align: "center",
      shadow: false,
      shadowColor: "#000000",
    },
  },
  customCss: { enabled: false, source: "" },
  description: "",
  category: "Minimaliste",
  rarity: "commun",
  seasonal: false,
};

export function isHexColor(value, fallback = "#000000") {
  return HEX_COLOR.test(String(value || "")) ? String(value) : fallback;
}

function normalizePoint(point, fallback = { x: 50, y: 50 }) {
  return {
    x: Math.round(clamp(point?.x, 0, 100, fallback.x)),
    y: Math.round(clamp(point?.y, 0, 100, fallback.y)),
  };
}

function normalizeAnimation(value, fallback = {}) {
  const type = typeof value === "string" ? value : value?.type;
  return {
    type: ALLOWED_ANIMATION_IDS.has(type) ? type : "none",
    duration: clamp(value?.duration, 0.2, 10, fallback.duration || 1),
    intensity: clamp(value?.intensity, 0.1, 1, fallback.intensity || 0.7),
    enabled: value?.enabled !== false,
  };
}

function normalizeTypography(value, fallback) {
  const fontFamily = ["system", "serif", "mono", "display"].includes(
    value?.fontFamily,
  )
    ? value.fontFamily
    : fallback.fontFamily;
  const align = ["left", "center", "right"].includes(value?.align)
    ? value.align
    : fallback.align;
  const weight = [400, 500, 600, 700, 800, 900].includes(Number(value?.weight))
    ? Number(value.weight)
    : fallback.weight;

  return {
    fontFamily,
    size: Math.round(clamp(value?.size, 8, 72, fallback.size)),
    color: isHexColor(value?.color, fallback.color),
    weight,
    align,
    shadow: Boolean(value?.shadow),
    shadowColor: isHexColor(value?.shadowColor, fallback.shadowColor),
  };
}

function normalizeDecorations(value) {
  if (!Array.isArray(value)) return [];

  return value
    .filter((item) => item && ALLOWED_DECORATION_IDS.has(item.type))
    .slice(0, 12)
    .map((item) => ({
      type: item.type,
      enabled: item.enabled !== false,
      quantity: Math.round(clamp(item.quantity, 1, 24, 8)),
      size: clamp(item.size, 0.5, 2.5, 1),
      speed: clamp(item.speed, 0.5, 5, 1.5),
      intensity: clamp(item.intensity, 0.1, 1, 0.7),
      direction: ["up", "down", "left", "right"].includes(item.direction)
        ? item.direction
        : "down",
      opacity: clamp(item.opacity, 0.1, 1, 0.75),
      color: isHexColor(item.color, "#ffffff"),
      position: {
        mode: item.position?.mode === "fixed" ? "fixed" : "random",
        x: Math.round(clamp(item.position?.x, 0, 100, 50)),
        y: Math.round(clamp(item.position?.y, 0, 100, 50)),
      },
    }));
}

function normalizeLegacyConfig(legacy) {
  const primary = isHexColor(legacy.color, DEFAULT_SKIN_CONFIG.colors.primary);
  const hover = isHexColor(legacy.hoverColor, DEFAULT_SKIN_CONFIG.colors.hover);
  const shadow = isHexColor(
    legacy.shadowColor,
    DEFAULT_SKIN_CONFIG.colors.shadow,
  );
  const text = isHexColor(legacy.textColor, DEFAULT_SKIN_CONFIG.colors.text);
  const legacyAnimation =
    legacy.animation && typeof legacy.animation === "object"
      ? legacy.animation
      : {};
  const animationType =
    typeof legacy.animation === "string"
      ? legacy.animation
      : legacyAnimation.type || "none";
  const legacyEffects =
    legacy.effects && typeof legacy.effects === "object" ? legacy.effects : {};
  const legacyText =
    legacy.text && typeof legacy.text === "object" ? legacy.text : {};
  const legacyShape =
    legacy.shape && typeof legacy.shape === "object" ? legacy.shape : {};
  const borderRadius = legacy.borderRadius || legacyShape.borderRadius || "50%";
  const gradientColors = [
    isHexColor(legacy.gradientColor1, DEFAULT_SKIN_CONFIG.gradient.colors[0]),
    isHexColor(legacy.gradientColor2, DEFAULT_SKIN_CONFIG.gradient.colors[1]),
  ];

  return {
    ...DEFAULT_SKIN_CONFIG,
    colors: {
      ...DEFAULT_SKIN_CONFIG.colors,
      primary,
      secondary: gradientColors[1],
      hover,
      text,
      shadow,
    },
    shape: {
      type: SHAPES.has(legacyShape.type)
        ? legacyShape.type
        : borderRadius === "0%"
          ? "square"
          : borderRadius === "15%"
            ? "rounded-square"
            : borderRadius === "35%"
              ? "rounded"
              : "circle",
      borderRadius,
      width: legacyShape.width ?? legacy.width ?? 190,
      height: legacyShape.height ?? legacy.height ?? 190,
    },
    animation: {
      type: animationType,
      duration: legacyAnimation.duration || legacy.animationDuration || 1,
      intensity: legacyAnimation.intensity || 0.7,
    },
    gradient: {
      enabled: Boolean(legacy.gradientEnabled),
      type: legacy.gradientType || "linear",
      colors: gradientColors,
      angle: legacy.gradientAngle || 135,
      animated: legacy.gradientAnimation === "shift",
      duration: legacy.gradientAnimationDuration || 3,
    },
    hoverGradient: {
      enabled: Boolean(legacy.hoverGradientEnabled),
      colors: [
        isHexColor(legacy.hoverGradientColor1, hover),
        isHexColor(legacy.hoverGradientColor2, "#ff7657"),
      ],
    },
    effects: {
      ...DEFAULT_SKIN_CONFIG.effects,
      ...legacyEffects,
      glowColor: primary,
      relief: legacyEffects.relief ?? true,
    },
    icon: legacy.icon || DEFAULT_SKIN_CONFIG.icon,
    decorations: Array.isArray(legacy.decorations)
      ? legacy.decorations
      : DEFAULT_SKIN_CONFIG.decorations,
    interactions: legacy.interactions || DEFAULT_SKIN_CONFIG.interactions,
    text: {
      ...DEFAULT_SKIN_CONFIG.text,
      ...legacyText,
      main: legacyText.main ?? "CLIQUE",
      secondary: legacyText.secondary ?? "POUR RIEN",
      typography: {
        ...DEFAULT_SKIN_CONFIG.text.typography,
        ...legacyText.typography,
        color: text,
      },
      secondaryTypography: {
        ...DEFAULT_SKIN_CONFIG.text.secondaryTypography,
        ...legacyText.secondaryTypography,
        color: text,
      },
    },
  };
}

export function normalizeSkinConfig(input = {}) {
  const raw =
    input && typeof input === "object" && !Array.isArray(input) ? input : {};
  const isLegacy =
    Boolean(raw.color) ||
    raw.gradientEnabled !== undefined ||
    typeof raw.animation === "string";
  const source = isLegacy ? normalizeLegacyConfig(raw) : raw;
  const colors = source.colors || DEFAULT_SKIN_CONFIG.colors;
  const shape = isLegacy
    ? source.shape || {}
    : source.appearance?.shape || source.shape || {};
  const dimensions =
    (isLegacy ? source.shape : source.appearance?.dimensions) ||
    source.shape ||
    {};
  const animation = normalizeAnimation(
    source.animation || DEFAULT_SKIN_CONFIG.animation,
  );
  const gradient = source.gradient || DEFAULT_SKIN_CONFIG.gradient;
  const hoverGradient =
    source.hoverGradient || DEFAULT_SKIN_CONFIG.hoverGradient;
  const effects = source.effects || DEFAULT_SKIN_CONFIG.effects;
  const appearanceBorder = isLegacy ? {} : source.appearance?.border || {};
  const appearanceShadow = isLegacy ? {} : source.appearance?.shadow || {};
  const text = source.text || DEFAULT_SKIN_CONFIG.text;
  const typography = normalizeTypography(
    text.typography,
    DEFAULT_SKIN_CONFIG.text.typography,
  );
  const secondaryTypography = normalizeTypography(
    text.secondaryTypography,
    DEFAULT_SKIN_CONFIG.text.secondaryTypography,
  );

  const borderRadius = BORDER_RADIUS.test(String(shape.borderRadius || ""))
    ? shape.borderRadius
    : DEFAULT_SKIN_CONFIG.shape.borderRadius;
  const normalizedShape = {
    type: SHAPES.has(shape.type) ? shape.type : "circle",
    borderRadius,
  };
  const normalizedDimensions = {
    width: Math.round(clamp(dimensions.width, 120, 320, 190)),
    height: Math.round(clamp(dimensions.height, 120, 320, 190)),
  };
  const normalizedEffects = {
    glow: Boolean(effects.glow),
    glowColor: isHexColor(effects.glowColor, colors.primary),
    glowIntensity: Math.round(clamp(effects.glowIntensity, 0, 60, 20)),
    border: Boolean(appearanceBorder.enabled ?? effects.border),
    borderWidth: Math.round(
      clamp(appearanceBorder.width ?? effects.borderWidth, 1, 8, 2),
    ),
    borderStyle: ["solid", "dashed", "dotted", "double"].includes(
      appearanceBorder.style || effects.borderStyle,
    )
      ? appearanceBorder.style || effects.borderStyle
      : "solid",
    transparency: Math.round(clamp(effects.transparency, 0, 90, 0)),
    relief: Boolean(
      isLegacy
        ? effects.relief !== false
        : (source.appearance?.relief ?? effects.relief !== false),
    ),
    threeD: Boolean(effects.threeD),
  };
  const normalizedAnimation = {
    ...animation,
    enabled: animation.enabled,
  };
  const animations = Object.fromEntries(
    ANIMATION_TARGETS.map((target) => [
      target,
      normalizeAnimation(
        (!isLegacy && source.animations?.[target]) ||
          (target === "button" ? normalizedAnimation : undefined),
        normalizedAnimation,
      ),
    ]),
  );
  const normalizedGradient = {
    enabled: Boolean(gradient.enabled),
    type: ["linear", "radial", "conic"].includes(gradient.type)
      ? gradient.type
      : "linear",
    colors: (Array.isArray(gradient.colors) ? gradient.colors : [])
      .slice(0, 5)
      .map((color, index) =>
        isHexColor(color, index === 0 ? colors.primary : colors.secondary),
      ),
    angle: Math.round(clamp(gradient.angle, 0, 360, 135)),
    position: normalizePoint(gradient.position),
    animated: Boolean(gradient.animated),
    duration: clamp(gradient.duration, 0.5, 10, 3),
  };
  while (normalizedGradient.colors.length < 2) {
    normalizedGradient.colors.push(
      normalizedGradient.colors.length === 0
        ? colors.primary
        : colors.secondary,
    );
  }
  const normalizedHoverGradient = {
    enabled: Boolean(hoverGradient.enabled),
    colors: (Array.isArray(hoverGradient.colors) ? hoverGradient.colors : [])
      .slice(0, 5)
      .map((color, index) =>
        isHexColor(color, index === 0 ? colors.hover : "#ff7657"),
      ),
    position: normalizePoint(hoverGradient.position),
  };
  while (normalizedHoverGradient.colors.length < 2) {
    normalizedHoverGradient.colors.push(
      normalizedHoverGradient.colors.length === 0 ? colors.hover : "#ff7657",
    );
  }
  const icon = source.icon || DEFAULT_SKIN_CONFIG.icon;
  const iconType = ICON_TYPES.has(icon.type) ? icon.type : "none";
  const storagePath = String(icon.storagePath || "");

  // Limite adaptée à la source
  const maxIconSize = iconType === "image" ? 320 : 160;

  const normalizedIcon = {
    type: iconType,
    libraryId: ICON_IDS.has(icon.libraryId) ? icon.libraryId : "star",
    emoji: Array.from(String(icon.emoji || ""))
      .slice(0, 4)
      .join(""),
    storagePath:
      storagePath.length <= 180 &&
      /^[a-zA-Z0-9._/-]*$/.test(storagePath) &&
      !storagePath.split("/").includes("..")
        ? storagePath
        : "",
    size: Math.round(clamp(icon.size, 8, maxIconSize, 32)),
    position: normalizePoint(icon.position),
    rotation: Math.round(clamp(icon.rotation, -360, 360, 0)),
    opacity: clamp(icon.opacity, 0, 1, 1),
    color: isHexColor(icon.color, colors.text),
  };
  const interactions = source.interactions || {};
  const normalizedInteractions = Object.fromEntries(
    ["hover", "press", "afterClick"].map((state) => {
      const value = interactions[state] || {};
      return [
        state,
        {
          scale: clamp(
            value.scale,
            0.5,
            1.5,
            DEFAULT_SKIN_CONFIG.interactions[state].scale,
          ),
          rotation: Math.round(clamp(value.rotation, -180, 180, 0)),
          translateY: Math.round(clamp(value.translateY, -40, 40, 0)),
          brightness: clamp(value.brightness, 0.5, 1.5, 1),
          glow: Boolean(value.glow),
        },
      ];
    }),
  );
  const rawCustomCss = source.customCss || {};
  const customCss = {
    enabled: Boolean(rawCustomCss.enabled),
    source: "",
  };

  return {
    version: 1,
    schemaVersion: SKIN_CONFIG_VERSION,
    theme:
      typeof source.theme === "string" ? source.theme.slice(0, 30) : "classic",
    colors: {
      primary: isHexColor(colors.primary, DEFAULT_SKIN_CONFIG.colors.primary),
      secondary: isHexColor(
        colors.secondary,
        DEFAULT_SKIN_CONFIG.colors.secondary,
      ),
      hover: isHexColor(colors.hover, DEFAULT_SKIN_CONFIG.colors.hover),
      text: isHexColor(colors.text, DEFAULT_SKIN_CONFIG.colors.text),
      shadow: isHexColor(colors.shadow, DEFAULT_SKIN_CONFIG.colors.shadow),
      border: isHexColor(colors.border, DEFAULT_SKIN_CONFIG.colors.border),
    },
    shape: {
      ...normalizedShape,
      borderRadius,
      ...normalizedDimensions,
    },
    appearance: {
      shape: normalizedShape,
      dimensions: normalizedDimensions,
      border: {
        enabled: normalizedEffects.border,
        width: normalizedEffects.borderWidth,
        style: normalizedEffects.borderStyle,
        color: isHexColor(
          appearanceBorder.color,
          colors.border || DEFAULT_SKIN_CONFIG.colors.border,
        ),
      },
      shadow: {
        enabled: appearanceShadow.enabled === true,
        x: Math.round(clamp(appearanceShadow.x, -40, 40, 0)),
        y: Math.round(clamp(appearanceShadow.y, -40, 60, 10)),
        blur: Math.round(clamp(appearanceShadow.blur, 0, 80, 20)),
        spread: Math.round(clamp(appearanceShadow.spread, -30, 30, 0)),
      },
      relief: normalizedEffects.relief,
    },
    animation: normalizedAnimation,
    animations,
    gradient: normalizedGradient,
    hoverGradient: normalizedHoverGradient,
    icon: normalizedIcon,
    decorations: normalizeDecorations(source.decorations),
    interactions: normalizedInteractions,
    effects: normalizedEffects,
    text: {
      main: String(text.main ?? DEFAULT_SKIN_CONFIG.text.main).slice(0, 40),
      secondary: String(
        text.secondary ?? DEFAULT_SKIN_CONFIG.text.secondary,
      ).slice(0, 60),
      hover: String(text.hover || "").slice(0, 40),
      afterClick: String(text.afterClick || "").slice(0, 40),
      typography,
      secondaryTypography,
    },
    customCss,
    description: String(source.description || "").slice(0, 160),
    category: String(source.category || "Minimaliste").slice(0, 30),
    rarity: ["commun", "rare", "epique", "legendaire"].includes(source.rarity)
      ? source.rarity
      : "commun",
    seasonal: Boolean(source.seasonal),
  };
}

export function skinConfigToCss(config) {
  const normalized = normalizeSkinConfig(config);
  const colors = normalized.gradient.colors;
  const gradient = normalized.gradient.type;
  const background = normalized.gradient.enabled
    ? gradient === "radial"
      ? `radial-gradient(circle at ${normalized.gradient.position.x}% ${normalized.gradient.position.y}%, ${colors.join(", ")})`
      : gradient === "conic"
        ? `conic-gradient(from ${normalized.gradient.angle}deg at ${normalized.gradient.position.x}% ${normalized.gradient.position.y}%, ${colors.join(", ")})`
        : `linear-gradient(${normalized.gradient.angle}deg, ${colors.join(", ")})`
    : normalized.colors.primary;
  const hoverBackground = normalized.hoverGradient.enabled
    ? gradient === "radial"
      ? `radial-gradient(circle at ${normalized.hoverGradient.position.x}% ${normalized.hoverGradient.position.y}%, ${normalized.hoverGradient.colors.join(", ")})`
      : gradient === "conic"
        ? `conic-gradient(from ${normalized.gradient.angle}deg at ${normalized.hoverGradient.position.x}% ${normalized.hoverGradient.position.y}%, ${normalized.hoverGradient.colors.join(", ")})`
        : `linear-gradient(${normalized.gradient.angle}deg, ${normalized.hoverGradient.colors.join(", ")})`
    : normalized.colors.hover;
  const { appearance, effects } = normalized;
  const shadow = appearance.shadow.enabled
    ? `${appearance.shadow.x}px ${appearance.shadow.y}px ${appearance.shadow.blur}px ${appearance.shadow.spread}px ${normalized.colors.shadow}`
    : "none";
  const glow = effects.glow
    ? `0 0 ${effects.glowIntensity}px ${effects.glowColor}`
    : "";
  const boxShadow = [
    effects.relief ? `0 10px 0 ${normalized.colors.shadow}` : "",
    shadow,
    glow,
  ]
    .filter(Boolean)
    .join(", ");
  const shapeDefaults = {
    circle: "50%",
    oval: "50% / 35%",
    square: "0",
    "rounded-square": "15%",
    rounded: "35%",
    capsule: "999px",
  };
  const borderRadius =
    normalized.shape.type !== "custom" &&
    normalized.shape.borderRadius === DEFAULT_SKIN_CONFIG.shape.borderRadius
      ? shapeDefaults[normalized.shape.type]
      : normalized.shape.type === "capsule"
        ? shapeDefaults.capsule
        : normalized.shape.borderRadius;

  return {
    background,
    hoverBackground,
    backgroundColor: normalized.colors.primary,
    color: normalized.colors.text,
    borderColor: normalized.colors.border,
    borderWidth: appearance.border.enabled
      ? `${appearance.border.width}px`
      : "0px",
    borderStyle: appearance.border.style,
    borderRadius,
    boxShadow: boxShadow || "none",
    opacity: 1 - effects.transparency / 100,
    width: normalized.shape.width,
    height: normalized.shape.height,
  };
}
