import { useTranslations } from "next-intl";
import styles from "../skins.module.css";

function TypographyFields({ label, path, value, update, t }) {
  return (
    <fieldset className={styles.typographyPanel}>
      <legend>{label}</legend>
      <div className={styles.twoCols}>
        <label>
          {t("font")}
          <select
            value={value.fontFamily}
            onChange={(event) =>
              update(`${path}.fontFamily`, event.target.value)
            }
          >
            <option value="system">{t("system")}</option>
            <option value="serif">{t("serif")}</option>
            <option value="mono">{t("mono")}</option>
            <option value="display">{t("display")}</option>
          </select>
        </label>
        <label>
          {t("weight")}
          <select
            value={value.weight}
            onChange={(event) =>
              update(`${path}.weight`, Number(event.target.value))
            }
          >
            {[400, 500, 600, 700, 800, 900].map((weight) => (
              <option value={weight} key={weight}>
                {weight}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className={styles.twoCols}>
        <label>
          {t("size")} <b>{value.size}px</b>
          <input
            type="range"
            min="8"
            max="72"
            value={value.size}
            onChange={(event) =>
              update(`${path}.size`, Number(event.target.value))
            }
          />
        </label>
        <label>
          {t("alignment")}
          <select
            value={value.align}
            onChange={(event) => update(`${path}.align`, event.target.value)}
          >
            <option value="left">{t("left")}</option>
            <option value="center">{t("center")}</option>
            <option value="right">{t("right")}</option>
          </select>
        </label>
      </div>
      <label>
        {t("color")}
        <input
          type="color"
          value={value.color}
          onChange={(event) => update(`${path}.color`, event.target.value)}
        />
      </label>
      <label className={styles.check}>
        <input
          type="checkbox"
          checked={value.shadow}
          onChange={(event) =>
            update(`${path}.shadow`, event.target.checked)
          }
        />{" "}
        {t("addShadow")}
      </label>
      {value.shadow && (
        <label>
          {t("shadowColor")}
          <input
            type="color"
            value={value.shadowColor}
            onChange={(event) =>
              update(`${path}.shadowColor`, event.target.value)
            }
          />
        </label>
      )}
    </fieldset>
  );
}

export default function SkinTextPanel({ normalized, update }) {
  const t = useTranslations("builder.text");
  const baseT = useTranslations();
  return (
    <div className={styles.formStack}>
      <div className={styles.panelTitle}>
        <div>
          <p className={styles.sectionLabel}>{t("section")}</p>
          <h2>{t("title")}</h2>
        </div>
      </div>
      <label>
        {t("main")}
        <input
          maxLength={40}
          value={
            normalized.text.main === "CLIQUE"
              ? baseT("click").toUpperCase()
              : normalized.text.main
          }
          onChange={(event) => update("text.main", event.target.value)}
        />
      </label>
      <label>
        {t("secondary")}
        <input
          maxLength={60}
          value={
            normalized.text.secondary === "POUR RIEN"
              ? baseT("forNothing").toUpperCase()
              : normalized.text.secondary
          }
          onChange={(event) => update("text.secondary", event.target.value)}
        />
      </label>
      <div className={styles.twoCols}>
        <label>
          {t("hover")}
          <input
            maxLength={40}
            value={normalized.text.hover}
            onChange={(event) => update("text.hover", event.target.value)}
          />
        </label>
        <label>
          {t("afterClick")}
          <input
            maxLength={40}
            value={normalized.text.afterClick}
            onChange={(event) => update("text.afterClick", event.target.value)}
          />
        </label>
      </div>
      <TypographyFields
        label={t("mainStyle")}
        path="text.typography"
        value={normalized.text.typography}
        update={update}
        t={t}
      />
      <TypographyFields
        label={t("secondaryStyle")}
        path="text.secondaryTypography"
        value={normalized.text.secondaryTypography}
        update={update}
        t={t}
      />
    </div>
  );
}
