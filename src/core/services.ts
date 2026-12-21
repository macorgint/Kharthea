import { GameState } from './GameState';
import type { GameSettings } from './GameSettings';
import { eventBus } from './EventBus';
import { SaveSystem } from '../systems/SaveSystem';
import { VirtualInput } from '../systems/VirtualInput';

/**
 * Services partagés par toutes les scènes. Un point d'accès unique évite de faire transiter ces objets
 * par chaque constructeur, tout en gardant chaque système dans son propre module.
 */
class Services {
  readonly save = new SaveSystem();
  readonly state = new GameState();
  readonly input = new VirtualInput();
  private currentSettings: GameSettings = this.save.loadSettings();

  get settings(): Readonly<GameSettings> {
    return this.currentSettings;
  }

  updateSettings(patch: Partial<GameSettings>): void {
    this.currentSettings = { ...this.currentSettings, ...patch };
    this.save.saveSettings(this.currentSettings);
    eventBus.emit('settings-changed', this.currentSettings);
  }
}

export const services = new Services();
