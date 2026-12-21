import Phaser from 'phaser';
import { DepthLayers, GameplayConfig, SceneKeys } from '../core/config';
import { eventBus, listenWhileActive } from '../core/EventBus';
import { gridToWorld, type Vec2 } from '../core/iso';
import { services } from '../core/services';
import { Viewport } from '../core/Viewport';
import { ArtRegistry, TextureKeys } from '../art/ArtRegistry';
import type { AmbientNpc } from '../entities/AmbientNpc';
import { Npc } from '../entities/Npc';
import { Player } from '../entities/Player';
import { AudioDirector } from '../systems/AudioDirector';
import { BarkSystem } from '../systems/BarkSystem';
import { CollisionSystem } from '../systems/CollisionSystem';
import { DepthSystem } from '../systems/DepthSystem';
import { DialogueSystem } from '../systems/DialogueSystem';
import { InputController } from '../systems/InputController';
import { InteractionSystem, type Interactable } from '../systems/InteractionSystem';
import { MovementSystem } from '../systems/MovementSystem';
import { NpcDirector } from '../systems/NpcDirector';
import { OcclusionFader } from '../systems/OcclusionFader';
import { VisibilityCuller } from '../systems/VisibilityCuller';
import { WarDirector } from '../systems/WarDirector';
import { Atmosphere } from '../world/Atmosphere';
import { CHARACTERS, DEFAULT_MAP_ID, DIALOGUES, MAP_MIGRATIONS, MAPS, OBJECT_CATALOG, speakerName } from '../world/GameData';
import type { DoorDefinition, MapDefinition, ZoneDefinition } from '../world/types';
import { WorldMap } from '../world/WorldMap';
import type { WorldSceneData } from './MenuScene';

/** Ce que l'invite d'interaction doit suivre (bulle au-dessus de la tête ou anneau au sol). */
interface PromptAnchor {
  /** Point d'appui au sol, en coordonnées monde. */
  feet(out: Vec2): Vec2;
  /** Hauteur de la bulle au-dessus du sol (pixels monde) ; null = pas de bulle, seulement l'anneau. */
  readonly head: number | null;
}

/** Interaction qui suit un habitant en mouvement. */
interface MovingInteractable {
  item: Interactable;
  npc: AmbientNpc;
}

/**
 * Scène du monde : carte isométrique, héroïne, habitants, caméra, collisions, interactions et sauvegarde.
 * L'interface (joystick, dialogues, menus, étalonnage) tourne dans la scène parallèle `UIScene`.
 *
 * V2 : habitants animés (`NpcDirector`), guerre ressentie (`WarDirector`, `AudioDirector`), terrasses,
 * portes vers des intérieurs, objets à examiner, zones nommées et masquage des objets hors écran.
 */
export class WorldScene extends Phaser.Scene {
  private mode: WorldSceneData['mode'] = 'new';
  private travel: WorldSceneData['travel'];
  private map!: MapDefinition;
  private worldMap!: WorldMap;
  private player!: Player;
  private npcs: Npc[] = [];
  private collisions!: CollisionSystem;
  private depth!: DepthSystem;
  private movement!: MovementSystem;
  private interactions!: InteractionSystem;
  private dialogue!: DialogueSystem;
  private controls!: InputController;
  private atmosphere: Atmosphere | null = null;
  private fader!: OcclusionFader;
  private culler!: VisibilityCuller;
  private director!: NpcDirector;
  private war!: WarDirector;
  private barks!: BarkSystem;
  private promptBubble!: Phaser.GameObjects.Image;
  private targetRing!: Phaser.GameObjects.Image;
  private activeNpc: Npc | null = null;
  private activeAmbient: AmbientNpc | null = null;
  private currentObjective: string | null = null;
  private readonly anchors = new Map<string, PromptAnchor>();
  private movingItems: MovingInteractable[] = [];
  private promptTarget: Interactable | null = null;
  private currentZone: ZoneDefinition | null = null;
  private pendingZone: ZoneDefinition | null = null;
  private zoneTimer = 0;
  private zoneCheckTimer = 0;
  private zoneAnnounced = false;
  private crowdTimer = 0;
  private leaving = false;
  private readonly scratch: Vec2 = { x: 0, y: 0 };

