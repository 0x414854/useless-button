import styles from "./SkinRenderer.module.css";
import { SKIN_DECORATIONS } from "@/app/admin/skins/skinDecorations";
import {
  DEFAULT_SKIN_CONFIG,
  normalizeSkinConfig,
  SKIN_ICON_LIBRARY,
  skinConfigToCss,
} from "@/app/admin/skins/skinConfig";

export const SKIN_CLICK_FEEDBACK_MS = 1200;

const FONT_FAMILIES = {
  system: "system-ui, sans-serif",
  serif: "Georgia, serif",
  mono: "monospace",
  display: "Impact, sans-serif",
};

function getDecorationPosition(decoration, quantity, index, groupIndex) {
  if (decoration.position.mode === "fixed") {
    return {
      left: `${decoration.position.x}%`,
      top: `${decoration.position.y}%`,
    };
  }

  if (quantity === 1) return { left: "50%", top: "50%" };

  const seed = (index * 47 + quantity * 31 + groupIndex * 17) % 101;

  return {
    left: `${12 + ((seed * 13) % 76)}%`,
    top: `${12 + ((seed * 29) % 76)}%`,
  };
}

function getAnimationType(config, target) {
  return config.animations[target]?.enabled
    ? config.animations[target].type
    : "none";
}

function getTypographyStyle(typography, fallbackColor, scale) {
  return {
    color:
      typography.color === DEFAULT_SKIN_CONFIG.text.typography.color
        ? fallbackColor
        : typography.color,
    fontFamily: FONT_FAMILIES[typography.fontFamily],
    fontSize: `${typography.size * scale}px`,
    fontWeight: typography.weight,
    textAlign: typography.align,
    textShadow: typography.shadow
      ? `0 2px 6px ${typography.shadowColor}`
      : undefined,
  };
}

function getSkinAssetUrl(storagePath) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

  if (
    !supabaseUrl ||
    !/^icons\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(?:png|webp|gif|svg)$/i.test(
      storagePath,
    )
  ) {
    return "";
  }

  const path = storagePath
    .split("/")
    .map((segment) => encodeURIComponent(segment))
    .join("/");

  return `${supabaseUrl.replace(/\/+$/, "")}/storage/v1/object/public/skin-assets/${path}`;
}

