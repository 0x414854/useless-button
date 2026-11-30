import { useTranslations } from "next-intl";
import styles from "../skins.module.css";

export default function SkinEffectsPanel({ normalized, update }) {
  const t = useTranslations("builder.effects");
  const { effects } = normalized;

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
          checked={effects.glow}
          onChange={(event) => update("effects.glow", event.target.checked)}
        />{" "}
        {t("enableGlow")}
      </label>
      {effects.glow && (
        <div className={styles.twoCols}>
          <label>
            {t("glowColor")}
            <input
              type="color"
              value={effects.glowColor}
              onChange={(event) =>
                update("effects.glowColor", event.target.value)
              }
            />
          </label>
          <label>
            {t("intensity")} <b>{effects.glowIntensity}px</b>
            <input
              type="range"
              min="0"
              max="60"
              value={effects.glowIntensity}
              onChange={(event) =>
                update("effects.glowIntensity", Number(event.target.value))
              }
            />
          </label>
        </div>
      )}
      <label className={styles.check}>
        <input
          type="checkbox"
          checked={effects.threeD}
          onChange={(event) => update("effects.threeD", event.target.checked)}
        />{" "}
        {t("threeD")}
      </label>
      <label>
        {t("transparency")} <b>{effects.transparency}%</b>
        <input
          type="range"
          min="0"
          max="90"
          value={effects.transparency}
          onChange={(event) =>
            update("effects.transparency", Number(event.target.value))
          }
        />
      </label>
    </div>
  );
}
