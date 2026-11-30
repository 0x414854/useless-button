import { useTranslations } from "next-intl";
import styles from "../skins.module.css";

const SHAPES = [
  "circle",
  "oval",
  "square",
  "rounded-square",
  "rounded",
  "capsule",
  "geometric",
  "custom",
];

export default function SkinAppearancePanel({ normalized, update }) {
  const t = useTranslations("builder.appearance");
  const { appearance, shape } = normalized;

  return (
    <div className={styles.formStack}>
      <div className={styles.panelTitle}>
        <div>
          <p className={styles.sectionLabel}>{t("section")}</p>
          <h2>{t("title")}</h2>
        </div>
      </div>
      <div className={styles.twoCols}>
        <label>
          {t("shape")}
          <select
            value={shape.type}
            onChange={(event) => update("shape.type", event.target.value)}
          >
            {SHAPES.map((value) => (
              <option value={value} key={value}>
                {t(`shapes.${value}`)}
              </option>
            ))}
          </select>
        </label>
        <label>
          {t("radius")} <b>{shape.borderRadius}</b>
          <input
            type="range"
            min="0"
            max="100"
            value={parseInt(shape.borderRadius, 10) || 0}
            onChange={(event) =>
              update("shape.borderRadius", `${event.target.value}%`)
            }
          />
        </label>
      </div>
      <div className={styles.twoCols}>
        {[
          [t("width"), "width", shape.width],
          [t("height"), "height", shape.height],
        ].map(([label, key, value]) => (
          <label key={key}>
            {label} <b>{value}px</b>
            <input
              type="range"
              min="120"
              max="320"
              value={value}
              onChange={(event) =>
                update(`shape.${key}`, Number(event.target.value))
              }
            />
          </label>
        ))}
      </div>

      <div className={styles.panelDivider}>
        <h3>{t("outline")}</h3>
      </div>
      <label className={styles.check}>
        <input
          type="checkbox"
          checked={appearance.border.enabled}
          onChange={(event) =>
            update("appearance.border.enabled", event.target.checked)
          }
        />{" "}
        {t("enableBorder")}
      </label>
      {appearance.border.enabled && (
        <div className={styles.twoCols}>
          <label>
            {t("thickness")} <b>{appearance.border.width}px</b>
            <input
              type="range"
              min="1"
              max="8"
              value={appearance.border.width}
              onChange={(event) =>
                update("appearance.border.width", Number(event.target.value))
              }
            />
          </label>
          <label>
            {t("style")}
            <select
              value={appearance.border.style}
              onChange={(event) =>
                update("appearance.border.style", event.target.value)
              }
            >
              <option value="solid">{t("solid")}</option>
              <option value="dashed">{t("dashed")}</option>
              <option value="dotted">{t("dotted")}</option>
              <option value="double">{t("double")}</option>
            </select>
          </label>
        </div>
      )}

      <div className={styles.panelDivider}>
        <h3>{t("shadow")}</h3>
      </div>
      <label className={styles.check}>
        <input
          type="checkbox"
          checked={appearance.shadow.enabled}
          onChange={(event) =>
            update("appearance.shadow.enabled", event.target.checked)
          }
        />{" "}
        {t("enableCustomShadow")}
      </label>
      {appearance.shadow.enabled && (
        <div className={styles.twoCols}>
          {[
            [t("offsetX"), "x", -40, 40],
            [t("offsetY"), "y", -40, 60],
            [t("blur"), "blur", 0, 80],
            [t("spread"), "spread", -30, 30],
          ].map(([label, key, min, max]) => (
            <label key={key}>
              {label} <b>{appearance.shadow[key]}px</b>
              <input
                type="range"
                min={min}
                max={max}
                value={appearance.shadow[key]}
                onChange={(event) =>
                  update(
                    `appearance.shadow.${key}`,
                    Number(event.target.value),
                  )
                }
              />
            </label>
          ))}
        </div>
      )}
      <label className={styles.check}>
        <input
          type="checkbox"
          checked={appearance.relief}
          onChange={(event) => update("appearance.relief", event.target.checked)}
        />{" "}
        {t("relief")}
      </label>
    </div>
  );
}