export default function SkinRenderer({
  as: Element = "span",
  config,
  className = "",
  style,
  scale = 1,
  primaryText,
  secondaryText,
  isClicked = false,
  ...elementProps
}) {
  const normalized = normalizeSkinConfig(config);
  const css = skinConfigToCss(normalized);
  const buttonAnimation = getAnimationType(normalized, "button");
  const isButton = Element === "button";

  const primaryLabel =
    normalized.text.main === DEFAULT_SKIN_CONFIG.text.main &&
    primaryText !== undefined
      ? primaryText
      : normalized.text.main;

  const secondaryLabel =
    normalized.text.secondary === DEFAULT_SKIN_CONFIG.text.secondary &&
    secondaryText !== undefined
      ? secondaryText
      : normalized.text.secondary;

  const showAfterClick = isClicked && Boolean(normalized.text.afterClick);

  const iconContent =
    normalized.icon.type === "emoji"
      ? normalized.icon.emoji
      : normalized.icon.type === "library"
        ? SKIN_ICON_LIBRARY.find(({ id }) => id === normalized.icon.libraryId)
            ?.symbol
        : "";

  const iconImageUrl =
    normalized.icon.type === "image"
      ? getSkinAssetUrl(normalized.icon.storagePath)
      : "";

  const rendererStyle = config
    ? {
        color: css.color,
        border: `${css.borderWidth} ${css.borderStyle} ${css.borderColor}`,
        borderRadius: css.borderRadius,

        "--skin-bg": css.background,
        "--skin-hover-bg": css.hoverBackground,
        "--skin-hover-background": css.hoverBackground,
        "--skin-color": css.color,
        "--skin-shadow": css.boxShadow,
        "--skin-border": css.borderWidth,
        "--skin-border-color": css.borderColor,
        "--skin-radius": css.borderRadius,
        "--skin-opacity": css.opacity,
        "--skin-width": `${css.width}px`,
        "--skin-height": `${css.height}px`,
        "--skin-aspect-ratio": `${css.width} / ${css.height}`,

        "--skin-animation-duration": `${normalized.animations.button.duration}s`,
        "--skin-gradient-duration": `${normalized.gradient.duration}s`,

        "--skin-hover-scale": normalized.interactions.hover.scale,
        "--skin-hover-rotation": `${normalized.interactions.hover.rotation}deg`,
        "--skin-hover-brightness": normalized.interactions.hover.brightness,

        "--skin-hover-shadow": normalized.effects.relief
          ? `0 12px 0 ${normalized.colors.shadow}, 0 22px 40px ${normalized.colors.shadow}22`
          : css.boxShadow,

        "--skin-press-scale": normalized.interactions.press.scale,
        "--skin-press-rotation": `${normalized.interactions.press.rotation}deg`,
        "--skin-press-y": `${normalized.interactions.press.translateY}px`,

        "--skin-press-shadow": normalized.effects.relief
          ? `0 2px 0 ${normalized.colors.shadow}`
          : css.boxShadow,

        ...style,
      }
    : style;

  return (
    <Element
      {...elementProps}
      className={`
        ${styles.root}
        ${isButton ? styles.buttonSurface : ""}
        ${className}
      `.trim()}
      style={rendererStyle}
      data-skin-animation={buttonAnimation}
      data-gradient-animation={
        normalized.gradient.animated || buttonAnimation === "gradient-shift"
          ? "shift"
          : "none"
      }
      data-skin-clicked={showAfterClick ? "true" : "false"}
      data-skin-has-hover-text={Boolean(normalized.text.hover)}
    >
      {isButton && (
        <span className={styles.orbitEffects} aria-hidden="true">
          <span className={styles.orbitRing} />
          <span className={styles.orbitRingSecondary} />
          <span className={styles.orbitParticle} />
          <span className={styles.orbitParticleSecondary} />
          <span className={styles.orbitSpark} />
          <span className={styles.orbitSparkSecondary} />
        </span>
      )}

      {normalized.decorations.length > 0 && (
        <span className={styles.decorations} aria-hidden="true">
          {normalized.decorations.flatMap((decoration, groupIndex) => {
            if (!decoration.enabled) return [];

            const symbol = SKIN_DECORATIONS.find(
              (item) => item.id === decoration.type,
            )?.symbol;

            if (!symbol) return [];

            return Array.from({ length: decoration.quantity }, (_, index) => {
              const position = getDecorationPosition(
                decoration,
                decoration.quantity,
                index,
                groupIndex,
              );

              return (
                <i
                  className={styles.decoration}
                  key={`${decoration.type}-${groupIndex}-${index}`}
                  style={{
                    ...position,
                    color: decoration.color,
                    opacity: decoration.opacity,
                    "--decoration-size": `${decoration.size}em`,
                    "--decoration-speed": `${decoration.speed}s`,
                  }}
                >
                  <span
                    className={styles.animatedTarget}
                    data-skin-animation={getAnimationType(
                      normalized,
                      "decorations",
                    )}
                    style={{
                      "--skin-animation-duration": `${normalized.animations.decorations.duration}s`,
                    }}
                  >
                    {symbol}
                  </span>
                </i>
              );
            });
          })}
        </span>
      )}

      {(iconContent || iconImageUrl) && (
        <span
          className={styles.icon}
          aria-hidden="true"
          style={{
            left: `${normalized.icon.position.x}%`,
            top: `${normalized.icon.position.y}%`,
            color: normalized.icon.color,
            opacity: normalized.icon.opacity,
            fontSize: `${normalized.icon.size * scale}px`,
            transform: `translate(-50%, -50%) rotate(${normalized.icon.rotation}deg)`,
          }}
        >
          <span
            className={styles.iconMotion}
            data-skin-animation={getAnimationType(normalized, "icon")}
            style={{
              fontSize: `${normalized.icon.size * scale}px`,
              "--skin-animation-duration": `${normalized.animations.icon.duration}s`,
            }}
          >
            {iconContent}

            {iconImageUrl && (
              <img
                className={styles.iconImage}
                src={iconImageUrl}
                alt=""
                loading="eager"
                decoding="async"
              />
            )}
          </span>
        </span>
      )}

      <span
        className={`${styles.primaryText} ${styles.animatedTarget}`}
        data-skin-animation={getAnimationType(normalized, "text")}
        style={{
          ...getTypographyStyle(
            normalized.text.typography,
            normalized.colors.text,
            scale,
          ),
          "--skin-animation-duration": `${normalized.animations.text.duration}s`,
        }}
      >
        {primaryLabel}
      </span>

      {secondaryLabel && (
        <small
          className={`${styles.secondaryText} ${styles.animatedTarget}`}
          data-skin-animation={getAnimationType(normalized, "text")}
          style={{
            ...getTypographyStyle(
              normalized.text.secondaryTypography,
              normalized.colors.text,
              scale,
            ),
            "--skin-animation-duration": `${normalized.animations.text.duration}s`,
          }}
        >
          {secondaryLabel}
        </small>
      )}

      {normalized.text.hover && (
        <span
          className={`${styles.hoverText} ${styles.animatedTarget}`}
          data-skin-animation={getAnimationType(normalized, "text")}
          style={{
            ...getTypographyStyle(
              normalized.text.typography,
              normalized.colors.text,
              scale,
            ),
            "--skin-animation-duration": `${normalized.animations.text.duration}s`,
          }}
        >
          {normalized.text.hover}
        </span>
      )}

      {showAfterClick && (
        <span
          className={`${styles.afterClickText} ${styles.animatedTarget}`}
          data-skin-animation={getAnimationType(normalized, "text")}
          style={{
            ...getTypographyStyle(
              normalized.text.typography,
              normalized.colors.text,
              scale,
            ),
            "--skin-animation-duration": `${normalized.animations.text.duration}s`,
          }}
        >
          {normalized.text.afterClick}
        </span>
      )}
    </Element>
  );
}

