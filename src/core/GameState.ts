import { SAVE_VERSION } from './config';
import type { Direction } from './directions';
import type { SaveData } from '../systems/SaveSystem';

/**
 * État de progression de la partie en cours (indicateurs d'histoire, temps de jeu, position de reprise).
 * Les futurs systèmes (quêtes, inventaire, Cristaux) viendront s'y greffer.
 */
export class GameState {
  private flags: Record<string, boolean> = {};
  playTimeMs = 0;
  /** Position de départ lors du chargement d'une sauvegarde (null = point d'apparition de la carte). */
  resumePosition: { mapId: string; x: number; y: number; facing: Direction } | null = null;

  reset(): void {
    this.flags = {};
    this.playTimeMs = 0;
    this.resumePosition = null;
  }

  loadFrom(save: SaveData): void {
    this.flags = { ...save.progress.flags };
    this.playTimeMs = save.playTimeMs;
    this.resumePosition = { ...save.world };
  }

  hasFlag(flag: string): boolean {
    return this.flags[flag] === true;
  }

  setFlag(flag: string): void {
    this.flags[flag] = true;
  }

  /**
   * Évalue une condition simple : « drapeau » ou « !drapeau ». Plusieurs conditions séparées par « & »
   * doivent toutes être vraies.
   */
  check(condition: string | undefined): boolean {
    if (!condition) {
      return true;
    }
    return condition.split('&').every((part) => {
      const token = part.trim();
      if (token.startsWith('!')) {
        return !this.hasFlag(token.slice(1));
      }
      return this.hasFlag(token);
    });
  }

  toSaveData(mapId: string, x: number, y: number, facing: Direction): SaveData {
    return {
      version: SAVE_VERSION,
      savedAt: Date.now(),
      playTimeMs: Math.round(this.playTimeMs),
      world: { mapId, x, y, facing },
      progress: { flags: { ...this.flags } }
    };
  }
}
