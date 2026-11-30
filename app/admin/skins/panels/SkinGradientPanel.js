import { useTranslations } from "next-intl";
import styles from "../skins.module.css";

function GradientStops({ colors, path, update, t }) {
  return (
    <div className={styles.gradientStops}>
      {colors.map((color, index) => (
        <div className={styles.gradientStop} key={`${path}-${index}`}>
          <label>
            <span>{t("color", { number: index + 1 })}</span>
            <input
              type="color"
              value={color}
              onChange={(event) =>
                update(`${path}.${index}`, event.target.value)
              }
            />
          </label>
          {colors.length > 2 && (
            <button
              type="button"
              className={styles.removeStop}
              onClick={() =>
                update(
                  path,
                  colors.filter((_, colorIndex) => colorIndex !== index),
                )
              }
              aria-label={t("removeColor", { number: index + 1 })}
            >
              ×
            </button>
          )}
        </div>
      ))}
      {colors.length < 5 && (
        <button
          type="button"
          className={styles.addStop}
          onClick={() => update(path, [...colors, colors.at(-1)])}
        >
          {t("addColor")}
        </button>
      )}
    </div>
  );
}

function PositionFields({ position, path, update, t }) {
  return (
    <div className={styles.twoCols}>
      {[
        [t("horizontal"), "x"],
        [t("vertical"), "y"],
      ].map(([label, axis]) => (
        <label key={axis}>
          {label} <b>{position[axis]}%</b>
          <input
            type="range"
            min="0"
            max="100"
            value={position[axis]}
            onChange={(event) =>
              update(`${path}.${axis}`, Number(event.target.value))
            }
          />
        </label>
      ))}
    </div>
  );
}

export default function SkinGradientPanel({ normalized, update }) {
  const t = useTranslations("builder.gradient");
  const { gradient, hoverGradient } = normalized;

  return (
    <div className={styles.formStack}>
      <div className={styles.panelTitle}>
        <div>
          <p className={styles.sectionLabel}>{t("section")}</p>
          <h2>{t("title")}</h2>
        </div>
      </div>
      <label className={styles.check}>
        <input
          type="checkbox"
          checked={gradient.enabled}
          onChange={(event) => update("gradient.enabled", event.target.checked)}
        />{" "}
        {t("enablePrimary")}
      </label>
      {gradient.enabled && (
        <>
          <div className={styles.twoCols}>
            <label>
              {t("type")}
              <select
                value={gradient.type}
                onChange={(event) => update("gradient.type", event.target.value)}
              >
                <option value="linear">{t("linear")}</option>
                <option value="radial">{t("radial")}</option>
                <option value="conic">{t("conic")}</option>
              </select>
            </label>
            {gradient.type !== "radial" && (
              <label>
                {t("angle")} <b>{gradient.angle}°</b>
                <input
                  type="range"
                  min="0"
                  max="360"
                  value={gradient.angle}
                  onChange={(event) =>
                    update("gradient.angle", Number(event.target.value))
                  }
                />
              </label>
            )}
          </div>
          <GradientStops
            colors={gradient.colors}
            path="gradient.colors"
            update={update}
            t={t}
          />
          <PositionFields
            position={gradient.position}
            path="gradient.position"
            update={update}
            t={t}
          />
          <label className={styles.check}>
            <input
              type="checkbox"
              checked={gradient.animated}
              onChange={(event) =>
                update("gradient.animated", event.target.checked)
              }
            />{" "}
            {t("animate")}
          </label>
          {gradient.animated && (
            <label>
              {t("duration")} <b>{gradient.duration}s</b>
              <input
                type="range"
                min="0.5"
                max="10"
                step="0.1"
                value={gradient.duration}
                onChange={(event) =>
                  update("gradient.duration", Number(event.target.value))
                }
              />
            </label>
          )}
        </>
      )}

      <div className={styles.panelDivider}>
        <h3>{t("hover")}</h3>
      </div>
      <label className={styles.check}>
        <input
          type="checkbox"
          checked={hoverGradient.enabled}
          onChange={(event) =>
            update("hoverGradient.enabled", event.target.checked)
          }
        />{" "}
        {t("useDifferent")}
      </label>
      {hoverGradient.enabled && (
        <>
          <GradientStops
            colors={hoverGradient.colors}
            path="hoverGradient.colors"
            update={update}
            t={t}
          />
          <PositionFields
            position={hoverGradient.position}
            path="hoverGradient.position"
            update={update}
            t={t}
          />
        </>
      )}
    </div>
  );
}