// import styles from "./SkinRenderer.module.css";
// import { SKIN_DECORATIONS } from "@/app/admin/skins/skinDecorations";
// import {
//   DEFAULT_SKIN_CONFIG,
//   normalizeSkinConfig,
//   SKIN_ICON_LIBRARY,
//   skinConfigToCss,
// } from "@/app/admin/skins/skinConfig";

// export const SKIN_CLICK_FEEDBACK_MS = 1200;

// const FONT_FAMILIES = {
//   system: "system-ui, sans-serif",
//   serif: "Georgia, serif",
//   mono: "monospace",
//   display: "Impact, sans-serif",
// };

// function getDecorationPosition(decoration, quantity, index, groupIndex) {
//   if (decoration.position.mode === "fixed") {
//     return {
//       left: `${decoration.position.x}%`,
//       top: `${decoration.position.y}%`,
//     };
//   }

//   if (quantity === 1) return { left: "50%", top: "50%" };

//   const seed = (index * 47 + quantity * 31 + groupIndex * 17) % 101;

//   return {
//     left: `${12 + ((seed * 13) % 76)}%`,
//     top: `${12 + ((seed * 29) % 76)}%`,
//   };
// }

// function getAnimationType(config, target) {
//   return config.animations[target]?.enabled
//     ? config.animations[target].type
//     : "none";
// }

