import Phaser from 'phaser';
import { DepthLayers, GameplayConfig, SceneKeys } from '../core/config';
import { eventBus, listenWhileActive } from '../core/EventBus';
import { gridToWorld, type Vec2 } from '../core/iso';
import { services } from '../core/services';
import { Viewport } from '../core/Viewport';
import { ArtRegistry, TextureKeys } from '../art/ArtRegistry';
import { Npc } from '../entities/Npc';
import { Player } from '../entities/Player';
import { CollisionSystem } from '../systems/CollisionSystem';
import { DepthSystem } from '../systems/DepthSystem';
import { DialogueSystem } from '../systems/DialogueSystem';
import { InputController } from '../systems/InputController';
import { InteractionSystem, type Interactable } from '../systems/InteractionSystem';
import { MovementSystem } from '../systems/MovementSystem';
import { OcclusionFader } from '../systems/OcclusionFader';
import { Atmosphere } from '../world/Atmosphere';
import { DEFAULT_MAP_ID, DIALOGUES, MAPS, OBJECT_CATALOG, speakerName } from '../world/GameData';
import type { MapDefinition } from '../world/types';
import { WorldMap } from '../world/WorldMap';
import type { WorldSceneData } from './MenuScene';

/**
 * Scène du monde : carte isométrique, héroïne, PNJ, caméra, collisions, interactions et sauvegarde.
 * L'interface (joystick, dialogues, menus) tourne dans la scène parallèle `UIScene`.
 */
export class WorldScene extends Phaser.Scene {
  private mode: WorldSceneData['mode'] = 'new';
  private map!: MapDefinition;
  private player!: Player;
  private npcs: Npc[] = [];
  private collisions!: CollisionSystem;
  private depth!: DepthSystem;
  private movement!: MovementSystem;
  private interactions!: InteractionSystem;
  private dialogue!: DialogueSystem;
  private controls!: InputController;
  private atmosphere!: Atmosphere;
  private fader!: OcclusionFader;
  private promptBubble!: Phaser.GameObjects.Image;
  private targetRing!: Phaser.GameObjects.Image;
  private activeNpc: Npc | null = null;
  private currentObjective: string | null = null;
  private readonly scratch: Vec2 = { x: 0, y: 0 };

  constructor() {
    super(SceneKeys.World);
  }

  init(data: Partial<WorldSceneData>): void {
    this.mode = data.mode === 'continue' ? 'continue' : 'new';
    this.npcs = [];
    this.activeNpc = null;
    this.currentObjective = null;
  }

  create(): void {
    const state = services.state;
    if (this.mode === 'continue') {
      const save = services.save.loadGame();
      if (save) {
        state.loadFrom(save);
      } else {
        state.reset();
      }
    } else {
      state.reset();
    }

    const mapId = state.resumePosition && MAPS[state.resumePosition.mapId] ? state.resumePosition.mapId : DEFAULT_MAP_ID;
    this.map = MAPS[mapId];

    this.collisions = new CollisionSystem();
    this.depth = new DepthSystem();
    this.fader = new OcclusionFader();
    this.movement = new MovementSystem(this.collisions);
    this.controls = new InputController(this, services.input);

    const worldMap = new WorldMap(this, this.map, OBJECT_CATALOG, ArtRegistry.getGroundTileset());
    worldMap.build(this.collisions, this.depth);

    this.dialogue = new DialogueSystem(DIALOGUES, state, speakerName);
    this.interactions = new InteractionSystem((target) => {
      eventBus.emit('interaction-changed', target ? { label: target.label } : null);
      this.updatePrompt(target);
    });

    this.spawnNpcs();
    this.spawnPlayer();

    this.promptBubble = this.add.image(0, 0, TextureKeys.talkBubble).setDepth(DepthLayers.Prompt).setVisible(false).setScale(0.8);
    this.targetRing = this.add.image(0, 0, TextureKeys.targetRing).setDepth(DepthLayers.GroundDecal + 5000).setVisible(false);
    this.tweens.add({ targets: this.targetRing, alpha: { from: 0.9, to: 0.4 }, duration: 700, yoyo: true, repeat: -1 });

    this.atmosphere = new Atmosphere(this, this.map.smoke);

    this.setupCamera(worldMap);
    this.setupEvents();

    this.scene.launch(SceneKeys.UI);
    this.scene.bringToTop(SceneKeys.UI);

    this.time.addEvent({ delay: GameplayConfig.autosaveIntervalMs, loop: true, callback: () => this.saveGame() });

    // Annonce de la zone et objectif, une fois l'interface prête.
    this.time.delayedCall(50, () => {
      eventBus.emit('area-entered', { name: this.map.name });
      this.refreshObjective(true);
    });

    if (this.mode === 'new') {
      this.saveGame(true);
    }
    this.cameras.main.fadeIn(700, 18, 12, 10);
  }

  private spawnPlayer(): void {
    const state = services.state;
    const resume = state.resumePosition && state.resumePosition.mapId === this.map.id ? state.resumePosition : null;
    let x = resume ? resume.x : this.map.spawn.x;
    let y = resume ? resume.y : this.map.spawn.y;
    if (this.collisions.isBlocked(x, y, GameplayConfig.characterRadius)) {
      x = this.map.spawn.x;
      y = this.map.spawn.y;
    }
    this.player = new Player(this, x, y, resume ? resume.facing : this.map.spawn.facing);
    this.player.syncSprite(this.depth);
  }

