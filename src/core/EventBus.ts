import Phaser from 'phaser';
import type { DialogueView } from '../systems/DialogueSystem';
import type { GameSettings } from './GameSettings';

/**
 * Bus d'évènements partagé entre scènes (le monde et l'interface tournent dans deux scènes parallèles).
 * Les noms et les données de chaque évènement sont typés ci-dessous.
 */
export interface GameEventMap {
  /** Une interaction est disponible (libellé à afficher) ou ne l'est plus (null). */
  'interaction-changed': { label: string } | null;
  /** Le joueur a appuyé sur le bouton (ou la touche) d'interaction. */
  'interact-pressed': undefined;
  /** Une ligne de dialogue doit être affichée. */
  'dialogue-show': DialogueView;
  /** Le dialogue est terminé. */
  'dialogue-ended': { dialogueId: string };
  /** Le joueur a choisi une réponse ou demande la suite du dialogue. */
  'dialogue-advance': { choiceIndex: number | null };
  /** Les paramètres ont changé. */
  'settings-changed': GameSettings;
  /** L'objectif affiché a changé. */
  'objective-changed': { text: string | null };
  /** Le nom de la zone doit être annoncé. */
  'area-entered': { name: string };
  /** Demande de sauvegarde immédiate (menu de pause, retour au menu). */
  'save-requested': undefined;
  /** Le jeu a été sauvegardé (ok = false si le stockage local est indisponible). */
  'game-saved': { at: number; ok: boolean };
  /** Ouverture / fermeture du menu de pause. */
  'pause-changed': { paused: boolean };
  /** V2 : lueur d'une explosion (intensité 0–1, position horizontale à l'écran 0–1, proche ou lointaine). */
  'war-flash': { intensity: number; screenX: number; near: boolean };
  /** V2 : ambiance de la carte (rues en guerre ou intérieur). */
  'ambience-changed': { mode: 'war' | 'interior' };
}

type Listener<T> = (payload: T) => void;

class TypedEventBus {
  private readonly emitter = new Phaser.Events.EventEmitter();

  on<K extends keyof GameEventMap>(event: K, listener: Listener<GameEventMap[K]>, context?: unknown): void {
    this.emitter.on(event, listener, context);
  }

  off<K extends keyof GameEventMap>(event: K, listener: Listener<GameEventMap[K]>, context?: unknown): void {
    this.emitter.off(event, listener, context);
  }

  emit<K extends keyof GameEventMap>(event: K, ...payload: GameEventMap[K] extends undefined ? [] : [GameEventMap[K]]): void {
    this.emitter.emit(event, ...payload);
  }
}

export const eventBus = new TypedEventBus();

/**
 * Abonne un écouteur pour la durée de vie d'une scène : il est retiré automatiquement à l'arrêt de la scène.
 */
export function listenWhileActive<K extends keyof GameEventMap>(
  scene: Phaser.Scene,
  event: K,
  listener: Listener<GameEventMap[K]>,
  context?: unknown
): void {
  eventBus.on(event, listener, context);
  scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => eventBus.off(event, listener, context));
}
