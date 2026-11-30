"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import styles from "../skins.module.css";

const COLOR_FIELDS = [
  ["primary", "colors.primary"],
  ["secondary", "colors.secondary"],
  ["hover", "colors.hover"],
  ["text", "colors.text"],
  ["shadow", "colors.shadow"],
  ["border", "colors.border"],
];
const HEX_COLOR = /^#[0-9a-f]{6}$/i;

export default function SkinColorsPanel({ normalized, update }) {
  const t = useTranslations("builder.colors");
  const [drafts, setDrafts] = useState({});

  function changeHex(path, value) {
    setDrafts((current) => ({ ...current, [path]: value }));
    if (HEX_COLOR.test(value)) update(path, value);
  }

  function commitHex(path) {
    const value = drafts[path];
    if (value !== undefined && !HEX_COLOR.test(value)) {
      setDrafts((current) => {
        const next = { ...current };
        delete next[path];
        return next;
      });
    }
  }

  return (
    <div className={styles.formStack}>
      <div className={styles.panelTitle}>
        <div>
          <p className={styles.sectionLabel}>{t("section")}</p>
          <h2>{t("title")}</h2>
        </div>
      </div>
      <p className={styles.panelHelp}>
        {t("updatesLive")}
      </p>
      <div className={styles.colorGrid}>
        {COLOR_FIELDS.map(([labelKey, path]) => {
          const value = path
            .split(".")
            .reduce((current, key) => current[key], normalized);
          const label = t(labelKey);
          return (
            <label key={path}>
              <span>{label}</span>
              <div className={styles.colorControl}>
                <input
                  type="color"
                  value={value}
                  aria-label={t("choose", { color: label.toLowerCase() })}
                  onChange={(event) => {
                    setDrafts((current) => {
                      const next = { ...current };
                      delete next[path];
                      return next;
                    });
                    update(path, event.target.value);
                  }}
                />
                <input
                  type="text"
                  value={drafts[path] ?? value}
                  maxLength={7}
                  spellCheck="false"
                  aria-label={t("hex", { color: label.toLowerCase() })}
                  onChange={(event) => changeHex(path, event.target.value)}
                  onBlur={() => commitHex(path)}
                />
              </div>
            </label>
          );
        })}
      </div>
    </div>
  );
}
