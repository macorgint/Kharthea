import type Phaser from 'phaser';
import { directionFromVector, type Direction } from '../core/directions';
import { gridToWorld, type Vec2 } from '../core/iso';
import type { NpcPlacement } from '../world/types';
import { Character } from './Character';

/** Personnage non joueur : se tourne vers l'héroïne quand on lui parle. */
export class Npc extends Character {
  readonly definition: NpcPlacement;
  private readonly restFacing: Direction;
  private readonly scratchA: Vec2 = { x: 0, y: 0 };
  private readonly scratchB: Vec2 = { x: 0, y: 0 };

  constructor(scene: Phaser.Scene, definition: NpcPlacement) {
    super(scene, definition.character, definition.x, definition.y, definition.facing);
    this.definition = definition;
    this.restFacing = definition.facing;
  }

  /** Se tourne vers un point de la grille. */
  faceTowards(gx: number, gy: number): void {
    const self = gridToWorld(this.position.x, this.position.y, this.scratchA);
    const target = gridToWorld(gx, gy, this.scratchB);
    const dx = target.x - self.x;
    const dy = target.y - self.y;
    if (dx * dx + dy * dy > 1) {
      this.setFacing(directionFromVector(dx, dy));
    }
  }

  resetFacing(): void {
    this.setFacing(this.restFacing);
  }
}
