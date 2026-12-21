import type Phaser from 'phaser';
import { gridToWorld, type Vec2 } from '../core/iso';
import { ANIMAL_FRAME, ANIMAL_TEXTURE_SCALE, type AnimalKind } from '../art/animalArt';
import type { DepthSystem } from '../systems/DepthSystem';
import type { AnimalPlacement } from '../world/types';

const SPEEDS: Record<AnimalKind, number> = { dog: 1.6, cat: 1.1, chicken: 0.7, goat: 0.6, donkey: 0.45 };

/** Animal qui erre dans une petite zone (chien, chat, poules, chèvre, âne). Dessiné de profil. */
export class Animal {
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly position: Vec2;
  private readonly target: Vec2 = { x: 0, y: 0 };
  private walking = false;
  private timer: number;
  private speedFactor = 1;
  private readonly scratch: Vec2 = { x: 0, y: 0 };
  dirty = true;

  constructor(
    scene: Phaser.Scene,
    readonly definition: AnimalPlacement,
    private readonly random: () => number
  ) {
    this.position = { x: definition.x, y: definition.y };
    const key = `animal-${definition.kind}`;
    this.sprite = scene.add.sprite(0, 0, key);
    this.sprite.setOrigin(ANIMAL_FRAME.footX / ANIMAL_FRAME.width, ANIMAL_FRAME.footY / ANIMAL_FRAME.height);
    this.sprite.setScale(1 / ANIMAL_TEXTURE_SCALE);
    this.sprite.play({ key: `${key}:idle`, startFrame: Math.floor(random() * 2) });
    this.sprite.setFlipX(random() < 0.5);
    this.timer = 400 + random() * 3000;
  }

  /** Une explosion fait détaler l'animal. */
  startle(): void {
    this.timer = 0;
    this.speedFactor = 2.6;
  }

  update(deltaMs: number): void {
    if (this.walking) {
      const dx = this.target.x - this.position.x;
      const dy = this.target.y - this.position.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const step = (SPEEDS[this.definition.kind] * this.speedFactor * Math.min(deltaMs, 60)) / 1000;
      if (dist <= step) {
        this.walking = false;
        this.speedFactor = 1;
        this.sprite.play(`animal-${this.definition.kind}:idle`);
        this.timer = 1200 + this.random() * 4200;
      } else {
        this.position.x += (dx / dist) * step;
        this.position.y += (dy / dist) * step;
      }
      this.dirty = true;
      return;
    }
    this.timer -= deltaMs;
    if (this.timer > 0) return;
    const [rx, ry, rw, rh] = this.definition.rect;
    this.target.x = rx + this.random() * rw;
    this.target.y = ry + this.random() * rh;
    const dx = this.target.x - this.position.x;
    const dy = this.target.y - this.position.y;
    // Profil : regarde à droite de l'écran si le déplacement va vers la droite.
    this.sprite.setFlipX(dx - dy < 0);
    this.walking = true;
    this.sprite.play(`animal-${this.definition.kind}:walk`);
  }

  sync(depth: DepthSystem): void {
    const world = gridToWorld(this.position.x, this.position.y, this.scratch);
    this.sprite.setPosition(world.x, world.y);
    const halfWidth = this.sprite.displayWidth * 0.3;
    const top = world.y - this.sprite.displayHeight * this.sprite.originY;
    this.sprite.setDepth(depth.depthFor(this.position.x, this.position.y, world.x - halfWidth, top, world.x + halfWidth, world.y));
    this.dirty = false;
  }
}