// function getTypographyStyle(typography, fallbackColor, scale) {
//   return {
//     color:
//       typography.color === DEFAULT_SKIN_CONFIG.text.typography.color
//         ? fallbackColor
//         : typography.color,
//     fontFamily: FONT_FAMILIES[typography.fontFamily],
//     fontSize: `${typography.size * scale}px`,
//     fontWeight: typography.weight,
//     textAlign: typography.align,
//     textShadow: typography.shadow
//       ? `0 2px 6px ${typography.shadowColor}`
//       : undefined,
//   };
// }

// function getSkinAssetUrl(storagePath) {
//   const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;

//   if (
//     !supabaseUrl ||
//     !/^icons\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(?:png|webp|gif|svg)$/i.test(
//       storagePath,
//     )
//   ) {
//     return "";
//   }

//   const path = storagePath
//     .split("/")
//     .map((segment) => encodeURIComponent(segment))
//     .join("/");

//   return `${supabaseUrl.replace(/\/+$/, "")}/storage/v1/object/public/skin-assets/${path}`;
// }

// export default function SkinRenderer({
//   as: Element = "span",
//   config,
//   className = "",
//   style,
//   scale = 1,
//   primaryText,
//   secondaryText,
//   isClicked = false,
//   ...elementProps
// }) {
//   const normalized = normalizeSkinConfig(config);
//   const css = skinConfigToCss(normalized);
//   const buttonAnimation = getAnimationType(normalized, "button");

//   const primaryLabel =
//     normalized.text.main === DEFAULT_SKIN_CONFIG.text.main &&
//     primaryText !== undefined
//       ? primaryText
//       : normalized.text.main;

//   const secondaryLabel =
//     normalized.text.secondary === DEFAULT_SKIN_CONFIG.text.secondary &&
//     secondaryText !== undefined
//       ? secondaryText
//       : normalized.text.secondary;

//   const showAfterClick = isClicked && Boolean(normalized.text.afterClick);

//   const iconContent =
//     normalized.icon.type === "emoji"
//       ? normalized.icon.emoji
//       : normalized.icon.type === "library"
//         ? SKIN_ICON_LIBRARY.find(({ id }) => id === normalized.icon.libraryId)
//             ?.symbol
//         : "";

//   const iconImageUrl =
//     normalized.icon.type === "image"
//       ? getSkinAssetUrl(normalized.icon.storagePath)
//       : "";

//   const rendererStyle = config
//     ? {
//         color: css.color,
//         border: `${css.borderWidth} ${css.borderStyle} ${css.borderColor}`,
//         borderRadius: css.borderRadius,

//         "--skin-bg": css.background,
//         "--skin-hover-bg": css.hoverBackground,
//         "--skin-hover-background": css.hoverBackground,
//         "--skin-color": css.color,
//         "--skin-shadow": css.boxShadow,
//         "--skin-border": css.borderWidth,
//         "--skin-border-color": css.borderColor,
//         "--skin-radius": css.borderRadius,
//         "--skin-opacity": css.opacity,
//         "--skin-width": `${css.width}px`,
//         "--skin-height": `${css.height}px`,
//         "--skin-aspect-ratio": `${css.width} / ${css.height}`,

//         "--skin-animation-duration": `${normalized.animations.button.duration}s`,
//         "--skin-gradient-duration": `${normalized.gradient.duration}s`,

//         "--skin-hover-scale": normalized.interactions.hover.scale,
//         "--skin-hover-rotation": `${normalized.interactions.hover.rotation}deg`,
//         "--skin-hover-brightness": normalized.interactions.hover.brightness,

//         "--skin-hover-shadow": normalized.effects.relief
//           ? `0 12px 0 ${normalized.colors.shadow}, 0 22px 40px ${normalized.colors.shadow}22`
//           : css.boxShadow,

//         "--skin-press-scale": normalized.interactions.press.scale,
//         "--skin-press-rotation": `${normalized.interactions.press.rotation}deg`,
//         "--skin-press-y": `${normalized.interactions.press.translateY}px`,

