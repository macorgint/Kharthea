import type { ElevationDefinition, GridRect } from './types';

/** Boîte de collision [minX, minY, maxX, maxY] en tuiles. */
export type EdgeBox = [number, number, number, number];

const WALL = 0.1;

/**
 * Terrasses praticables (V2) : hauteur du sol sous un point et murets invisibles qui empêchent de
 * monter ou de descendre ailleurs que par les escaliers.
 */
export class ElevationMap {
  constructor(private readonly levels: ElevationDefinition[]) {}

  get isEmpty(): boolean {
    return this.levels.length === 0;
  }

  /** Hauteur (pixels monde) du sol au point de grille donné. */
  heightAt(gx: number, gy: number): number {
    for (let i = 0; i < this.levels.length; i++) {
      const level = this.levels[i];
      if (inside(level.rect, gx, gy)) return level.z;
      for (let s = 0; s < level.stairs.length; s++) {
        const stair = level.stairs[s];
        if (!inside(stair.rect, gx, gy)) continue;
        const [sx, sy, sw, sh] = stair.rect;
        let t = 0;
        switch (stair.dir) {
          case 'x+':
            t = (gx - sx) / sw;
            break;
          case 'x-':
            t = (sx + sw - gx) / sw;
            break;
          case 'y+':
            t = (gy - sy) / sh;
            break;
          default:
            t = (sy + sh - gy) / sh;
        }
        return level.z * Math.min(1, Math.max(0, t));
      }
    }
    return 0;
  }

  /** Murets : bords des terrasses (sauf aux escaliers) et côtés des escaliers. */
  edgeBoxes(): EdgeBox[] {
    const boxes: EdgeBox[] = [];
    for (const level of this.levels) {
      const [x, y, w, h] = level.rect;
      // Chaque côté : liste des ouvertures [début, fin] le long du côté.
      const sides: { fixed: number; from: number; to: number; axis: 'x' | 'y'; gaps: [number, number][] }[] = [
        { fixed: y, from: x, to: x + w, axis: 'x', gaps: [] },
        { fixed: y + h, from: x, to: x + w, axis: 'x', gaps: [] },
        { fixed: x, from: y, to: y + h, axis: 'y', gaps: [] },
        { fixed: x + w, from: y, to: y + h, axis: 'y', gaps: [] }
      ];
      for (const stair of level.stairs) {
        const [sx, sy, sw, sh] = stair.rect;
        if (stair.dir === 'y+') sides[0].gaps.push([sx, sx + sw]);
        if (stair.dir === 'y-') sides[1].gaps.push([sx, sx + sw]);
        if (stair.dir === 'x+') sides[2].gaps.push([sy, sy + sh]);
        if (stair.dir === 'x-') sides[3].gaps.push([sy, sy + sh]);
        // Côtés de l'escalier (parallèles à la montée).
        if (stair.dir === 'y+' || stair.dir === 'y-') {
          boxes.push([sx - WALL / 2, sy, sx + WALL / 2, sy + sh], [sx + sw - WALL / 2, sy, sx + sw + WALL / 2, sy + sh]);
        } else {
          boxes.push([sx, sy - WALL / 2, sx + sw, sy + WALL / 2], [sx, sy + sh - WALL / 2, sx + sw, sy + sh + WALL / 2]);
        }
      }
      for (const side of sides) {
        side.gaps.sort((a, b) => a[0] - b[0]);
        let cursor = side.from;
        const segments: [number, number][] = [];
        for (const [g0, g1] of side.gaps) {
          if (g0 > cursor) segments.push([cursor, g0]);
          cursor = Math.max(cursor, g1);
        }
        if (cursor < side.to) segments.push([cursor, side.to]);
        for (const [a, b] of segments) {
          if (side.axis === 'x') boxes.push([a, side.fixed - WALL / 2, b, side.fixed + WALL / 2]);
          else boxes.push([side.fixed - WALL / 2, a, side.fixed + WALL / 2, b]);
        }
      }
    }
    return boxes;
  }
}

function inside(rect: GridRect, gx: number, gy: number): boolean {
  return gx >= rect[0] && gx < rect[0] + rect[2] && gy >= rect[1] && gy < rect[1] + rect[3];
}
