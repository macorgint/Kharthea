import { SAVE_VERSION, StorageKeys } from '../core/config';
import { DEFAULT_SETTINGS, sanitizeSettings, type GameSettings } from '../core/GameSettings';
import { isDirection, type Direction } from '../core/directions';

/**
 * Données d'une partie sauvegardée. Le champ `version` permet de migrer les anciennes sauvegardes
 * lorsque le format évoluera (inventaire, quêtes, Cristaux…).
 */
export interface SaveData {
  version: number;
  savedAt: number;
  playTimeMs: number;
  world: {
    mapId: string;
    x: number;
    y: number;
    facing: Direction;
  };
  progress: {
    flags: Record<string, boolean>;
  };
}

/**
 * Accès au stockage local du navigateur. Toutes les erreurs (navigation privée, quota plein) sont
 * absorbées : le jeu continue de fonctionner, sans sauvegarde.
 */
export class SaveSystem {
  private readonly storage: Storage | null;

  constructor() {
    this.storage = SaveSystem.detectStorage();
  }

  private static detectStorage(): Storage | null {
    try {
      const testKey = '__infinia_test__';
      window.localStorage.setItem(testKey, '1');
      window.localStorage.removeItem(testKey);
      return window.localStorage;
    } catch {
      return null;
    }
  }

  get isAvailable(): boolean {
    return this.storage !== null;
  }

  hasSave(): boolean {
    return this.loadGame() !== null;
  }

  loadGame(): SaveData | null {
    const raw = this.read(StorageKeys.save);
    if (raw === null) {
      return null;
    }
    return SaveSystem.validate(raw);
  }

  saveGame(data: SaveData): boolean {
    return this.write(StorageKeys.save, data);
  }

  deleteGame(): void {
    try {
      this.storage?.removeItem(StorageKeys.save);
    } catch {
      // Stockage indisponible : rien à effacer.
    }
  }

  loadSettings(): GameSettings {
    const raw = this.read(StorageKeys.settings);
    return raw === null ? { ...DEFAULT_SETTINGS } : sanitizeSettings(raw);
  }

  saveSettings(settings: GameSettings): boolean {
    return this.write(StorageKeys.settings, settings);
  }

  private read(key: string): unknown {
    if (!this.storage) {
      return null;
    }
    try {
      const text = this.storage.getItem(key);
      return text === null ? null : (JSON.parse(text) as unknown);
    } catch {
      return null;
    }
  }

  private write(key: string, value: unknown): boolean {
    if (!this.storage) {
      return false;
    }
    try {
      this.storage.setItem(key, JSON.stringify(value));
      return true;
    } catch {
      return false;
    }
  }

  /** Vérifie la structure d'une sauvegarde et la migre vers la version courante si besoin. */
  private static validate(raw: unknown): SaveData | null {
    if (!raw || typeof raw !== 'object') {
      return null;
    }
    const data = raw as Partial<SaveData>;
    if (typeof data.version !== 'number' || data.version > SAVE_VERSION) {
      return null;
    }
    const world = data.world;
    if (
      !world ||
      typeof world.mapId !== 'string' ||
      !Number.isFinite(world.x) ||
      !Number.isFinite(world.y)
    ) {
      return null;
    }
    const flags: Record<string, boolean> = {};
    const rawFlags = data.progress?.flags;
    if (rawFlags && typeof rawFlags === 'object') {
      for (const [key, value] of Object.entries(rawFlags)) {
        if (value === true) {
          flags[key] = true;
        }
      }
    }
    return {
      version: SAVE_VERSION,
      savedAt: Number.isFinite(data.savedAt) ? (data.savedAt as number) : 0,
      playTimeMs: Number.isFinite(data.playTimeMs) ? (data.playTimeMs as number) : 0,
      world: {
        mapId: world.mapId,
        x: world.x,
        y: world.y,
        facing: isDirection(world.facing) ? world.facing : 's'
      },
      progress: { flags }
    };
  }
}
