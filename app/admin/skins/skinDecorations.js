export const SKIN_DECORATIONS = [
  { id: "none", name: "Aucune", symbol: "" },
  { id: "snow", name: "Flocons", symbol: "❄" },
  { id: "stars", name: "Étoiles", symbol: "✦" },
  { id: "hearts", name: "Cœurs", symbol: "♥" },
  { id: "pumpkins", name: "Citrouilles", symbol: "🎃" },
  { id: "flames", name: "Flammes", symbol: "🔥" },
  { id: "sparkles", name: "Étincelles", symbol: "✧" },
  { id: "confetti", name: "Confettis", symbol: "◆" },
  { id: "bubbles", name: "Bulles", symbol: "●" },
  { id: "particles", name: "Particules", symbol: "•" },
  { id: "lightning", name: "Éclairs", symbol: "ϟ" },
  { id: "leaves", name: "Feuilles", symbol: "❧" },
  { id: "sun", name: "Soleil", symbol: "☀" },
  { id: "clouds", name: "Nuages", symbol: "☁" },
];

export const ALLOWED_DECORATION_IDS = new Set(SKIN_DECORATIONS.map((item) => item.id));
