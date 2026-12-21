import { GameplayConfig } from '../core/config';
import { worldToGrid, type Vec2 } from '../core/iso';
import { directionFromVector, type Direction } from '../core/directions';
import type { CollisionSystem } from './CollisionSystem';

export interface MovementResult {
  moving: boolean;
  facing: Direction | null;
}

/**
 * Convertit une intention de déplacement (vecteur écran issu du joystick ou du clavier) en déplacement
 * dans la grille, puis applique les collisions.
 *
 * Le joueur se déplace dans le repère de l'écran (haut = haut de l'écran), ce qui est plus naturel au
 * toucher sur une vue isométrique.
 */
export class MovementSystem {
  private readonly scratchGrid: Vec2 = { x: 0, y: 0 };
  private readonly scratchOut: Vec2 = { x: 0, y: 0 };
  private readonly result: MovementResult = { moving: false, facing: null };

  constructor(private readonly collisions: CollisionSystem) {}

  /**
   * @param position position actuelle (modifiée sur place)
   * @param inputX composante horizontale de l'intention (-1 à 1)
   * @param inputY composante verticale de l'intention (-1 à 1, vers le bas positif)
   * @param speed vitesse en pixels monde par seconde
   * @param deltaMs durée de l'image
   */
  step(position: Vec2, inputX: number, inputY: number, speed: number, deltaMs: number): MovementResult {
    const result = this.result;
    const magnitude = Math.min(1, Math.sqrt(inputX * inputX + inputY * inputY));
    if (magnitude < 0.08) {
      result.moving = false;
      result.facing = null;
      return result;
    }
    const seconds = Math.min(deltaMs, 50) / 1000;
    const nx = inputX / Math.max(magnitude, 1e-6);
    const ny = inputY / Math.max(magnitude, 1e-6);
    const distance = speed * magnitude * seconds;
    const screenDx = nx * distance;
    const screenDy = ny * distance * GameplayConfig.verticalSpeedFactor;
    const grid = worldToGrid(screenDx, screenDy, this.scratchGrid);
    const out = this.collisions.move(position.x, position.y, grid.x, grid.y, GameplayConfig.characterRadius, this.scratchOut);
    position.x = out.x;
    position.y = out.y;
    result.moving = true;
    result.facing = directionFromVector(nx, ny);
    return result;
  }
}
