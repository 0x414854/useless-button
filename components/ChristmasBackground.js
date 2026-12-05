"use client";

import { useEffect, useState } from "react";
import styles from "./ChristmasBackground.module.css";

const CHRISTMAS_THEME = {
  enabled: true,
  startDate: "2026-12-01",
  endDate: "2026-12-31",
};

const SNOWFLAKES = Array.from({ length: 38 }, (_, i) => i);

export default function ChristmasBackground() {
  const [active, setActive] = useState(false);

  useEffect(() => {
    const checkDate = () => {
      const now = new Date();

      const today = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, "0"),
        String(now.getDate()).padStart(2, "0"),
      ].join("-");

      setActive(
        CHRISTMAS_THEME.enabled &&
          today >= CHRISTMAS_THEME.startDate &&
          today <= CHRISTMAS_THEME.endDate,
      );
    };

    checkDate();

    const interval = window.setInterval(checkDate, 60 * 60 * 1000);

    return () => window.clearInterval(interval);
  }, []);

  if (!active) return null;

  // Motif des sapins au premier plan
  const closeTrees = `
    🌲🎄🌲🌲🎄🌲 \u00A0 🌲🌲 🌲🎄🌲 \u00A0 🌲🌲 🌲🎄🌲 \u00A0 🌲🌲
    🌲🎄🌲🌲🎄🌲 \u00A0 🌲🌲🌲🌲🎄🌲 \u00A0 🌲🌲 🌲🎄🌲 \u00A0 🌲🌲🌲
    \u00A0 🌲🌲🌲🎄🌲🌲🎄🌲 \u00A0 🌲🌲🌲🌲🎄🌲 \u00A0 🌲🌲 🌲🎄🌲 \u00A0
    🌲🌲🌲 \u00A0 🌲🌲 🌲🎄🌲🌲🎄🌲 \u00A0 🌲🌲🌲🌲🎄🌲 \u00A0 🌲🌲 🌲🎄🌲
    \u00A0 🌲🌲🌲 \u00A0 🌲🌲🌲🎄🌲🌲🎄🌲 \u00A0 🌲🌲🌲🌲🎄🌲 \u00A0 🌲🌲
    🌲🎄🌲 \u00A0 🌲🌲🌲 \u00A0 🌲🌲 🌲🎄🌲🌲🎄🌲 \u00A0 🌲🌲 🌲🎄🌲
    \u00A0 🌲🌲 🌲🎄🌲 \u00A0 🌲🌲 🌲🎄🌲🌲🎄🌲 \u00A0 🌲🌲🌲🌲🎄🌲 \u00A0
    🌲🌲 🌲🎄🌲 \u00A0 🌲🌲🌲 \u00A0 🌲🌲🌲🎄🌲🌲🎄🌲 \u00A0 🌲🌲🌲🌲🎄🌲
    \u00A0 🌲🌲 🌲🎄🌲 \u00A0 🌲🌲🌲 \u00A0 🌲🌲 🌲🎄🌲🌲🎄🌲 \u00A0
    🌲🌲🌲🌲🎄🌲 \u00A0 🌲🌲 🌲🎄🌲 \u00A0 🌲🌲🌲 \u00A0 🌲🌲🌲🎄🌲🌲🎄🌲
    \u00A0 🌲🌲🌲🌲🎄🌲 \u00A0 🌲🌲 🌲🎄🌲 \u00A0 🌲🌲🌲 \u00A0 🌲🌲
  `;

  // Motif des sapins à l'arrière-plan
  const farTrees = `
    🌲🎄🌲🌲🎄🌲 \u00A0 🌲🌲🌲🌲🎄🌲 \u00A0 🌲🌲 🌲🎄🌲 \u00A0 🌲🌲🌲
    \u00A0 🌲🌲🌲🎄🌲🌲🎄🌲 \u00A0 🌲🌲🌲🌲🎄🌲 \u00A0 🌲🌲 🌲🎄🌲 \u00A0
    🌲🌲🌲 \u00A0 🌲🌲 🌲🎄🌲🌲🎄🌲 \u00A0 🌲🌲🌲🌲🎄🌲 \u00A0 🌲🌲 🌲🎄🌲
    \u00A0 🌲🌲🌲 \u00A0 🌲🌲🌲🎄🌲🌲🎄🌲 \u00A0 🌲🌲🌲🌲🎄🌲 \u00A0 🌲🌲
    🌲🎄🌲 \u00A0 🌲🌲🌲 \u00A0 🌲🌲 🌲🎄🌲🌲🎄🌲 \u00A0 🌲🌲🌲🌲🎄🌲
    \u00A0 🌲🌲 🌲🎄🌲 \u00A0 🌲🌲🌲 \u00A0 🌲🌲🌲🎄🌲🌲🎄🌲 \u00A0
    🌲🌲🌲🌲🎄🌲 \u00A0 🌲🌲 🌲🎄🌲 \u00A0 🌲🌲🌲 \u00A0 🌲🌲 🌲🎄🌲🌲🎄🌲
    \u00A0 🌲🌲🌲🌲🎄🌲 \u00A0 🌲🌲 🌲🎄🌲 \u00A0 🌲🌲🌲 \u00A0
    🌲🌲🌲🎄🌲🌲🎄🌲 \u00A0 🌲🌲🌲🌲🎄🌲 \u00A0 🌲🌲 🌲🎄🌲 \u00A0 🌲🌲🌲
    \u00A0 🌲🌲
  `;

  return (
    <div className={styles.christmas} aria-hidden="true">
      <div className={styles.background} />
      <div className={styles.colorOverlay} />
      <div className={styles.vignette} />

      {/* Sapins au premier plan : motif dupliqué */}
      <p>
        <span className={styles.treeRowClose}>
          <span className={styles.treeTrack}>
            <span>{closeTrees}</span>
            <span>{closeTrees}</span>
          </span>
        </span>
      </p>

      {/* Sapins à l'arrière-plan : motif dupliqué */}
      <p>
        <span className={styles.treeRowFar}>
          <span className={styles.treeTrack}>
            <span>{farTrees}</span>
            <span>{farTrees}</span>
          </span>
        </span>
      </p>

      <div className={styles.stars} />

      <div className={styles.clouds} />

      {/* Neige animée */}
      <div className={styles.snow}>
        {SNOWFLAKES.map((flake) => (
          <span
            key={flake}
            className={styles.snowflake}
            style={{
              "--left": `${(flake * 37 + 11) % 100}%`,
              "--delay": `${-((flake * 7) % 22)}s`,
              "--duration": `${15 + (flake % 12)}s`,
              "--size": `${12 + (flake % 15)}px`,
              "--drift": `${flake % 2 ? 1 : -1} * ${12 + (flake % 25)}px`,
              "--opacity": `${0.35 + (flake % 5) * 0.12}`,
            }}
          >
            {flake % 3 === 0 ? "❄" : flake % 3 === 1 ? "❅" : "❆"}
          </span>
        ))}
      </div>

      <div className={styles.lightAtmosphere} />
    </div>
  );
}