//         "--skin-press-shadow": normalized.effects.relief
//           ? `0 2px 0 ${normalized.colors.shadow}`
//           : css.boxShadow,

//         ...style,
//       }
//     : style;

//   return (
//     <Element
//       {...elementProps}
//       className={`
//         ${styles.root}
//         ${Element === "button" ? styles.buttonSurface : ""}
//         ${className}
//       `.trim()}
//       style={rendererStyle}
//       data-skin-animation={buttonAnimation}
//       data-gradient-animation={
//         normalized.gradient.animated || buttonAnimation === "gradient-shift"
//           ? "shift"
//           : "none"
//       }
//       data-skin-clicked={showAfterClick ? "true" : "false"}
//       data-skin-has-hover-text={Boolean(normalized.text.hover)}
//     >
//       {normalized.decorations.length > 0 && (
//         <span className={styles.decorations} aria-hidden="true">
//           {normalized.decorations.flatMap((decoration, groupIndex) => {
//             if (!decoration.enabled) return [];

//             const symbol = SKIN_DECORATIONS.find(
//               (item) => item.id === decoration.type,
//             )?.symbol;

//             if (!symbol) return [];

//             return Array.from({ length: decoration.quantity }, (_, index) => {
//               const position = getDecorationPosition(
//                 decoration,
//                 decoration.quantity,
//                 index,
//                 groupIndex,
//               );

//               return (
//                 <i
//                   className={styles.decoration}
//                   key={`${decoration.type}-${groupIndex}-${index}`}
//                   style={{
//                     ...position,
//                     color: decoration.color,
//                     opacity: decoration.opacity,
//                     "--decoration-size": `${decoration.size}em`,
//                     "--decoration-speed": `${decoration.speed}s`,
//                   }}
//                 >
//                   <span
//                     className={styles.animatedTarget}
//                     data-skin-animation={getAnimationType(
//                       normalized,
//                       "decorations",
//                     )}
//                     style={{
//                       "--skin-animation-duration": `${normalized.animations.decorations.duration}s`,
//                     }}
//                   >
//                     {symbol}
//                   </span>
//                 </i>
//               );
//             });
//           })}
//         </span>
//       )}

//       {(iconContent || iconImageUrl) && (
//         <span
//           className={styles.icon}
//           aria-hidden="true"
//           style={{
//             left: `${normalized.icon.position.x}%`,
//             top: `${normalized.icon.position.y}%`,
//             color: normalized.icon.color,
//             opacity: normalized.icon.opacity,
//             fontSize: `${normalized.icon.size * scale}px`,
//             transform: `translate(-50%, -50%) rotate(${normalized.icon.rotation}deg)`,
//           }}
//         >
//           <span
//             className={styles.iconMotion}
//             data-skin-animation={getAnimationType(normalized, "icon")}
//             style={{
//               fontSize: `${normalized.icon.size * scale}px`,
//               "--skin-animation-duration": `${normalized.animations.icon.duration}s`,
//             }}
//           >
//             {iconContent}

//             {iconImageUrl && (
//               <img
//                 className={styles.iconImage}
//                 src={iconImageUrl}
//                 alt=""
//                 loading="eager"
//                 decoding="async"
//               />
//             )}
//           </span>
//         </span>
//       )}

//       <span
//         className={`${styles.primaryText} ${styles.animatedTarget}`}
//         data-skin-animation={getAnimationType(normalized, "text")}
//         style={{
//           ...getTypographyStyle(
//             normalized.text.typography,
//             normalized.colors.text,
//             scale,
//           ),
//           "--skin-animation-duration": `${normalized.animations.text.duration}s`,
//         }}
//       >
//         {primaryLabel}
//       </span>

//       {secondaryLabel && (
//         <small
//           className={`${styles.secondaryText} ${styles.animatedTarget}`}
//           data-skin-animation={getAnimationType(normalized, "text")}
//           style={{
//             ...getTypographyStyle(
//               normalized.text.secondaryTypography,
//               normalized.colors.text,
//               scale,
//             ),
//             "--skin-animation-duration": `${normalized.animations.text.duration}s`,
//           }}
//         >
//           {secondaryLabel}
//         </small>
//       )}

