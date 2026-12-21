import Phaser from 'phaser';
import { DepthLayers } from '../core/config';
import { eventBus } from '../core/EventBus';
import { gridToWorld, type Vec2 } from '../core/iso';
import { createRng } from '../art/canvasUtils';
import { FxKeys } from '../art/fxArtV2';
import { TextureKeys } from '../art/ArtRegistry';
import type { WorldMap } from '../world/WorldMap';
import type { MapDefinition } from '../world/types';
import type { NpcDirector } from './NpcDirector';
import { AudioDirector } from './AudioDirector';

interface SmokeColumn {
  emitter: Phaser.GameObjects.Particles.ParticleEmitter;
  embers?: Phaser.GameObjects.Particles.ParticleEmitter;
  x: number;
  y: number;
}

/**
 * La guerre qu'on ressent même immobile :
 * - bombardements lointains réguliers (lueur à l'horizon, tremblement, détonation retardée),
 * - impacts plus proches de temps en temps, dans le quartier déjà touché (poussière, débris, fumée),
 * - colonnes de fumée poussées par le vent, braises, cendres qui tombent, lumières qui vacillent,
 *   tissus qui ondulent.
 * Rien n'est détruit : les impacts proches tombent dans le périmètre interdit.
 */
export class WarDirector {
  private readonly rng = createRng(0x3a7);
  private readonly smoke: SmokeColumn[] = [];
  private readonly war: boolean;
  private ash: Phaser.GameObjects.Particles.ParticleEmitter | null = null;
  private dust: Phaser.GameObjects.Particles.ParticleEmitter | null = null;
  private burstDust: Phaser.GameObjects.Particles.ParticleEmitter;
  private burstSparks: Phaser.GameObjects.Particles.ParticleEmitter;
  private nextShot: number;
  private shotCount = 0;
  private cullTimer = 0;
  private readonly audio = AudioDirector.instance;
  private readonly scratch: Vec2 = { x: 0, y: 0 };
  private readonly windX = 18;
  private playerX = 0;
  private playerY = 0;

