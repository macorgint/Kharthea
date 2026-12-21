/**
 * Tri d'affichage isométrique.
 *
 * Chaque objet fixe (bâtiment, arbre, caisse…) est un « occultant » avec une base au sol et une profondeur
 * fixe. Un personnage reçoit la profondeur de son point d'appui (gx + gy), corrigée contre les occultants
 * dont l'image le recouvre : s'il se trouve devant la base d'un objet, il est dessiné au-dessus, sinon
 * en dessous. Cela évite les erreurs classiques avec les grands bâtiments.
 */
export interface Occluder {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  depth: number;
  /** Rectangle de l'image dans le monde affiché. */
  left: number;
  top: number;
  right: number;
  bottom: number;
  /** Image à rendre semi-transparente quand elle masque l'héroïne (bâtiments, arbres). */
  fadeTarget?: { alpha: number; setAlpha(value: number): unknown };
}

const CELL = 4;
const QUERY_RADIUS = 7;
const EPSILON = 0.0005;

export class DepthSystem {
  private readonly occluders: Occluder[] = [];
  private readonly buckets = new Map<number, number[]>();

  add(occluder: Occluder): void {
    const index = this.occluders.length;
    this.occluders.push(occluder);
    for (let cy = Math.floor(occluder.minY / CELL); cy <= Math.floor(occluder.maxY / CELL); cy++) {
      for (let cx = Math.floor(occluder.minX / CELL); cx <= Math.floor(occluder.maxX / CELL); cx++) {
        const key = DepthSystem.key(cx, cy);
        let bucket = this.buckets.get(key);
        if (!bucket) {
          bucket = [];
          this.buckets.set(key, bucket);
        }
        bucket.push(index);
      }
    }
  }

  private static key(cx: number, cy: number): number {
    return (cy + 1024) * 4096 + (cx + 1024);
  }

  /**
   * Remplit `out` avec les occultants qui cachent le point (px, py) du monde affiché pour un personnage
   * situé derrière eux en (gx, gy). Renvoie leur nombre.
   */
  collectHiding(gx: number, gy: number, px: number, py: number, out: Occluder[]): number {
    out.length = 0;
    let count = 0;
    const x0 = Math.floor((gx - QUERY_RADIUS) / CELL);
    const x1 = Math.floor((gx + QUERY_RADIUS) / CELL);
    const y0 = Math.floor((gy - QUERY_RADIUS) / CELL);
    const y1 = Math.floor((gy + QUERY_RADIUS) / CELL);
    for (let cy = y0; cy <= y1; cy++) {
      for (let cx = x0; cx <= x1; cx++) {
        const bucket = this.buckets.get(DepthSystem.key(cx, cy));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const o = this.occluders[bucket[i]];
          if (!o.fadeTarget || px < o.left || px > o.right || py < o.top || py > o.bottom) continue;
          if (gx >= o.maxX || gy >= o.maxY) continue;
          if (out.indexOf(o) === -1) {
            out[count++] = o;
          }
        }
      }
    }
    return count;
  }

  /**
   * Profondeur d'un objet mobile situé en (gx, gy) dont l'image occupe le rectangle donné (monde affiché).
   */
  depthFor(gx: number, gy: number, left: number, top: number, right: number, bottom: number): number {
    let depth = gx + gy;
    let lowerBound = -Infinity;
    let upperBound = Infinity;
    const x0 = Math.floor((gx - QUERY_RADIUS) / CELL);
    const x1 = Math.floor((gx + QUERY_RADIUS) / CELL);
    const y0 = Math.floor((gy - QUERY_RADIUS) / CELL);
    const y1 = Math.floor((gy + QUERY_RADIUS) / CELL);
    for (let cy = y0; cy <= y1; cy++) {
      for (let cx = x0; cx <= x1; cx++) {
        const bucket = this.buckets.get(DepthSystem.key(cx, cy));
        if (!bucket) {
          continue;
        }
        for (let i = 0; i < bucket.length; i++) {
          const o = this.occluders[bucket[i]];
          if (o.right < left || o.left > right || o.bottom < top || o.top > bottom) {
            continue;
          }
          const inFront = gx >= o.maxX || gy >= o.maxY;
          if (inFront) {
            lowerBound = Math.max(lowerBound, o.depth + EPSILON);
          } else {
            upperBound = Math.min(upperBound, o.depth - EPSILON);
          }
        }
      }
    }
    if (depth < lowerBound) {
      depth = lowerBound;
    }
    if (depth > upperBound) {
      depth = upperBound;
    }
    return depth;
  }
}