//       {normalized.text.hover && (
//         <span
//           className={`${styles.hoverText} ${styles.animatedTarget}`}
//           data-skin-animation={getAnimationType(normalized, "text")}
//           style={{
//             ...getTypographyStyle(
//               normalized.text.typography,
//               normalized.colors.text,
//               scale,
//             ),
//             "--skin-animation-duration": `${normalized.animations.text.duration}s`,
//           }}
//         >
//           {normalized.text.hover}
//         </span>
//       )}

//       {showAfterClick && (
//         <span
//           className={`${styles.afterClickText} ${styles.animatedTarget}`}
//           data-skin-animation={getAnimationType(normalized, "text")}
//           style={{
//             ...getTypographyStyle(
//               normalized.text.typography,
//               normalized.colors.text,
//               scale,
//             ),
//             "--skin-animation-duration": `${normalized.animations.text.duration}s`,
//           }}
//         >
//           {normalized.text.afterClick}
//         </span>
//       )}
//     </Element>
//   );
// }

// import styles from "./SkinRenderer.module.css";
// import { SKIN_DECORATIONS } from "@/app/admin/skins/skinDecorations";
// import {
//   DEFAULT_SKIN_CONFIG,
//   normalizeSkinConfig,
//   SKIN_ICON_LIBRARY,
//   skinConfigToCss,
// } from "@/app/admin/skins/skinConfig";

// export const SKIN_CLICK_FEEDBACK_MS = 1200;

// const FONT_FAMILIES = {
//   system: "system-ui, sans-serif",
//   serif: "Georgia, serif",
//   mono: "monospace",
//   display: "Impact, sans-serif",
// };

// function getDecorationPosition(decoration, quantity, index, groupIndex) {
//   if (decoration.position.mode === "fixed") {
//     return {
//       left: `${decoration.position.x}%`,
//       top: `${decoration.position.y}%`,
//     };
//   }
//   if (quantity === 1) return { left: "50%", top: "50%" };

//   const seed = (index * 47 + quantity * 31 + groupIndex * 17) % 101;
//   return {
//     left: `${12 + ((seed * 13) % 76)}%`,
//     top: `${12 + ((seed * 29) % 76)}%`,
//   };
// }

// function getAnimationType(config, target) {
//   return config.animations[target]?.enabled
//     ? config.animations[target].type
//     : "none";
// }

// function getTypographyStyle(typography, fallbackColor, scale) {
//   return {
//     color:
//       typography.color === DEFAULT_SKIN_CONFIG.text.typography.color
//         ? fallbackColor
//         : typography.color,
//     fontFamily: FONT_FAMILIES[typography.fontFamily],
//     fontSize: `${typography.size * scale}px`,
//     fontWeight: typography.weight,
//     textAlign: typography.align,
//     textShadow: typography.shadow
//       ? `0 2px 6px ${typography.shadowColor}`
//       : undefined,
//   };
// }

// function getSkinAssetUrl(storagePath) {
//   const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
//   if (
//     !supabaseUrl ||
//     !/^icons\/[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}\.(?:png|webp|gif|svg)$/i.test(
//       storagePath,
//     )
//   ) {
//     return "";
//   }
//   const path = storagePath
//     .split("/")
//     .map((segment) => encodeURIComponent(segment))
//     .join("/");
//   return `${supabaseUrl.replace(/\/+$/, "")}/storage/v1/object/public/skin-assets/${path}`;
// }

