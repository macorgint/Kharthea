import Phaser from 'phaser';
import type { VirtualInput } from './VirtualInput';

/**
 * Fusionne les commandes clavier (ordinateur) et le joystick tactile en un vecteur de déplacement unique.
 * Claviers QWERTY et AZERTY : flèches, WASD et ZQSD.
 */
export class InputController {
  readonly move = { x: 0, y: 0 };
  private readonly keys: Record<'up' | 'down' | 'left' | 'right' | 'w' | 'z' | 'a' | 'q' | 's' | 'd', Phaser.Input.Keyboard.Key> | null;

  constructor(scene: Phaser.Scene, private readonly virtual: VirtualInput) {
    const keyboard = scene.input.keyboard;
    const K = Phaser.Input.Keyboard.KeyCodes;
    this.keys = keyboard
      ? {
          up: keyboard.addKey(K.UP),
          down: keyboard.addKey(K.DOWN),
          left: keyboard.addKey(K.LEFT),
          right: keyboard.addKey(K.RIGHT),
          w: keyboard.addKey(K.W),
          z: keyboard.addKey(K.Z),
          a: keyboard.addKey(K.A),
          q: keyboard.addKey(K.Q),
          s: keyboard.addKey(K.S),
          d: keyboard.addKey(K.D)
        }
      : null;
  }

  update(): { x: number; y: number } {
    let x = 0;
    let y = 0;
    const k = this.keys;
    if (k) {
      if (k.left.isDown || k.a.isDown || k.q.isDown) x -= 1;
      if (k.right.isDown || k.d.isDown) x += 1;
      if (k.up.isDown || k.w.isDown || k.z.isDown) y -= 1;
      if (k.down.isDown || k.s.isDown) y += 1;
    }
    if (x !== 0 || y !== 0) {
      const length = Math.sqrt(x * x + y * y);
      this.move.x = x / length;
      this.move.y = y / length;
    } else {
      this.move.x = this.virtual.moveX;
      this.move.y = this.virtual.moveY;
    }
    return this.move;
  }

  reset(): void {
    if (this.keys) {
      for (const key of Object.values(this.keys)) {
        key.reset();
      }
    }
  }
}