  constructor() {
    super(SceneKeys.World);
  }

  init(data: Partial<WorldSceneData>): void {
    this.mode = data.mode === 'continue' || data.mode === 'travel' ? data.mode : 'new';
    this.travel = data.travel;
    this.npcs = [];
    this.activeNpc = null;
    this.activeAmbient = null;
    this.currentObjective = null;
    this.anchors.clear();
    this.movingItems = [];
    this.promptTarget = null;
    this.currentZone = null;
    this.pendingZone = null;
    this.zoneAnnounced = false;
    this.leaving = false;
    this.atmosphere = null;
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
    } else if (this.mode === 'new') {
      state.reset();
    }

    this.map = MAPS[this.resolveMapId()];

    this.collisions = new CollisionSystem();
    this.depth = new DepthSystem();
    this.fader = new OcclusionFader();
    this.movement = new MovementSystem(this.collisions);
    this.controls = new InputController(this, services.input);
    this.culler = new VisibilityCuller(this.cameras.main);

    this.worldMap = new WorldMap(this, this.map, OBJECT_CATALOG, ArtRegistry.getGroundTileset());
    this.worldMap.build(this.collisions, this.depth, this.culler);

    this.dialogue = new DialogueSystem(DIALOGUES, state, (speaker) => this.resolveSpeaker(speaker));
    this.interactions = new InteractionSystem((target) => {
      eventBus.emit('interaction-changed', target ? { label: target.label } : null);
      this.setPromptTarget(target);
    });

    this.barks = new BarkSystem(this);
    this.director = new NpcDirector(this, this.map, this.collisions, this.worldMap.elevation, this.depth, this.barks);
    this.spawnNpcs();
    this.registerAmbientTalk();
    this.registerDoorsAndInspects();
    this.spawnPlayer();

    this.promptBubble = this.add.image(0, 0, TextureKeys.talkBubble).setDepth(DepthLayers.Prompt).setVisible(false).setScale(0.8);
    this.targetRing = this.add.image(0, 0, TextureKeys.targetRing).setDepth(DepthLayers.GroundDecal + 5000).setVisible(false);
    this.tweens.add({ targets: this.targetRing, alpha: { from: 0.9, to: 0.4 }, duration: 700, yoyo: true, repeat: -1 });

    // Les cartes V1 gardent leur ambiance d'origine ; les cartes V2 utilisent le directeur de guerre.
    if (!this.map.ambience) {
      this.atmosphere = new Atmosphere(this, this.map.smoke);
    }
    this.war = new WarDirector(this, this.map, this.worldMap, this.director);

    this.setupCamera();
    this.setupEvents();

    if (!this.scene.isActive(SceneKeys.UI)) {
      this.scene.launch(SceneKeys.UI);
    }
    this.scene.bringToTop(SceneKeys.UI);

    const audio = AudioDirector.instance;
    audio.arm();
    audio.setMode(this.map.ambience ?? 'war');

    this.time.addEvent({ delay: GameplayConfig.autosaveIntervalMs, loop: true, callback: () => this.saveGame() });

    // Annonce du lieu et objectif, une fois l'interface prête.
    this.time.delayedCall(60, () => {
      eventBus.emit('ambience-changed', { mode: this.map.ambience ?? 'war' });
      eventBus.emit('area-entered', { name: this.map.name });
      this.refreshObjective(true);
    });