// export default function SkinRenderer({
//   as: Element = "span",
//   config,
//   className = "",
//   style,
//   scale = 1,
//   primaryText,
//   secondaryText,
//   isClicked = false,
//   ...elementProps
// }) {
//   const normalized = normalizeSkinConfig(config);
//   const css = skinConfigToCss(normalized);
//   const buttonAnimation = getAnimationType(normalized, "button");
//   const primaryLabel =
//     normalized.text.main === DEFAULT_SKIN_CONFIG.text.main &&
//     primaryText !== undefined
//       ? primaryText
//       : normalized.text.main;
//   const secondaryLabel =
//     normalized.text.secondary === DEFAULT_SKIN_CONFIG.text.secondary &&
//     secondaryText !== undefined
//       ? secondaryText
//       : normalized.text.secondary;
//   const showAfterClick = isClicked && Boolean(normalized.text.afterClick);
//   const iconContent =
//     normalized.icon.type === "emoji"
//       ? normalized.icon.emoji
//       : normalized.icon.type === "library"
//         ? SKIN_ICON_LIBRARY.find(
//             ({ id }) => id === normalized.icon.libraryId,
//           )?.symbol
//         : "";
//   const iconImageUrl =
//     normalized.icon.type === "image"
//       ? getSkinAssetUrl(normalized.icon.storagePath)
//       : "";
//   const rendererStyle = config
//     ? {
//         color: css.color,
//         border: `${css.borderWidth} ${css.borderStyle} ${css.borderColor}`,
//         borderRadius: css.borderRadius,
//         "--skin-bg": css.background,
//         "--skin-hover-bg": css.hoverBackground,
//         "--skin-hover-background": css.hoverBackground,
//         "--skin-color": css.color,
//         "--skin-shadow": css.boxShadow,
//         "--skin-border": css.borderWidth,
//         "--skin-border-color": css.borderColor,
//         "--skin-radius": css.borderRadius,
//         "--skin-opacity": css.opacity,
//         "--skin-width": `${css.width}px`,
//         "--skin-height": `${css.height}px`,
//         "--skin-aspect-ratio": `${css.width} / ${css.height}`,
//         "--skin-animation-duration": `${normalized.animations.button.duration}s`,
//         "--skin-gradient-duration": `${normalized.gradient.duration}s`,
//         "--skin-hover-scale": normalized.interactions.hover.scale,
//         "--skin-hover-rotation": `${normalized.interactions.hover.rotation}deg`,
//         "--skin-hover-brightness": normalized.interactions.hover.brightness,
//         "--skin-hover-shadow": normalized.effects.relief
//           ? `0 12px 0 ${normalized.colors.shadow}, 0 22px 40px ${normalized.colors.shadow}22`
//           : css.boxShadow,
//         "--skin-press-scale": normalized.interactions.press.scale,
//         "--skin-press-rotation": `${normalized.interactions.press.rotation}deg`,
//         "--skin-press-y": `${normalized.interactions.press.translateY}px`,
//         "--skin-press-shadow": normalized.effects.relief
//           ? `0 2px 0 ${normalized.colors.shadow}`
//           : css.boxShadow,
//         ...style,
//       }
//     : style;

//   return (
//     <Element
//       {...elementProps}
//       className={`${styles.root} ${className}`.trim()}
//       style={rendererStyle}
//       data-skin-animation={buttonAnimation}
//       data-gradient-animation={
//         normalized.gradient.animated || buttonAnimation === "gradient-shift"
//           ? "shift"
//           : "none"
//       }
//       data-skin-clicked={showAfterClick ? "true" : "false"}
//       data-skin-has-hover-text={Boolean(normalized.text.hover)}
//     >
//       {normalized.decorations.length > 0 && (
//         <span className={styles.decorations} aria-hidden="true">
//           {normalized.decorations.flatMap((decoration, groupIndex) => {
//             if (!decoration.enabled) return [];
//             const symbol = SKIN_DECORATIONS.find(
//               (item) => item.id === decoration.type,
//             )?.symbol;
//             if (!symbol) return [];

