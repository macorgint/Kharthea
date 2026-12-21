/**
 * Constantes globales du jeu. Toute valeur « magique » partagée entre plusieurs modules vit ici.
 */

/** Largeur d'une tuile isométrique en pixels monde. */
export const TILE_W = 128;
/** Hauteur d'une tuile isométrique en pixels monde (ratio 2:1). */
export const TILE_H = 64;

/** Plafond du ratio de pixels de l'écran, pour préserver les performances sur mobile. */
export const MAX_DEVICE_PIXEL_RATIO = 2;

/** Résolution interne des textures générées pour les personnages (net même avec un zoom élevé). */
export const CHARACTER_TEXTURE_SCALE = 2;

export const SceneKeys = {
  Boot: 'Boot',
  Menu: 'Menu',
  World: 'World',
  UI: 'UI'
} as const;

/** Paliers de profondeur pour les éléments qui ne sont pas triés dynamiquement. */
export const DepthLayers = {
  Ground: -100000,
  GroundDecal: -90000,
  /** Les objets du monde utilisent une profondeur égale à gx + gy (entre 0 et ~200). */
  WorldOverlay: 50000,
  Prompt: 60000
} as const;

export const GameplayConfig = {
  /** Vitesse de marche de l'héroïne, en pixels monde par seconde (déplacement horizontal à l'écran). */
  playerSpeed: 250,
  /** Atténuation de la vitesse verticale à l'écran, pour respecter la perspective isométrique. */
  verticalSpeedFactor: 0.8,
  /** Rayon de collision des personnages, en tuiles. */
  characterRadius: 0.28,
  /** Distance d'interaction avec un PNJ, en tuiles. */
  interactionRange: 1.6,
  /** Intervalle de sauvegarde automatique, en millisecondes. */
  autosaveIntervalMs: 20000
} as const;

export const StorageKeys = {
  save: 'infinia-mobile.save.v1',
  settings: 'infinia-mobile.settings.v1'
} as const;

export const SAVE_VERSION = 1;

export const Fonts = {
  title: "Georgia, 'Times New Roman', serif",
  ui: "'Trebuchet MS', 'Segoe UI', Roboto, Helvetica, Arial, sans-serif"
} as const;
