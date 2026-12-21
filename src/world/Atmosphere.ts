import Phaser from 'phaser';
import { DepthLayers } from '../core/config';
import { gridToWorld } from '../core/iso';
import { TextureKeys } from '../art/ArtRegistry';

/**
 * Ambiance du quartier : colonnes de fumée au-dessus des ruines et braises qui s'envolent.
 * Le nombre de particules reste faible pour préserver les performances mobiles.
 */
export class Atmosphere {
  private readonly emitters: Phaser.GameObjects.Particles.ParticleEmitter[] = [];

  constructor(scene: Phaser.Scene, smokePoints: { x: number; y: number }[]) {
    for (const point of smokePoints) {
      const world = gridToWorld(point.x, point.y, { x: 0, y: 0 });
      const smoke = scene.add.particles(world.x, world.y - 40, TextureKeys.puff, {
        lifespan: { min: 4200, max: 6200 },
        frequency: 260,
        quantity: 1,
        speedY: { min: -38, max: -22 },
        speedX: { min: 4, max: 18 },
        scale: { start: 0.9, end: 3.2 },
        alpha: { start: 0.34, end: 0 },
        rotate: { min: 0, max: 360 },
        tint: [0x3a3433, 0x4d4544, 0x2c2726],
        maxAliveParticles: 26
      });
      smoke.setDepth(DepthLayers.WorldOverlay);
      this.emitters.push(smoke);

      const embers = scene.add.particles(world.x, world.y - 20, TextureKeys.spark, {
        lifespan: { min: 1400, max: 2600 },
        frequency: 380,
        speedY: { min: -70, max: -35 },
        speedX: { min: -20, max: 25 },
        scale: { start: 0.55, end: 0 },
        alpha: { start: 1, end: 0 },
        tint: [0xffa040, 0xff7030, 0xffd080],
        blendMode: Phaser.BlendModes.ADD,
        maxAliveParticles: 10
      });
      embers.setDepth(DepthLayers.WorldOverlay + 1);
      this.emitters.push(embers);
    }
  }

  destroy(): void {
    this.emitters.forEach((emitter) => emitter.destroy());
    this.emitters.length = 0;
  }
}