//             return Array.from(
//               { length: decoration.quantity },
//               (_, index) => {
//                 const position = getDecorationPosition(
//                   decoration,
//                   decoration.quantity,
//                   index,
//                   groupIndex,
//                 );
//                 return (
//                   <i
//                     className={styles.decoration}
//                     key={`${decoration.type}-${groupIndex}-${index}`}
//                     style={{
//                       ...position,
//                       color: decoration.color,
//                       opacity: decoration.opacity,
//                       "--decoration-size": `${decoration.size}em`,
//                       "--decoration-speed": `${decoration.speed}s`,
//                     }}
//                   >
//                     <span
//                       className={styles.animatedTarget}
//                       data-skin-animation={getAnimationType(
//                         normalized,
//                         "decorations",
//                       )}
//                       style={{
//                         "--skin-animation-duration": `${normalized.animations.decorations.duration}s`,
//                       }}
//                     >
//                       {symbol}
//                     </span>
//                   </i>
//                 );
//               },
//             );
//           })}
//         </span>
//       )}
//       {(iconContent || iconImageUrl) && (
//         <span
//           className={styles.icon}
//           aria-hidden="true"
//           style={{
//             left: `${normalized.icon.position.x}%`,
//             top: `${normalized.icon.position.y}%`,
//             color: normalized.icon.color,
//             opacity: normalized.icon.opacity,
//             fontSize: `${normalized.icon.size * scale}px`,
//             transform: `translate(-50%, -50%) rotate(${normalized.icon.rotation}deg)`,
//           }}
//         >
//           <span
//             className={styles.iconMotion}
//             data-skin-animation={getAnimationType(normalized, "icon")}
//             style={{
//               fontSize: `${normalized.icon.size * scale}px`,
//               "--skin-animation-duration": `${normalized.animations.icon.duration}s`,
//             }}
//           >
//             {iconContent}
//             {iconImageUrl && (
//               <img
//                 className={styles.iconImage}
//                 src={iconImageUrl}
//                 alt=""
//                 loading="eager"
//                 decoding="async"
//               />
//             )}
//           </span>
//         </span>
//       )}
//       <span
//         className={`${styles.primaryText} ${styles.animatedTarget}`}
//         data-skin-animation={getAnimationType(normalized, "text")}
//         style={{
//           ...getTypographyStyle(
//             normalized.text.typography,
//             normalized.colors.text,
//             scale,
//           ),
//           "--skin-animation-duration": `${normalized.animations.text.duration}s`,
//         }}
//       >
//         {primaryLabel}
//       </span>
//       {secondaryLabel && (
//         <small
//           className={`${styles.secondaryText} ${styles.animatedTarget}`}
//           data-skin-animation={getAnimationType(normalized, "text")}
//           style={{
//             ...getTypographyStyle(
//               normalized.text.secondaryTypography,
//               normalized.colors.text,
//               scale,
//             ),
//             "--skin-animation-duration": `${normalized.animations.text.duration}s`,
//           }}
//         >
//           {secondaryLabel}
//         </small>
//       )}
//       {normalized.text.hover && (
//         <span
//           className={`${styles.hoverText} ${styles.animatedTarget}`}
//           data-skin-animation={getAnimationType(normalized, "text")}
//           style={{
//             ...getTypographyStyle(
//               normalized.text.typography,
//               normalized.colors.text,
//               scale,
//             ),
//             "--skin-animation-duration": `${normalized.animations.text.duration}s`,
//           }}
//         >
//           {normalized.text.hover}
//         </span>
//       )}
//       {showAfterClick && (
//         <span
//           className={`${styles.afterClickText} ${styles.animatedTarget}`}
//           data-skin-animation={getAnimationType(normalized, "text")}
//           style={{
//             ...getTypographyStyle(
//               normalized.text.typography,
//               normalized.colors.text,
//               scale,
//             ),
//             "--skin-animation-duration": `${normalized.animations.text.duration}s`,
//           }}
//         >
//           {normalized.text.afterClick}
//         </span>
//       )}
//     </Element>
//   );
// }