  constructor(
    private readonly scene: Phaser.Scene,
    private readonly map: MapDefinition,
    private readonly worldMap: WorldMap,
    private readonly npcs: NpcDirector
  ) {
    this.war = (map.ambience ?? 'war') === 'war';
    this.nextShot = scene.time.now + 2500 + this.rng() * 3000;

    for (const source of worldMap.smokeSources) {
      const p = gridToWorld(source.x, source.y, this.scratch);
      const emitter = scene.add.particles(p.x, p.y - source.z, FxKeys.smoke, {
        lifespan: { min: 5200, max: 7600 },
        frequency: source.heavy ? 230 : 480,
        speedY: { min: -34, max: -18 },
        speedX: { min: this.windX * 0.4, max: this.windX * 1.3 },
        accelerationX: 3,
        scale: { start: source.heavy ? 0.7 : 0.45, end: source.heavy ? 3.4 : 2.2 },
        alpha: { start: source.heavy ? 0.5 : 0.32, end: 0 },
        rotate: { min: 0, max: 360 },
        tint: source.heavy ? [0x2e2826, 0x3c3431, 0x4a403c] : [0x8a8078, 0x9a8e84],
        maxAliveParticles: source.heavy ? 30 : 16
      });
      emitter.setDepth(DepthLayers.WorldOverlay - 30);
      const column: SmokeColumn = { emitter, x: p.x, y: p.y };
      if (source.heavy) {
        column.embers = scene.add.particles(p.x, p.y - source.z + 10, TextureKeys.spark, {
          lifespan: { min: 1200, max: 2400 },
          frequency: 300,
          speedY: { min: -80, max: -40 },
          speedX: { min: -10, max: 30 },
          scale: { start: 0.5, end: 0 },
          alpha: { start: 1, end: 0 },
          tint: [0xffa040, 0xff7030, 0xffd080],
          blendMode: Phaser.BlendModes.ADD,
          maxAliveParticles: 10
        });
        column.embers.setDepth(DepthLayers.WorldOverlay - 29);
      }
      this.smoke.push(column);
    }

    const camera = scene.cameras.main;
    if (this.war) {
      // Cendres qui tombent sur tout l'écran (émetteur qui suit la caméra).
      this.ash = scene.add.particles(0, 0, FxKeys.ash, {
        lifespan: 9000,
        frequency: 140,
        speedY: { min: 14, max: 34 },
        speedX: { min: 4, max: 22 },
        rotate: { min: 0, max: 360 },
        scale: { min: 0.5, max: 1.1 },
        alpha: { start: 0.75, end: 0 },
        tint: [0x6a625c, 0x8a7f76, 0xb06a3a],
        emitZone: { type: 'random', source: new Phaser.Geom.Rectangle(0, 0, camera.width, 40) } as Phaser.Types.GameObjects.Particles.EmitZoneData,
        maxAliveParticles: 70
      });
      this.ash.setDepth(DepthLayers.WorldOverlay + 5);
    } else {
      // Intérieur : poussière en suspension dans la lumière.
      this.dust = scene.add.particles(0, 0, FxKeys.dust, {
        lifespan: 6000,
        frequency: 380,
        speedY: { min: -6, max: 6 },
        speedX: { min: -5, max: 8 },
        scale: { min: 0.15, max: 0.35 },
        alpha: { start: 0.5, end: 0 },
        tint: 0xffe0b0,
        blendMode: Phaser.BlendModes.ADD,
        emitZone: { type: 'random', source: new Phaser.Geom.Rectangle(0, 0, camera.width, camera.height) } as Phaser.Types.GameObjects.Particles.EmitZoneData,
        maxAliveParticles: 24
      });
      this.dust.setDepth(DepthLayers.WorldOverlay + 5);
    }

    // Effets d'impact (réutilisés, déclenchés par `explode`).
    this.burstDust = scene.add.particles(0, 0, FxKeys.smoke, {
      emitting: false,
      lifespan: { min: 1600, max: 3200 },
      speed: { min: 30, max: 140 },
      angle: { min: 200, max: 340 },
      gravityY: 30,
      scale: { start: 0.8, end: 3 },
      alpha: { start: 0.65, end: 0 },
      tint: [0x8a7a68, 0x6a5e52, 0xa08c74]
    });
    this.burstDust.setDepth(DepthLayers.WorldOverlay - 28);
    this.burstSparks = scene.add.particles(0, 0, TextureKeys.spark, {
      emitting: false,
      lifespan: { min: 500, max: 1100 },
      speed: { min: 120, max: 320 },
      angle: { min: 200, max: 340 },
      gravityY: 380,
      scale: { start: 0.7, end: 0 },
      tint: [0xffc060, 0xff8030],
      blendMode: Phaser.BlendModes.ADD
    });
    this.burstSparks.setDepth(DepthLayers.WorldOverlay - 27);
  }

  update(time: number, deltaMs: number, playerX: number, playerY: number): void {
    this.playerX = playerX;
    this.playerY = playerY;
    const camera = this.scene.cameras.main;
    const view = camera.worldView;

    // Lumières : vacillement doux (seulement celles qui sont affichées).
    const t = time;
    for (const light of this.worldMap.lights) {
      if (!light.image.visible) continue;
      const f = light.flicker;
      const n = Math.sin(t * 0.011 + light.phase) * 0.6 + Math.sin(t * 0.027 + light.phase * 2.1) * 0.4;
      light.image.setAlpha(light.baseAlpha * (1 + f * 0.16 * n));
    }
    // Tissus, linge et fanions au vent.
    for (const item of this.worldMap.swaying) {
      if (!item.image.visible) continue;
      const gust = 0.6 + 0.4 * Math.sin(t * 0.0004 + item.phase * 0.3);
      item.image.x = item.baseX + Math.sin(t * 0.0021 + item.phase) * item.amount * 1.6 * gust;
    }

    // Particules : n'émettent que près de l'écran.
    this.cullTimer -= deltaMs;
    if (this.cullTimer <= 0) {
      this.cullTimer = 400;
      const margin = 500;
      for (const column of this.smoke) {
        const near = column.x > view.x - margin && column.x < view.right + margin && column.y > view.y - margin && column.y < view.bottom + margin * 2;
        if (column.emitter.emitting !== near) column.emitter.emitting = near;
        if (column.embers && column.embers.emitting !== near) column.embers.emitting = near;
      }
    }
    if (this.ash) {
      this.ash.setPosition(view.x - view.width * 0.15, view.y - 30);
      const zone = (this.ash.emitZones[0] as unknown as { source: Phaser.Geom.Rectangle } | undefined)?.source;
      if (zone) zone.width = view.width * 1.1;
    }
    if (this.dust) {
      this.dust.setPosition(view.x, view.y);
      const zone = (this.dust.emitZones[0] as unknown as { source: Phaser.Geom.Rectangle } | undefined)?.source;
      if (zone) {
        zone.width = view.width;
        zone.height = view.height;
      }
    }

    // Crépitement du feu selon la distance au foyer le plus proche.
    let fireProximity = 0;
    for (const fire of this.worldMap.fires) {
      const d = Math.hypot(fire.x - playerX, fire.y - playerY);
      fireProximity = Math.max(fireProximity, 1 - d / 7);
    }
    this.audio.updateFire(deltaMs, fireProximity);

    if (time >= this.nextShot) {
      this.shell(time, playerX, playerY);
    }
  }

