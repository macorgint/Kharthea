/** Paramètres du joueur, sauvegardés séparément de la partie. */
export interface GameSettings {
  /** Volume de la musique, de 0 à 10 (prévu pour l'audio à venir). */
  musicVolume: number;
  /** Volume des effets sonores, de 0 à 10 (prévu pour l'audio à venir). */
  sfxVolume: number;
  /** Taille des contrôles tactiles. */
  controlsSize: 'normal' | 'large';
  /** Joystick flottant (apparaît sous le doigt) ou fixe. */
  joystickMode: 'floating' | 'fixed';
  /** Affiche le compteur d'images par seconde. */
  showFps: boolean;
}

export const DEFAULT_SETTINGS: GameSettings = {
  musicVolume: 7,
  sfxVolume: 8,
  controlsSize: 'normal',
  joystickMode: 'floating',
  showFps: false
};

function clampVolume(value: unknown, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) {
    return fallback;
  }
  return Math.min(10, Math.max(0, Math.round(value)));
}

/** Valide des paramètres lus depuis le stockage et complète les valeurs manquantes. */
export function sanitizeSettings(raw: unknown): GameSettings {
  const source = (raw && typeof raw === 'object' ? raw : {}) as Partial<Record<keyof GameSettings, unknown>>;
  return {
    musicVolume: clampVolume(source.musicVolume, DEFAULT_SETTINGS.musicVolume),
    sfxVolume: clampVolume(source.sfxVolume, DEFAULT_SETTINGS.sfxVolume),
    controlsSize: source.controlsSize === 'large' ? 'large' : 'normal',
    joystickMode: source.joystickMode === 'fixed' ? 'fixed' : 'floating',
    showFps: source.showFps === true
  };
}
