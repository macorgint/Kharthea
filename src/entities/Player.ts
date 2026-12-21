import type Phaser from 'phaser';
import { GameplayConfig } from '../core/config';
import type { Direction } from '../core/directions';
import { Character } from './Character';
import type { MovementSystem } from '../systems/MovementSystem';
import type { DepthSystem } from '../systems/DepthSystem';

/** L'héroïne contrôlée par le joueur. */
export class Player extends Character {
  speed: number = GameplayConfig.playerSpeed;

  constructor(scene: Phaser.Scene, gx: number, gy: number, facing: Direction) {
    super(scene, 'heroine', gx, gy, facing);
  }

  update(inputX: number, inputY: number, deltaMs: number, movement: MovementSystem, depth: DepthSystem): void {
    const result = movement.step(this.position, inputX, inputY, this.speed, deltaMs);
    if (result.facing) {
      this.setFacing(result.facing);
    }
    this.setMoving(result.moving);
    this.syncSprite(depth);
  }

  stop(depth: DepthSystem): void {
    this.setMoving(false);
    this.syncSprite(depth);
  }
}
