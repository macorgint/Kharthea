import Phaser from 'phaser';
import { directionFromVector } from '../core/directions';
import { gridToWorld, type Vec2 } from '../core/iso';
import { ArtRegistry } from '../art/ArtRegistry';
import type { DepthSystem } from '../systems/DepthSystem';
import type { ConvoyDefinition } from '../world/types';
import { Character } from './Character';

/**
 * Convoi de ravitaillement : une charrette tirée à bras, escortée, qui parcourt son itinéraire en
 * aller-retour avec une pause à chaque extrémité.
 */
export class Convoy {
  readonly cart: Phaser.GameObjects.Image;
  readonly escort: Character[] = [];
  readonly position: Vec2;
  private index = 0;
  private step = 1;
  private timer = 3000;
  private heading: Vec2 = { x: 0, y: -1 };
  private readonly trail: Vec2[] = [];
  private readonly scratch: Vec2 = { x: 0, y: 0 };
  private readonly originX: number;
  private readonly originY: number;
  /** Arrêt momentané (explosion proche). */
  holdUntil = 0;

  constructor(
    scene: Phaser.Scene,
    readonly definition: ConvoyDefinition
  ) {
    const [x, y] = definition.points[0];
    this.position = { x, y };
    const art = ArtRegistry.getObject(definition.cart);
    this.cart = scene.add.image(0, 0, art ? art.textureKey : '__MISSING');
    this.originX = art ? art.originX : 0.5;
    this.originY = art ? art.originY : 1;
    this.cart.setOrigin(this.originX, this.originY);
    definition.escort.forEach((id, i) => {
      this.escort.push(new Character(scene, id, x, y + 0.8 * (i + 1), 'n'));
    });
    for (let i = 0; i < 40; i++) this.trail.push({ x, y });
  }

  update(deltaMs: number, now: number): void {
    const points = this.definition.points;
    let moving = false;
    if (now < this.holdUntil) {
      // immobile
    } else if (this.timer > 0) {
      this.timer -= deltaMs;
    } else {
      const [tx, ty] = points[this.index];
      const dx = tx - this.position.x;
      const dy = ty - this.position.y;
      const dist = Math.sqrt(dx * dx + dy * dy);
      const stepLen = (this.definition.speed * Math.min(deltaMs, 60)) / 1000;
      if (dist <= stepLen) {
        this.position.x = tx;
        this.position.y = ty;
        let next = this.index + this.step;
        if (next >= points.length || next < 0) {
          this.step = -this.step;
          next = this.index + this.step;
          this.timer = this.definition.pause;
        }
        this.index = next;
      } else {
        this.position.x += (dx / dist) * stepLen;
        this.position.y += (dy / dist) * stepLen;
        this.heading.x = dx / dist;
        this.heading.y = dy / dist;
        moving = true;
      }
    }
    if (moving) {
      const last = this.trail[0];
      if ((last.x - this.position.x) ** 2 + (last.y - this.position.y) ** 2 > 0.0036) {
        const recycled = this.trail.pop() as Vec2;
        recycled.x = this.position.x;
        recycled.y = this.position.y;
        this.trail.unshift(recycled);
      }
    }
    // Escorte : marche dans les traces de la charrette, à distance.
    this.escort.forEach((member, i) => {
      const p = this.trail[Math.min(this.trail.length - 1, 22 + i * 12)];
      const dx = p.x - member.position.x;
      const dy = p.y - member.position.y;
      const d = Math.sqrt(dx * dx + dy * dy);
      if (d > 0.04) {
        const s = Math.min(d, ((this.definition.speed * 1.4) * Math.min(deltaMs, 60)) / 1000 + Math.max(0, d - 0.6) * 0.1);
        member.position.x += (dx / d) * s;
        member.position.y += (dy / d) * s;
        member.setFacing(directionFromVector(dx - dy, (dx + dy) * 0.5));
        member.setMoving(true);
      } else {
        member.setMoving(false);
      }
    });
  }

  sync(depth: DepthSystem): void {
    const world = gridToWorld(this.position.x, this.position.y, this.scratch);
    // La charrette est dessinée le long de l'axe x ; elle est retournée quand elle roule le long de y.
    const alongY = Math.abs(this.heading.y) > Math.abs(this.heading.x);
    this.cart.setFlipX(alongY);
    this.cart.setOrigin(alongY ? 1 - this.originX : this.originX, this.originY);
    // L'image a son ancre au coin supérieur de l'emprise (2×1) : on la centre sur la position.
    const offset = gridToWorld(alongY ? -0.5 : -1, alongY ? -1 : -0.5, { x: 0, y: 0 });
    this.cart.setPosition(world.x + offset.x, world.y + offset.y);
    const b = this.cart.getBounds();
    this.cart.setDepth(depth.depthFor(this.position.x, this.position.y, b.left, b.top, b.right, b.bottom));
    for (const member of this.escort) member.syncSprite(depth);
  }

  setVisible(visible: boolean): void {
    this.cart.setVisible(visible);
    for (const member of this.escort) member.sprite.setVisible(visible);
  }
}
