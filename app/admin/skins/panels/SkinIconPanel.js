"use client";
import { useState } from "react";
import { useTranslations } from "next-intl";
import styles from "../skins.module.css";
import { SKIN_ICON_LIBRARY } from "../skinConfig";

const ICON_TYPES = ["none", "library", "emoji", "image"];

export default function SkinIconPanel({ normalized, update }) {
  const t = useTranslations("builder.icon");
  const translateIcon = useTranslations("builder.catalog.iconLibrary");
  const [uploading, setUploading] = useState(false);
  const [uploadError, setUploadError] = useState("");

  async function uploadFile(file) {
    if (!file) return;
    setUploading(true);
    setUploadError("");

    try {
      const body = new FormData();
      body.append("file", file);
      const response = await fetch("/api/admin/skins/assets", {
        method: "POST",
        body,
      });
      const result = await response.json();
      if (!response.ok) {
        setUploadError(t("uploadError"));
        return;
      }

      update("icon.storagePath", result.storagePath);
      update("icon.type", "image");
    } catch {
      setUploadError(t("connectionError"));
    } finally {
      setUploading(false);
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

      <label>
        {t("source")}
        <select
          value={normalized.icon.type}
          onChange={(event) => update("icon.type", event.target.value)}
        >
          {ICON_TYPES.map((value) => (
            <option value={value} key={value}>
              {t(value)}
            </option>
          ))}
        </select>
      </label>

      {normalized.icon.type === "library" && (
        <label>
          {t("libraryIcon")}
          <select
            value={normalized.icon.libraryId}
            onChange={(event) => update("icon.libraryId", event.target.value)}
          >
            {SKIN_ICON_LIBRARY.map((icon) => (
              <option value={icon.id} key={icon.id}>
                {translateIcon(icon.id)} {icon.symbol}
              </option>
            ))}
          </select>
        </label>
      )}

      {normalized.icon.type === "emoji" && (
        <label>
          {t("emojiLabel")}
          <input
            maxLength={8}
            value={normalized.icon.emoji}
            onChange={(event) => update("icon.emoji", event.target.value)}
            placeholder={t("emojiPlaceholder")}
          />
        </label>
      )}

      {normalized.icon.type === "image" && (
        <div className={styles.assetUpload}>
          <label>
            {t("fileLabel")}
            <input
              type="file"
              accept="image/png,image/webp,image/gif,image/svg+xml,.png,.webp,.gif,.svg"
              disabled={uploading}
              onChange={(event) => uploadFile(event.target.files?.[0])}
            />
          </label>
          <small className={styles.assetHint}>{t("uploadTip")}</small>
          {normalized.icon.storagePath && (
            <div className={styles.assetCurrent}>
              <span>
                {t("selectedFile", { path: normalized.icon.storagePath })}
              </span>
              <button
                type="button"
                onClick={() => {
                  update("icon.type", "none");
                  update("icon.storagePath", "");
                }}
              >
                {t("remove")}
              </button>
            </div>
          )}
          {uploading && <p className={styles.assetHint}>{t("uploading")}</p>}
          {uploadError && (
            <p className={styles.assetError} role="alert">
              {uploadError}
            </p>
          )}
        </div>
      )}

      {normalized.icon.type !== "none" && (
        <>
          <label>
            Taille <b>{normalized.icon.size}px</b>
            <input
              type="range"
              min="8"
              max={config.icon.type === "image" ? 320 : 160}
              value={normalized.icon.size}
              onChange={(event) =>
                update("icon.size", Number(event.target.value))
              }
            />
          </label>
          <div className={styles.twoCols}>
            <label>
              Position horizontale <b>{normalized.icon.position.x}%</b>
              <input
                type="range"
                min="0"
                max="100"
                value={normalized.icon.position.x}
                onChange={(event) =>
                  update("icon.position.x", Number(event.target.value))
                }
              />
            </label>
            <label>
              Position verticale <b>{normalized.icon.position.y}%</b>
              <input
                type="range"
                min="0"
                max="100"
                value={normalized.icon.position.y}
                onChange={(event) =>
                  update("icon.position.y", Number(event.target.value))
                }
              />
            </label>
          </div>
          <div className={styles.twoCols}>
            <label>
              Rotation <b>{normalized.icon.rotation}°</b>
              <input
                type="range"
                min="-360"
                max="360"
                value={normalized.icon.rotation}
                onChange={(event) =>
                  update("icon.rotation", Number(event.target.value))
                }
              />
            </label>
            <label>
              Opacité <b>{Math.round(normalized.icon.opacity * 100)}%</b>
              <input
                type="range"
                min="0"
                max="1"
                step="0.05"
                value={normalized.icon.opacity}
                onChange={(event) =>
                  update("icon.opacity", Number(event.target.value))
                }
              />
            </label>
          </div>
          {normalized.icon.type !== "image" && (
            <label>
              Couleur
              <input
                type="color"
                value={normalized.icon.color}
                onChange={(event) => update("icon.color", event.target.value)}
              />
            </label>
          )}
        </>
      )}
    </div>
  );
}