  /** Un tir : le plus souvent lointain, parfois un impact dans le quartier déjà sinistré. */
  private shell(time: number, playerX: number, playerY: number): void {
    this.shotCount++;
    const salvo = this.rng() < 0.25;
    this.nextShot = time + (salvo ? 900 + this.rng() * 900 : 6500 + this.rng() * 9000);
    const front = this.map.frontPoints ?? [];
    const near = this.war && this.shotCount % 5 === 0;
    let gx: number;
    let gy: number;
    if (near || front.length === 0) {
      // Impact dans le périmètre interdit du quartier bombardé (rien de nouveau n'est détruit).
      gx = 4 + this.rng() * 14;
      gy = 3 + this.rng() * 9;
    } else {
      const point = front[Math.floor(this.rng() * front.length)];
      gx = point[0] + (this.rng() - 0.5) * 8;
      gy = point[1] + (this.rng() - 0.5) * 8;
    }
    const distance = Math.hypot(gx - playerX, gy - playerY);
    const intensity = near ? Math.max(0.65, 1 - distance / 45) : Math.max(0.15, 0.55 - distance / 120);
    this.explode(gx, gy, intensity, near, distance);
  }

  private explode(gx: number, gy: number, intensity: number, near: boolean, distance: number): void {
    const camera = this.scene.cameras.main;
    const p = gridToWorld(gx, gy, { x: 0, y: 0 });
    const view = camera.worldView;
    const screenX = Phaser.Math.Clamp((p.x - view.x) / Math.max(1, view.width), 0, 1);
    const soundDelay = Math.min(1400, 120 + distance * 22);

    if (this.war) {
      // Lueur sur place (visible si l'impact est dans le champ ou juste au-dessus).
      const glow = this.scene.add
        .image(p.x, p.y - 40, FxKeys.glow)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setTint(0xff9040)
        .setScale(near ? 5 : 9, near ? 3.5 : 5)
        .setAlpha(0)
        .setDepth(DepthLayers.WorldOverlay - 25);
      this.scene.tweens.chain({
        targets: glow,
        tweens: [
          { alpha: near ? 0.9 : 0.6, duration: 90, ease: 'Quad.easeOut' },
          { alpha: 0, duration: near ? 1400 : 1100, ease: 'Sine.easeIn' }
        ],
        onComplete: () => glow.destroy()
      });
      if (near) {
        this.burstDust.explode(14, p.x, p.y - 10);
        this.burstSparks.explode(18, p.x, p.y - 20);
      }
      eventBus.emit('war-flash', { intensity, screenX, near });
    }

    // Le son et le tremblement arrivent après la lueur.
    this.audio.boom(intensity, soundDelay);
    this.scene.time.delayedCall(soundDelay, () => {
      const shake = this.war ? 0.0011 + intensity * 0.0042 : 0.0008 + intensity * 0.0016;
      camera.shake(near ? 520 : 320, shake);
      this.npcs.onBlast(this.scene.time.now, gx, gy, intensity, this.playerX, this.playerY);
    });
  }

  destroy(): void {
    for (const column of this.smoke) {
      column.emitter.destroy();
      column.embers?.destroy();
    }
    this.ash?.destroy();
    this.dust?.destroy();
  }
}
