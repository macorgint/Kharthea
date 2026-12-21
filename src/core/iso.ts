import { TILE_H, TILE_W } from './config';

/**
 * Mathématiques isométriques.
 *
 * Le monde logique est une grille (gx, gy) exprimée en tuiles : la tuile (i, j) couvre [i, i+1] × [j, j+1].
 * Le monde affiché (pixels monde) place le point de grille (0, 0) en (0, 0) :
 *   x = (gx - gy) * TILE_W / 2
 *   y = (gx + gy) * TILE_H / 2
 *
 * Toutes les fonctions écrivent dans un objet de sortie pour éviter les allocations à chaque image.
 */

export interface Vec2 {
  x: number;
  y: number;
}

const HALF_W = TILE_W / 2;
const HALF_H = TILE_H / 2;

export function gridToWorld(gx: number, gy: number, out: Vec2): Vec2 {
  out.x = (gx - gy) * HALF_W;
  out.y = (gx + gy) * HALF_H;
  return out;
}

export function worldToGrid(wx: number, wy: number, out: Vec2): Vec2 {
  const a = wx / HALF_W;
  const b = wy / HALF_H;
  out.x = (a + b) / 2;
  out.y = (b - a) / 2;
  return out;
}

/** Profondeur de tri d'un point au sol : plus un point est « devant », plus sa valeur est grande. */
export function depthOf(gx: number, gy: number): number {
  return gx + gy;
}