  private spawnNpcs(): void {
    for (const definition of this.map.npcs) {
      const npc = new Npc(this, definition);
      npc.syncSprite(this.depth);
      this.npcs.push(npc);
      // Les PNJ immobiles bloquent le passage comme un petit obstacle.
      const r = 0.22;
      this.collisions.addBox(definition.x - r, definition.y - r, definition.x + r, definition.y + r);
      const interactable: Interactable = {
        id: definition.id,
        gx: definition.x,
        gy: definition.y,
        range: GameplayConfig.interactionRange,
        label: 'Parler',
        enabled: true,
        interact: () => this.talkTo(npc)
      };
      this.interactions.register(interactable);
    }
  }

  private talkTo(npc: Npc): void {
    if (this.dialogue.isActive) return;
    const rule = npc.definition.dialogues.find((candidate) => services.state.check(candidate.if));
    if (!rule || !this.dialogue.has(rule.dialogue)) return;
    this.activeNpc = npc;
    npc.faceTowards(this.player.position.x, this.player.position.y);
    this.player.setMoving(false);
    this.dialogue.start(rule.dialogue);
  }

  private setupCamera(worldMap: WorldMap): void {
    const camera = this.cameras.main;
    const bounds = worldMap.cameraBounds(260);
    camera.setBackgroundColor('#20160f');
    camera.setBounds(bounds.left, bounds.top, bounds.right - bounds.left, bounds.bottom - bounds.top);
    camera.startFollow(this.player.sprite, false, 0.12, 0.12);
    camera.setFollowOffset(0, 40);
    this.applyZoom();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.applyZoom, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => this.scale.off(Phaser.Scale.Events.RESIZE, this.applyZoom, this));
  }

  /** Zoom : environ 560 pixels monde visibles sur le petit côté de l'écran, quel que soit l'appareil. */
  private applyZoom(): void {
    const shortSide = Math.min(Viewport.cssWidth, Viewport.cssHeight);
    const cssZoom = Phaser.Math.Clamp(shortSide / 560, 0.55, 1.25);
    this.cameras.main.setZoom(cssZoom * Viewport.pixelRatio);
  }

  private setupEvents(): void {
    listenWhileActive(this, 'interact-pressed', () => {
      if (!this.dialogue.isActive) {
        this.interactions.interact();
      }
    });
    listenWhileActive(this, 'dialogue-advance', ({ choiceIndex }) => this.dialogue.advance(choiceIndex));
    listenWhileActive(this, 'dialogue-ended', () => {
      this.activeNpc?.resetFacing();
      this.activeNpc = null;
      this.refreshObjective(false);
      this.saveGame();
    });
    listenWhileActive(this, 'save-requested', () => this.saveGame());

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        this.saveGame(true);
      }
    };
    const onPageHide = () => this.saveGame(true);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
      this.dialogue.end();
      this.atmosphere.destroy();
      services.input.clear();
    });
  }

  private refreshObjective(force: boolean): void {
    const objective = this.map.objectives.find((candidate) => services.state.check(candidate.if));
    const text = objective ? objective.text : null;
    if (force || text !== this.currentObjective) {
      this.currentObjective = text;
      eventBus.emit('objective-changed', { text });
    }
  }

  saveGame(silent = false): void {
    if (!this.player) return;
    const data = services.state.toSaveData(this.map.id, this.player.position.x, this.player.position.y, this.player.facing);
    const ok = services.save.saveGame(data);
    if (!silent) {
      eventBus.emit('game-saved', { at: data.savedAt, ok });
    }
  }

  private updatePrompt(target: Interactable | null): void {
    const npc = target ? this.npcs.find((candidate) => candidate.definition.id === target.id) ?? null : null;
    if (!npc) {
      this.promptBubble.setVisible(false);
      this.targetRing.setVisible(false);
      this.tweens.killTweensOf(this.promptBubble);
      return;
    }
    const feet = gridToWorld(npc.position.x, npc.position.y, this.scratch);
    const headY = feet.y - npc.sprite.displayHeight * npc.sprite.originY - 22;
    this.promptBubble.setPosition(feet.x, headY).setVisible(true).setAlpha(1);
    this.tweens.killTweensOf(this.promptBubble);
    this.tweens.add({ targets: this.promptBubble, y: headY - 8, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    this.targetRing.setPosition(feet.x, feet.y).setVisible(true);
  }

  update(_time: number, delta: number): void {
    const state = services.state;
    state.playTimeMs += delta;

    const talking = this.dialogue.isActive;
    if (talking) {
      this.player.stop(this.depth);
      this.promptBubble.setVisible(false);
    } else {
      const move = this.controls.update();
      this.player.update(move.x, move.y, delta, this.movement, this.depth);
      if (this.interactions.target && !this.promptBubble.visible) {
        this.updatePrompt(this.interactions.target);
      }
    }

    this.interactions.update(this.player.position.x, this.player.position.y, !talking);
    const sprite = this.player.sprite;
    this.fader.update(this.depth, this.player.position.x, this.player.position.y, sprite.x, sprite.y - sprite.displayHeight * 0.45, delta);

    if (!talking) {
      this.checkTriggers();
    }
  }

  private checkTriggers(): void {
    const { x, y } = this.player.position;
    for (const trigger of this.map.triggers) {
      const [tx, ty, tw, th] = trigger.rect;
      if (x >= tx && x <= tx + tw && y >= ty && y <= ty + th && services.state.check(trigger.if)) {
        this.player.setMoving(false);
        this.dialogue.start(trigger.dialogue);
        this.cameras.main.shake(300, 0.002);
        return;
      }
    }
  }
}
