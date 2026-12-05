"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import { useLocale, useTranslations } from "next-intl";
import styles from "./skins.module.css";
import { SKIN_THEMES, THEME_CATEGORIES } from "./skinThemes";
import { SKIN_ANIMATIONS } from "./skinAnimations";
import { SKIN_DECORATIONS } from "./skinDecorations";
import SkinRenderer, {
  SKIN_CLICK_FEEDBACK_MS,
} from "@/components/SkinRenderer";
import SkinAppearancePanel from "./panels/SkinAppearancePanel";
import SkinColorsPanel from "./panels/SkinColorsPanel";
import SkinEffectsPanel from "./panels/SkinEffectsPanel";
import SkinGradientPanel from "./panels/SkinGradientPanel";
import SkinIconPanel from "./panels/SkinIconPanel";
import SkinTextPanel from "./panels/SkinTextPanel";
import {
  DEFAULT_SKIN_CONFIG,
  normalizeSkinConfig,
  skinConfigToCss,
} from "./skinConfig";

const TABS = [
  ["theme", "themeTab"],
  ["info", "infoTab"],
  ["appearance", "appearanceTab"],
  ["colors", "colorsTab"],
  ["gradient", "gradientTab"],
  ["icon", "iconTab"],
  ["text", "textTab"],
  ["animation", "animationTab"],
  ["decorations", "decorationsTab"],
  ["effects", "effectsTab"],
  ["publish", "publicationTab"],
];
export default function SkinBuilder({ email }) {
  const t = useTranslations();
  const locale = useLocale();
  const [name, setName] = useState(""),
    [slug, setSlug] = useState(""),
    [kind, setKind] = useState("free"),
    [requiredClicks, setRequiredClicks] = useState("0"),
    [price, setPrice] = useState("2.99");
  const [config, setConfig] = useState(() =>
      structuredClone(DEFAULT_SKIN_CONFIG),
    ),
    [skins, setSkins] = useState([]),
    [tab, setTab] = useState("theme"),
    [themeCategory, setThemeCategory] = useState("Toutes"),
    [editingId, setEditingId] = useState(null),
    [message, setMessage] = useState(""),
    [saving, setSaving] = useState(false);
  const [previewClicked, setPreviewClicked] = useState(false);
  const previewClickTimeoutRef = useRef(null);

  async function loadSkins() {
    const r = await fetch("/api/admin/skins", { cache: "no-store" });
    const data = await r.json();
    if (r.ok) setSkins(data.skins || []);
    else setMessage(t("builder.loadError"));
  }

  useEffect(() => {
    loadSkins();
    return () => window.clearTimeout(previewClickTimeoutRef.current);
  }, []);

  function handlePreviewClick() {
    setPreviewClicked(true);
    window.clearTimeout(previewClickTimeoutRef.current);
    previewClickTimeoutRef.current = window.setTimeout(
      () => setPreviewClicked(false),
      SKIN_CLICK_FEEDBACK_MS,
    );
  }

  function update(path, value) {
    setConfig((current) => {
      const next = structuredClone(current),
        parts = path.split(".");
      let target = next;
      for (let i = 0; i < parts.length - 1; i++)
        target = target[parts[i]] ||= {};
      target[parts.at(-1)] =
        Array.isArray(target) && parts.at(-1) === "0" ? value : value;
      if (parts[0] === "animation" && parts.length === 2) {
        next.animations.button[parts[1]] = value;
      }
      if (parts[0] === "shape" && parts.length === 2) {
        if (parts[1] === "width" || parts[1] === "height") {
          next.appearance.dimensions[parts[1]] = value;
        } else {
          next.appearance.shape[parts[1]] = value;
        }
      }
      if (parts[0] === "effects" && parts.length === 2) {
        const appearanceField = {
          border: "enabled",
          borderWidth: "width",
          borderStyle: "style",
          relief: "relief",
        }[parts[1]];
        if (appearanceField === "relief") {
          next.appearance.relief = value;
        } else if (appearanceField) {
          next.appearance.border[appearanceField] = value;
        }
      }
      return next;
    });
  }
  function resetDraft() {
    setEditingId(null);
    setName("");
    setSlug("");
    setKind("free");
    setRequiredClicks("0");
    setPrice("2.99");
    setConfig(structuredClone(DEFAULT_SKIN_CONFIG));
    setPreviewClicked(false);
    window.clearTimeout(previewClickTimeoutRef.current);
    setMessage("");
    setTab("theme");
  }
  function editSkin(skin, copy = false) {
    const n = normalizeSkinConfig(skin.config);
    setName(copy ? `${skin.name} ${t("builder.copySuffix")}` : skin.name);
    setSlug(copy ? `${skin.slug}-copy` : skin.slug);
    setKind(skin.kind);
    setRequiredClicks(String(skin.required_clicks || 0));
    setPrice(((skin.price_cents || 0) / 100).toFixed(2));
    setConfig(n);
    setEditingId(copy ? null : skin.id);
    setTab("info");
    setMessage(copy ? t("builder.copyReady") : t("builder.editing"));
    window.scrollTo({ top: 0, behavior: "smooth" });
  }
  async function saveSkin(e) {
    e.preventDefault();
    setSaving(true);
    setMessage("");
    const n = normalizeSkinConfig(config);
    const autoSlug =
      slug ||
      name
        .toLowerCase()
        .normalize("NFD")
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "");
    const payload = {
      name,
      slug: autoSlug,
      kind,
      priceCents: kind === "paid" ? Math.round(Number(price) * 100) : 0,
      requiredClicks: kind === "free" ? Number(requiredClicks) : 0,
      config: n,
    };
    const r = await fetch(
      editingId ? `/api/admin/skins?id=${editingId}` : "/api/admin/skins",
      {
        method: editingId ? "PATCH" : "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      },
    );
    const d = await r.json();
    if (!r.ok) {
      setMessage(t("builder.saveError"));
    } else {
      setMessage(
        editingId
          ? t("builder.saved")
          : t("builder.publishedMessage", { name: d.skin.name }),
      );
      await loadSkins();
      if (!editingId) resetDraft();
    }
    setSaving(false);
  }
  async function setVisible(skin) {
    await fetch(`/api/admin/skins?id=${skin.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ active: !skin.active }),
    });
    await loadSkins();
  }
  async function removeSkin(skin) {
    if (!confirm(t("builder.deleteConfirm", { name: skin.name }))) return;
    try {
      const response = await fetch(`/api/admin/skins?id=${skin.id}`, {
        method: "DELETE",
      });
      if (!response.ok) {
        const data = await response.json();
        setMessage(
          data.error === "skin_in_use"
            ? t("builder.deleteBlocked")
            : t("builder.deleteError"),
        );
        return;
      }

      await loadSkins();
      if (editingId === skin.id) resetDraft();
    } catch {
      setMessage(t("builder.deleteError"));
    }
  }
  function applyTheme(theme) {
    setConfig((current) => ({
      ...current,
      theme: theme.id,
      colors: {
        ...current.colors,
        primary: theme.colors[0],
        secondary: theme.colors[1],
        hover: theme.hover,
        text: theme.text,
        shadow: theme.shadow,
      },
      gradient: {
        ...current.gradient,
        enabled: true,
        colors: [theme.colors[0], theme.colors[1]],
        animated: theme.animation === "gradient-shift",
      },
      animation: { ...current.animation, type: theme.animation },
      animations: {
        ...current.animations,
        button: {
          ...current.animations.button,
          type: theme.animation,
        },
      },
      decorations:
        theme.decoration === "none"
          ? []
          : [
              {
                type: theme.decoration,
                enabled: true,
                quantity: 8,
                size: 1,
                speed: 1.5,
                intensity: 0.7,
                direction: "down",
                opacity: 0.75,
              },
            ],
    }));
  }
  const normalized = useMemo(() => normalizeSkinConfig(config), [config]);
  const formatPrice = (cents) =>
    new Intl.NumberFormat(locale, {
      style: "currency",
      currency: "EUR",
    }).format(cents / 100);
  return (
    <main className={styles.page}>
      <header className={styles.header}>
        <div>
          <p className={styles.eyebrow}>{t("logo")}</p>
          <h1>{t("builder.title")}</h1>
          <small>{email}</small>
        </div>
        <nav>
          <a href="/admin">{t("builder.dashboard")}</a>
          <a href="/account">{t("builder.account")}</a>
        </nav>
      </header>
      <div className={styles.workspace}>
        <aside className={styles.library}>
          <div className={styles.libraryTop}>
            <p className={styles.sectionLabel}>{t("builder.library")}</p>
            <button type="button" onClick={resetDraft}>
              {t("builder.new")}
            </button>
          </div>
          <div className={styles.skinList}>
            {skins.map((skin) => {
              const c = skinConfigToCss(normalizeSkinConfig(skin.config));
              return (
                <article
                  className={editingId === skin.id ? styles.selectedSkin : ""}
                  key={skin.id}
                >
                  <button
                    className={styles.skinThumbnail}
                    type="button"
                    onClick={() => editSkin(skin)}
                    style={{
                      background: c.background,
                      borderRadius: c.borderRadius,
                      boxShadow: c.boxShadow,
                    }}
                  />
                  <div className={styles.skinMeta}>
                    <strong>{skin.name}</strong>
                    <small>
                      {skin.kind === "free"
                        ? t("builder.free")
                        : formatPrice(skin.price_cents)}{" "}
                      {skin.kind === "free" && skin.required_clicks > 0
                        ? `· ${new Intl.NumberFormat(locale).format(skin.required_clicks)} ${t("builder.clicksRequiredShort")}`
                        : ""}{" "}
                      ·{" "}
                      {skin.active
                        ? t("builder.published")
                        : t("builder.hidden")}
                    </small>
                  </div>
                  <div className={styles.skinActions}>
                    <button
                      type="button"
                      title={t("builder.duplicate")}
                      onClick={() => editSkin(skin, true)}
                    >
                      ⧉
                    </button>
                    <button
                      type="button"
                      title={
                        skin.active ? t("builder.hide") : t("builder.publish")
                      }
                      onClick={() => setVisible(skin)}
                    >
                      {skin.active ? "◉" : "○"}
                    </button>
                    <button
                      type="button"
                      title={t("builder.delete")}
                      onClick={() => removeSkin(skin)}
                    >
                      ×
                    </button>
                  </div>
                </article>
              );
            })}
          </div>
        </aside>
        <section className={styles.editor}>
          <nav className={styles.tabs}>
            {TABS.map(([id, label]) => (
              <button
                type="button"
                className={tab === id ? styles.activeTab : ""}
                onClick={() => setTab(id)}
                key={id}
              >
                {t(`builder.${label}`)}
              </button>
            ))}
          </nav>
          <form onSubmit={saveSkin} className={styles.form}>
            {tab === "theme" && (
              <div>
                <div className={styles.panelTitle}>
                  <div>
                    <p className={styles.sectionLabel}>
                      {t("builder.presetEyebrow")}
                    </p>
                    <h2>{t("builder.startWithTheme")}</h2>
                  </div>
                  <select
                    value={themeCategory}
                    onChange={(e) => setThemeCategory(e.target.value)}
                  >
                    {THEME_CATEGORIES.map((category) => (
                      <option key={category} value={category}>
                        {category === "Toutes"
                          ? t("builder.allCategories")
                          : t(`builder.categories.${category}`)}
                      </option>
                    ))}
                  </select>
                </div>
                <div className={styles.themeGrid}>
                  {SKIN_THEMES.filter(
                    (theme) =>
                      themeCategory === "Toutes" ||
                      theme.category === themeCategory,
                  ).map((theme) => (
                    <button
                      type="button"
                      className={
                        normalized.theme === theme.id
                          ? styles.selectedTheme
                          : ""
                      }
                      key={theme.id}
                      onClick={() => applyTheme(theme)}
                    >
                      <span
                        style={{
                          background: `linear-gradient(135deg,${theme.colors[0]},${theme.colors[1]},${theme.colors[2]})`,
                        }}
                      />
                      <strong>{t(`builder.catalog.themes.${theme.id}`)}</strong>
                      <small>{t(`builder.categories.${theme.category}`)}</small>
                    </button>
                  ))}
                </div>
              </div>
            )}
            {tab === "info" && (
              <div className={styles.formStack}>
                <div className={styles.panelTitle}>
                  <h2>{t("builder.skinDetails")}</h2>
                </div>
                <label>
                  {t("builder.skinName")}
                  <input
                    value={name}
                    onChange={(e) => {
                      setName(e.target.value);
                      if (!editingId && !slug)
                        setSlug(
                          e.target.value
                            .toLowerCase()
                            .normalize("NFD")
                            .replace(/[^a-z0-9]+/g, "-")
                            .replace(/^-|-$/g, ""),
                        );
                    }}
                    required
                    maxLength={40}
                  />
                </label>
                <label>
                  {t("builder.slug")}
                  <input
                    value={slug}
                    onChange={(e) =>
                      setSlug(
                        e.target.value
                          .toLowerCase()
                          .replace(/[^a-z0-9_-]/g, ""),
                      )
                    }
                    pattern="[a-z0-9_-]{2,40}"
                    required
                  />
                </label>
                <label>
                  {t("builder.description")}
                  <textarea
                    maxLength={160}
                    value={normalized.description}
                    onChange={(e) => update("description", e.target.value)}
                  />
                </label>
                <div className={styles.twoCols}>
                  <label>
                    {t("builder.category")}
                    <select
                      value={normalized.category}
                      onChange={(e) => update("category", e.target.value)}
                    >
                      {THEME_CATEGORIES.filter(
                        (category) => category !== "Toutes",
                      ).map((category) => (
                        <option key={category} value={category}>
                          {t(`builder.categories.${category}`)}
                        </option>
                      ))}
                    </select>
                  </label>
                  <label>
                    {t("builder.rarity")}
                    <select
                      value={normalized.rarity}
                      onChange={(e) => update("rarity", e.target.value)}
                    >
                      {["commun", "rare", "epique", "legendaire"].map(
                        (rarity) => (
                          <option value={rarity} key={rarity}>
                            {t(`builder.rarities.${rarity}`)}
                          </option>
                        ),
                      )}
                    </select>
                  </label>
                </div>
                <label className={styles.check}>
                  <input
                    type="checkbox"
                    checked={normalized.seasonal}
                    onChange={(e) => update("seasonal", e.target.checked)}
                  />{" "}
                  {t("builder.seasonal")}
                </label>
              </div>
            )}
            {tab === "appearance" && (
              <SkinAppearancePanel normalized={normalized} update={update} />
            )}
            {tab === "colors" && (
              <SkinColorsPanel normalized={normalized} update={update} />
            )}
            {tab === "gradient" && (
              <SkinGradientPanel normalized={normalized} update={update} />
            )}
            {tab === "icon" && (
              <SkinIconPanel normalized={normalized} update={update} />
            )}
            {tab === "text" && (
              <SkinTextPanel normalized={normalized} update={update} />
            )}
            {tab === "animation" && (
              <div>
                <div className={styles.panelTitle}>
                  <h2>{t("builder.animationTab")}</h2>
                </div>
                <div className={styles.animationGrid}>
                  {SKIN_ANIMATIONS.map((animation) => {
                    const [name, description] = t.raw(
                      `builder.catalog.animations.${animation.id}`,
                    );
                    return (
                      <button
                        type="button"
                        className={
                          normalized.animation.type === animation.id
                            ? styles.selectedAnimation
                            : ""
                        }
                        onClick={() => update("animation.type", animation.id)}
                        key={animation.id}
                      >
                        <strong>{name}</strong>
                        <small>{description}</small>
                      </button>
                    );
                  })}
                </div>
                <label>
                  {t("builder.duration")}{" "}
                  <b>{normalized.animation.duration}s</b>
                  <input
                    type="range"
                    min="0.2"
                    max="10"
                    step="0.1"
                    value={normalized.animation.duration}
                    onChange={(e) =>
                      update("animation.duration", Number(e.target.value))
                    }
                  />
                </label>
              </div>
            )}
            {tab === "decorations" && (
              <div>
                <div className={styles.panelTitle}>
                  <h2>{t("builder.decorationsTab")}</h2>
                </div>
                <div className={styles.decorationGrid}>
                  {SKIN_DECORATIONS.map((item) => {
                    const on = normalized.decorations.some(
                      (d) => d.type === item.id && d.enabled,
                    );
                    return (
                      <button
                        type="button"
                        className={on ? styles.selectedDecoration : ""}
                        key={item.id}
                        onClick={() =>
                          setConfig((c) => ({
                            ...c,
                            decorations:
                              item.id === "none"
                                ? []
                                : [
                                    ...c.decorations.filter(
                                      (d) => d.type !== item.id,
                                    ),
                                    {
                                      type: item.id,
                                      enabled: true,
                                      quantity: 8,
                                      size: 1,
                                      speed: 1.5,
                                      intensity: 0.7,
                                      direction: "down",
                                      opacity: 0.75,
                                    },
                                  ],
                          }))
                        }
                      >
                        <span>{item.symbol || "○"}</span>
                        <strong>
                          {t(`builder.catalog.decorations.${item.id}`)}
                        </strong>
                      </button>
                    );
                  })}
                </div>
                {normalized.decorations.map((d, index) => (
                  <div className={styles.decorationControl} key={d.type}>
                    <strong>
                      {t(`builder.catalog.decorations.${d.type}`)}
                    </strong>
                    <label>
                      {t("builder.decorationQuantity")} <b>{d.quantity}</b>
                      <input
                        type="range"
                        min="1"
                        max="24"
                        value={d.quantity}
                        onChange={(e) =>
                          update(
                            `decorations.${index}.quantity`,
                            Number(e.target.value),
                          )
                        }
                      />
                    </label>
                    <label>
                      {t("builder.size")} <b>{d.size}</b>
                      <input
                        type="range"
                        min="0.5"
                        max="2.5"
                        step="0.1"
                        value={d.size}
                        onChange={(e) =>
                          update(
                            `decorations.${index}.size`,
                            Number(e.target.value),
                          )
                        }
                      />
                    </label>
                    <button
                      type="button"
                      onClick={() =>
                        setConfig((c) => ({
                          ...c,
                          decorations: c.decorations.filter(
                            (_, i) => i !== index,
                          ),
                        }))
                      }
                    >
                      {t("builder.remove")}
                    </button>
                  </div>
                ))}
              </div>
            )}
            {tab === "effects" && (
              <SkinEffectsPanel normalized={normalized} update={update} />
            )}
            {tab === "publish" && (
              <div className={styles.formStack}>
                <div className={styles.panelTitle}>
                  <h2>{t("builder.publicationTab")}</h2>
                </div>
                <fieldset className={styles.kind}>
                  <legend>{t("builder.access")}</legend>
                  <label>
                    <input
                      type="radio"
                      checked={kind === "free"}
                      onChange={() => setKind("free")}
                    />{" "}
                    {t("builder.free")}
                  </label>
                  <label>
                    <input
                      type="radio"
                      checked={kind === "paid"}
                      onChange={() => setKind("paid")}
                    />{" "}
                    {t("builder.paid")}
                  </label>
                </fieldset>
                {kind === "paid" && (
                  <label>
                    {t("builder.price")}
                    <input
                      type="number"
                      min="0.01"
                      step="0.01"
                      value={price}
                      onChange={(e) => setPrice(e.target.value)}
                    />
                  </label>
                )}
                {kind === "free" && (
                  <label>
                    {t("builder.requiredClicks")}
                    <input
                      type="number"
                      min="0"
                      max="10000000"
                      step="1"
                      value={requiredClicks}
                      onChange={(event) =>
                        setRequiredClicks(event.target.value)
                      }
                    />
                    <small>{t("builder.requiredClicksHelp")}</small>
                  </label>
                )}
                <button
                  className={styles.publish}
                  disabled={saving || !name.trim()}
                  type="submit"
                >
                  {saving
                    ? t("builder.saving")
                    : editingId
                      ? t("builder.saveChanges")
                      : t("builder.publishSkin")}
                </button>
                {message && <p className={styles.message}>{message}</p>}
              </div>
            )}
          </form>
        </section>
        <section className={styles.previewPanel}>
          <div className={styles.previewTop}>
            <div>
              <p className={styles.sectionLabel}>{t("builder.livePreview")}</p>
              <strong>{name || t("builder.newSkin")}</strong>
            </div>
            <span className={styles.previewBadge}>{t("builder.liveTag")}</span>
          </div>
          <div className={styles.previewStage}>
            <SkinRenderer
              as="button"
              className={styles.previewButton}
              config={normalized}
              primaryText={t("click")}
              secondaryText={t("forNothing")}
              isClicked={previewClicked}
              onClick={handlePreviewClick}
              type="button"
            />
          </div>
          <div className={styles.previewTools}>
            <span>{t("builder.hoverHint")}</span>
            <span>
              {
                t.raw(
                  `builder.catalog.animations.${normalized.animation.type}`,
                )[0]
              }
            </span>
            <span>
              {normalized.gradient.enabled
                ? normalized.gradient.type
                : t("builder.solidColor")}
            </span>
          </div>
        </section>
      </div>
    </main>
  );
}
