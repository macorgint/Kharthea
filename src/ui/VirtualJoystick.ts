import Phaser from 'phaser';
import type { VirtualInput } from '../systems/VirtualInput';

export interface JoystickLayout {
  /** Position de repos du joystick (pixels du canvas). */
  restX: number;
  restY: number;
  radius: number;
  /** Zone d'activation (partie gauche de l'écran). */
  zone: Phaser.Geom.Rectangle;
  floating: boolean;
}

/**
 * Joystick virtuel multitouche. En mode flottant, il apparaît sous le doigt dans la moitié gauche de
 * l'écran ; en mode fixe, il faut toucher sa base. Écrit un vecteur normalisé dans `VirtualInput`.
 */
export class VirtualJoystick {
  private readonly base: Phaser.GameObjects.Graphics;
  private readonly knob: Phaser.GameObjects.Graphics;
  private pointerId: number | null = null;
  private layout: JoystickLayout;
  private centerX = 0;
  private centerY = 0;
  private enabled = true;

  constructor(scene: Phaser.Scene, private readonly output: VirtualInput, layout: JoystickLayout) {
    this.layout = layout;
    this.base = scene.add.graphics().setDepth(10);
    this.knob = scene.add.graphics().setDepth(11);
    this.applyLayout(layout);

    scene.input.on(Phaser.Input.Events.POINTER_DOWN, this.onDown, this);
    scene.input.on(Phaser.Input.Events.POINTER_MOVE, this.onMove, this);
    scene.input.on(Phaser.Input.Events.POINTER_UP, this.onUp, this);
    scene.input.on(Phaser.Input.Events.POINTER_UP_OUTSIDE, this.onUp, this);
    scene.input.on(Phaser.Input.Events.GAME_OUT, this.release, this);
    scene.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      scene.input.off(Phaser.Input.Events.POINTER_DOWN, this.onDown, this);
      scene.input.off(Phaser.Input.Events.POINTER_MOVE, this.onMove, this);
      scene.input.off(Phaser.Input.Events.POINTER_UP, this.onUp, this);
      scene.input.off(Phaser.Input.Events.POINTER_UP_OUTSIDE, this.onUp, this);
      scene.input.off(Phaser.Input.Events.GAME_OUT, this.release, this);
      this.output.clear();
    });
  }

  applyLayout(layout: JoystickLayout): void {
    this.layout = layout;
    const r = layout.radius;
    this.base.clear();
    this.base.fillStyle(0x000000, 0.28);
    this.base.fillCircle(0, 0, r);
    this.base.lineStyle(Math.max(2, r * 0.05), 0xf0c46a, 0.6);
    this.base.strokeCircle(0, 0, r);
    this.base.lineStyle(Math.max(1, r * 0.025), 0xf0c46a, 0.25);
    this.base.strokeCircle(0, 0, r * 0.62);
    // Repères des huit directions.
    this.base.fillStyle(0xf3d9a4, 0.5);
    for (let i = 0; i < 8; i++) {
      const a = (Math.PI / 4) * i;
      this.base.fillCircle(Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82, r * (i % 2 === 0 ? 0.045 : 0.03));
    }
    this.knob.clear();
    this.knob.fillStyle(0x000000, 0.35);
    this.knob.fillCircle(0, r * 0.05, r * 0.44);
    this.knob.fillStyle(0x2f6f73, 0.92);
    this.knob.fillCircle(0, 0, r * 0.42);
    this.knob.fillStyle(0xffffff, 0.16);
    this.knob.fillCircle(-r * 0.1, -r * 0.12, r * 0.24);
    this.knob.lineStyle(Math.max(2, r * 0.05), 0xf0c46a, 0.95);
    this.knob.strokeCircle(0, 0, r * 0.42);
    if (this.pointerId === null) {
      this.moveTo(layout.restX, layout.restY);
      this.knob.setPosition(layout.restX, layout.restY);
    }
    this.updateAlpha();
  }

  setEnabled(enabled: boolean): void {
    this.enabled = enabled;
    if (!enabled) {
      this.release();
    }
    this.base.setVisible(enabled);
    this.knob.setVisible(enabled);
  }

  get isActive(): boolean {
    return this.pointerId !== null;
  }

  private moveTo(x: number, y: number): void {
    this.centerX = x;
    this.centerY = y;
    this.base.setPosition(x, y);
  }

  private updateAlpha(): void {
    const active = this.pointerId !== null;
    this.base.setAlpha(active ? 1 : 0.55);
    this.knob.setAlpha(active ? 1 : 0.7);
  }

  private onDown(pointer: Phaser.Input.Pointer, currentlyOver: Phaser.GameObjects.GameObject[]): void {
    if (!this.enabled || this.pointerId !== null || currentlyOver.length > 0) {
      return;
    }
    const { zone, floating, restX, restY, radius } = this.layout;
    if (!zone.contains(pointer.x, pointer.y)) {
      return;
    }
    if (floating) {
      // Garde la base entièrement à l'écran.
      const x = Phaser.Math.Clamp(pointer.x, zone.left + radius, zone.right - radius);
      const y = Phaser.Math.Clamp(pointer.y, zone.top + radius, zone.bottom - radius);
      this.moveTo(x, y);
    } else if (Phaser.Math.Distance.Between(pointer.x, pointer.y, restX, restY) > radius * 1.6) {
      return;
    }
    this.pointerId = pointer.id;
    this.updateAlpha();
    this.onMove(pointer);
  }

  private onMove(pointer: Phaser.Input.Pointer): void {
    if (pointer.id !== this.pointerId) {
      return;
    }
    const r = this.layout.radius;
    let dx = pointer.x - this.centerX;
    let dy = pointer.y - this.centerY;
    const distance = Math.sqrt(dx * dx + dy * dy);
    if (distance > r) {
      dx = (dx / distance) * r;
      dy = (dy / distance) * r;
    }
    this.knob.setPosition(this.centerX + dx, this.centerY + dy);
    const strength = Math.min(1, distance / r);
    const deadZone = 0.18;
    if (strength < deadZone) {
      this.output.setMove(0, 0);
      return;
    }
    // Courbe de réponse : petite inclinaison = marche lente, inclinaison franche = vitesse maximale.
    const scaled = Math.min(1, (strength - deadZone) / (0.75 - deadZone));
    const nx = dx / (distance || 1);
    const ny = dy / (distance || 1);
    this.output.setMove(nx * scaled, ny * scaled);
  }

  private onUp(pointer: Phaser.Input.Pointer): void {
    if (pointer.id === this.pointerId) {
      this.release();
    }
  }

  release(): void {
    this.pointerId = null;
    this.output.clear();
    this.moveTo(this.layout.restX, this.layout.restY);
    this.knob.setPosition(this.layout.restX, this.layout.restY);
    this.updateAlpha();
  }
}
