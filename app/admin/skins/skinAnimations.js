export const SKIN_ANIMATIONS = [
  { id: "none", name: "Aucune", description: "Aucun mouvement", duration: 1 },
  { id: "pulse", name: "Battement", description: "Pulsation régulière", duration: 1 },
  { id: "float", name: "Flottement", description: "Monte et descend", duration: 2 },
  { id: "wobble", name: "Oscillation", description: "Bascule doucement", duration: 1.2 },
  { id: "spin", name: "Rotation", description: "Rotation continue", duration: 2 },
  { id: "shake", name: "Tremblement", description: "Secousse rapide", duration: 0.5 },
  { id: "bounce", name: "Rebond", description: "Rebond vertical", duration: 1 },
  { id: "swing", name: "Balancement", description: "Pendule fluide", duration: 1.5 },
  { id: "neon", name: "Néon", description: "Halo lumineux pulsé", duration: 1.5 },
  { id: "glow", name: "Lueur", description: "Lueur progressive", duration: 2 },
  { id: "breathing", name: "Respiration", description: "Agrandi puis se relâche", duration: 2.5 },
  { id: "heartbeat", name: "Battement de cœur", description: "Deux battements rapprochés", duration: 1.3 },
  { id: "flash", name: "Clignotement", description: "Éclat intermittent", duration: 1.2 },
  { id: "rainbow", name: "Arc-en-ciel", description: "Passe progressivement de couleur", duration: 4 },
  { id: "gradient-shift", name: "Dégradé animé", description: "Déplace les couleurs du dégradé", duration: 3 },
  { id: "wave", name: "Vague", description: "Mouvement ondulant", duration: 2.5 },
];

export const ALLOWED_ANIMATION_IDS = new Set(SKIN_ANIMATIONS.map((item) => item.id));