    if (this.mode !== 'continue') {
      this.saveGame(true);
    }
    this.cameras.main.fadeIn(this.mode === 'travel' ? 380 : 700, 18, 12, 10);
  }

  /** Carte à charger : voyage, reprise (avec migration des anciennes cartes) ou carte par défaut. */
  private resolveMapId(): string {
    if (this.mode === 'travel' && this.travel && MAPS[this.travel.map]) {
      return this.travel.map;
    }
    const resume = services.state.resumePosition;
    if (resume) {
      if (MAP_MIGRATIONS[resume.mapId]) {
        // Sauvegarde de la V1 : on garde la progression mais on repart du point de départ de la V2.
        services.state.resumePosition = null;
        return MAP_MIGRATIONS[resume.mapId];
      }
      if (MAPS[resume.mapId]) return resume.mapId;
    }
    return DEFAULT_MAP_ID;
  }

  private resolveSpeaker(speaker: string): string {
    if (speaker === '@npc') {
      const id = this.activeAmbient?.definition.character;
      return id ? CHARACTERS[id]?.displayName ?? 'Habitant' : 'Habitant';
    }
    return speakerName(speaker);
  }

  private spawnPlayer(): void {
    const state = services.state;
    let x: number;
    let y: number;
    let facing = this.map.spawn.facing;
    if (this.mode === 'travel' && this.travel) {
      x = this.travel.x;
      y = this.travel.y;
      facing = this.travel.facing;
    } else {
      const resume = state.resumePosition && state.resumePosition.mapId === this.map.id ? state.resumePosition : null;
      x = resume ? resume.x : this.map.spawn.x;
      y = resume ? resume.y : this.map.spawn.y;
      if (resume) facing = resume.facing;
    }
    if (this.collisions.isBlocked(x, y, GameplayConfig.characterRadius)) {
      x = this.map.spawn.x;
      y = this.map.spawn.y;
    }
    this.player = new Player(this, x, y, facing);
    this.player.elevation = this.worldMap.elevation.heightAt(x, y);
    this.player.syncSprite(this.depth);
  }

  private spawnNpcs(): void {
    for (const definition of this.map.npcs) {
      const npc = new Npc(this, definition);
      npc.elevation = this.worldMap.elevation.heightAt(definition.x, definition.y);
      npc.syncSprite(this.depth);
      this.npcs.push(npc);
      // Les PNJ immobiles bloquent le passage comme un petit obstacle.
      const r = 0.22;
      this.collisions.addBox(definition.x - r, definition.y - r, definition.x + r, definition.y + r);
      this.interactions.register({
        id: definition.id,
        gx: definition.x,
        gy: definition.y,
        range: GameplayConfig.interactionRange,
        label: 'Parler',
        enabled: true,
        interact: () => this.talkTo(npc)
      });
      this.anchors.set(definition.id, characterAnchor(npc.sprite));
    }
  }

  /** Les habitants peuvent être abordés : réplique de leur catégorie ou dialogue nommé. */
  private registerAmbientTalk(): void {
    for (const npc of this.director.npcs) {
      const definition = npc.definition;
      if (definition.talk === false) continue;
      const item: Interactable = {
        id: `ambient:${definition.id}`,
        gx: npc.position.x,
        gy: npc.position.y,
        range: GameplayConfig.interactionRange * 0.85,
        label: 'Parler',
        enabled: true,
        interact: () => this.talkToAmbient(npc)
      };
      this.interactions.register(item);
      this.anchors.set(item.id, characterAnchor(npc.sprite));
      this.movingItems.push({ item, npc });
    }
  }

  private registerDoorsAndInspects(): void {
    for (const door of this.map.doors ?? []) {
      this.interactions.register({
        id: door.id,
        gx: door.x,
        gy: door.y,
        range: 1.15,
        label: door.label,
        enabled: services.state.check(door.if),
        interact: () => this.useDoor(door)
      });
      this.anchors.set(door.id, pointAnchor(door.x, door.y, 70));
    }
    for (const item of this.map.inspects ?? []) {
      this.interactions.register({
        id: item.id,
        gx: item.x,
        gy: item.y,
        range: item.range ?? 1.4,
        label: item.label,
        enabled: true,
        interact: () => {
          if (this.dialogue.isActive || !this.dialogue.has(item.dialogue)) return;
          this.player.setMoving(false);
          this.dialogue.start(item.dialogue);
        }
      });
      this.anchors.set(item.id, pointAnchor(item.x, item.y, null));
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

  private talkToAmbient(npc: AmbientNpc): void {
    if (this.dialogue.isActive) return;
    const definition = npc.definition;
    const rule = definition.dialogues?.find((candidate) => services.state.check(candidate.if));
    const dialogueId = rule ? rule.dialogue : `role_${definition.role}`;
    if (!this.dialogue.has(dialogueId)) return;
    this.activeAmbient = npc;
    npc.beginTalk(this.player.position.x, this.player.position.y);
    this.player.setMoving(false);
    this.dialogue.start(dialogueId);
  }

  private useDoor(door: DoorDefinition): void {
    if (this.leaving || this.dialogue.isActive) return;
    if (!MAPS[door.target.map]) return;
    this.leaving = true;
    this.player.setMoving(false);
    this.saveGame(true);
    this.cameras.main.fadeOut(320, 12, 8, 6);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      const data: WorldSceneData = { mode: 'travel', travel: { ...door.target } };
      this.scene.restart(data);
    });
  }

  private setupCamera(): void {
    const camera = this.cameras.main;
    const bounds = this.worldMap.cameraBounds(this.map.ambience === 'interior' ? 120 : 260);
    camera.setBackgroundColor(this.map.backdrop ?? '#20160f');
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
    const base = this.map.ambience === 'interior' ? 500 : 560;
    const cssZoom = Phaser.Math.Clamp(shortSide / base, 0.55, 1.35);
    this.cameras.main.setZoom(cssZoom * Viewport.pixelRatio);
    this.culler?.invalidate();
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
      this.activeAmbient?.endTalk();
      this.activeAmbient = null;
      this.refreshObjective(false);
      this.saveGame();
    });
    listenWhileActive(this, 'save-requested', () => this.saveGame());
    listenWhileActive(this, 'pause-changed', ({ paused }) => AudioDirector.instance.suspend(paused));
    listenWhileActive(this, 'settings-changed', () => AudioDirector.instance.applyVolumes());

    const onVisibility = () => {
      if (document.visibilityState === 'hidden') {
        this.saveGame(true);
        AudioDirector.instance.suspend(true);
      } else {
        AudioDirector.instance.suspend(false);
      }
    };
    const onPageHide = () => this.saveGame(true);
    document.addEventListener('visibilitychange', onVisibility);
    window.addEventListener('pagehide', onPageHide);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      document.removeEventListener('visibilitychange', onVisibility);
      window.removeEventListener('pagehide', onPageHide);
      this.dialogue.end();
      this.atmosphere?.destroy();
      this.war.destroy();
      this.barks.clear();
      services.input.clear();
      // Retour au menu (et non simple passage de porte) : on coupe l'ambiance.
      if (!this.leaving) AudioDirector.instance.setMode('off');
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

  private setPromptTarget(target: Interactable | null): void {
    this.promptTarget = target;
    this.tweens.killTweensOf(this.promptBubble);
    this.promptBubble.setScale(0.8);
    if (!target) {
      this.promptBubble.setVisible(false);
      this.targetRing.setVisible(false);
      return;
    }
    const anchor = this.anchors.get(target.id);
    if (!anchor) return;
    this.placePrompt(anchor);
    if (anchor.head !== null) {
      this.promptBubble.setVisible(true).setAlpha(1);
      this.tweens.add({ targets: this.promptBubble, scale: { from: 0.8, to: 0.88 }, duration: 520, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });
    } else {
      this.promptBubble.setVisible(false);
    }
    this.targetRing.setVisible(true);
  }

  /** Place la bulle et l'anneau (ils suivent les personnages qui marchent). */
  private placePrompt(anchor: PromptAnchor): void {
    const feet = anchor.feet(this.scratch);
    this.targetRing.setPosition(feet.x, feet.y);
    if (anchor.head !== null) {
      this.promptBubble.setPosition(feet.x, feet.y - anchor.head);
    }
  }

  update(time: number, delta: number): void {
    const state = services.state;
    state.playTimeMs += delta;

    const talking = this.dialogue.isActive;
    if (talking || this.leaving) {
      this.player.stop(this.depth);
      this.promptBubble.setVisible(false);
    } else {
      const move = this.controls.update();
      this.player.update(move.x, move.y, delta, this.movement, this.depth);
      const height = this.worldMap.elevation.heightAt(this.player.position.x, this.player.position.y);
      if (height !== this.player.elevation) {
        this.player.elevation = height;
        this.player.syncSprite(this.depth);
      }
    }

    const px = this.player.position.x;
    const py = this.player.position.y;
    this.director.update(delta, time, px, py);
    this.barks.update(time);
    this.war.update(time, delta, px, py);
    this.culler.update(delta);

    for (let i = 0; i < this.movingItems.length; i++) {
      const { item, npc } = this.movingItems[i];
      item.gx = npc.position.x;
      item.gy = npc.position.y;
      item.enabled = npc.sprite.visible;
    }
    this.interactions.update(px, py, !talking && !this.leaving);
    if (this.promptTarget && !talking) {
      const anchor = this.anchors.get(this.promptTarget.id);
      if (anchor) {
        this.placePrompt(anchor);
        if (anchor.head !== null && !this.promptBubble.visible) this.promptBubble.setVisible(true);
      }
    }
    const sprite = this.player.sprite;
    this.fader.update(this.depth, px, py, sprite.x, sprite.y - sprite.displayHeight * 0.45, delta);

    this.updateZone(delta, px, py);
    this.crowdTimer -= delta;
    if (this.crowdTimer <= 0) {
      this.crowdTimer = 700;
      AudioDirector.instance.setCrowd(this.countNearby(px, py) / 9);
    }

    if (!talking && !this.leaving) {
      this.checkTriggers();
    }
  }

  private countNearby(px: number, py: number): number {
    let count = 0;
    for (const npc of this.director.npcs) {
      if (!npc.sprite.visible) continue;
      if ((npc.position.x - px) ** 2 + (npc.position.y - py) ** 2 < 49) count++;
    }
    return count;
  }

  /** Annonce le nom d'une zone quand l'héroïne y reste un instant (évite les annonces en rafale). */
  private updateZone(delta: number, px: number, py: number): void {
    const zones = this.map.zones;
    if (!zones || zones.length === 0) return;
    this.zoneCheckTimer -= delta;
    if (this.zoneCheckTimer > 0) return;
    this.zoneCheckTimer = 250;
    const zone = zones.find(({ rect: [x, y, w, h] }) => px >= x && px < x + w && py >= y && py < y + h) ?? null;
    if (zone === this.currentZone) {
      this.pendingZone = null;
      return;
    }
    if (zone !== this.pendingZone) {
      this.pendingZone = zone;
      this.zoneTimer = 0;
      return;
    }
    this.zoneTimer += 250;
    if (this.zoneTimer >= 900) {
      this.currentZone = zone;
      this.pendingZone = null;
      // La première zone n'est pas annoncée : le nom de la carte vient de l'être.
      if (zone && this.zoneAnnounced) eventBus.emit('area-entered', { name: zone.name });
      this.zoneAnnounced = true;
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

function characterAnchor(sprite: Phaser.GameObjects.Sprite): PromptAnchor {
  return {
    feet: (out) => {
      out.x = sprite.x;
      out.y = sprite.y;
      return out;
    },
    get head() {
      return sprite.displayHeight * sprite.originY + 22;
    }
  };
}

function pointAnchor(gx: number, gy: number, head: number | null): PromptAnchor {
  return {
    feet: (out) => gridToWorld(gx, gy, out),
    head
  };
}
