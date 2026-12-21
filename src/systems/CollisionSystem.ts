import type { Vec2 } from '../core/iso';

/** Boîte de collision alignée sur la grille isométrique (en tuiles). */
export interface CollisionBox {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
}

const CELL = 4;

/**
 * Collisions des personnages (cercles) contre les obstacles (boîtes) et les limites de la carte.
 * Les calculs se font dans l'espace de la grille : l'emprise réelle d'un obstacle ne dépend pas de la
 * taille de son image.
 *
 * Les boîtes sont rangées dans une grille de cellules pour ne tester que les obstacles proches.
 */
export class CollisionSystem {
  private readonly boxes: CollisionBox[] = [];
  private readonly buckets = new Map<number, number[]>();
  private stamps = new Uint32Array(64);
  private stamp = 0;
  /** Tableau réutilisé pour les requêtes de proximité (aucune allocation par image). */
  private readonly nearby: number[] = [];
  private bounds: CollisionBox = { minX: 0, minY: 0, maxX: 1, maxY: 1 };

  setBounds(minX: number, minY: number, maxX: number, maxY: number): void {
    this.bounds = { minX, minY, maxX, maxY };
  }

  addBox(minX: number, minY: number, maxX: number, maxY: number): number {
    const index = this.boxes.length;
    this.boxes.push({ minX, minY, maxX, maxY });
    if (this.stamps.length < this.boxes.length) {
      const grown = new Uint32Array(this.stamps.length * 2);
      grown.set(this.stamps);
      this.stamps = grown;
    }
    for (let cy = Math.floor(minY / CELL); cy <= Math.floor(maxY / CELL); cy++) {
      for (let cx = Math.floor(minX / CELL); cx <= Math.floor(maxX / CELL); cx++) {
        const key = CollisionSystem.key(cx, cy);
        let bucket = this.buckets.get(key);
        if (!bucket) {
          bucket = [];
          this.buckets.set(key, bucket);
        }
        bucket.push(index);
      }
    }
    return index;
  }

  get boxCount(): number {
    return this.boxes.length;
  }

  private static key(cx: number, cy: number): number {
    return (cy + 1024) * 4096 + (cx + 1024);
  }

  /** Vrai si un cercle à cette position chevauche un obstacle ou sort des limites. */
  isBlocked(x: number, y: number, radius: number): boolean {
    const b = this.bounds;
    if (x - radius < b.minX || y - radius < b.minY || x + radius > b.maxX || y + radius > b.maxY) {
      return true;
    }
    const count = this.gather(x, y, radius);
    for (let i = 0; i < count; i++) {
      const box = this.boxes[this.nearby[i]];
      const dx = x - Math.max(box.minX, Math.min(x, box.maxX));
      const dy = y - Math.max(box.minY, Math.min(y, box.maxY));
      if (dx * dx + dy * dy < radius * radius) {
        return true;
      }
    }
    return false;
  }

  /**
   * Déplace un cercle de (x, y) de (dx, dy) en glissant le long des obstacles.
   * Le résultat est écrit dans `out`.
   */
  move(x: number, y: number, dx: number, dy: number, radius: number, out: Vec2): Vec2 {
    const distance = Math.sqrt(dx * dx + dy * dy);
    const steps = Math.max(1, Math.ceil(distance / (radius * 0.5)));
    const sx = dx / steps;
    const sy = dy / steps;
    let px = x;
    let py = y;
    for (let i = 0; i < steps; i++) {
      px += sx;
      py += sy;
      out.x = px;
      out.y = py;
      this.resolve(out, radius);
      px = out.x;
      py = out.y;
    }
    out.x = px;
    out.y = py;
    return out;
  }

  private resolve(p: Vec2, radius: number): void {
    for (let iteration = 0; iteration < 2; iteration++) {
      const count = this.gather(p.x, p.y, radius);
      for (let n = 0; n < count; n++) {
        const box = this.boxes[this.nearby[n]];
        const cx = Math.max(box.minX, Math.min(p.x, box.maxX));
        const cy = Math.max(box.minY, Math.min(p.y, box.maxY));
        const dx = p.x - cx;
        const dy = p.y - cy;
        const d2 = dx * dx + dy * dy;
        if (d2 >= radius * radius) {
          continue;
        }
        if (d2 > 1e-10) {
          const d = Math.sqrt(d2);
          const push = (radius - d) / d;
          p.x += dx * push;
          p.y += dy * push;
          continue;
        }
        // Centre à l'intérieur de la boîte : sortie par le côté le plus proche.
        const left = p.x - box.minX;
        const right = box.maxX - p.x;
        const top = p.y - box.minY;
        const bottom = box.maxY - p.y;
        const min = Math.min(left, right, top, bottom);
        if (min === left) p.x = box.minX - radius;
        else if (min === right) p.x = box.maxX + radius;
        else if (min === top) p.y = box.minY - radius;
        else p.y = box.maxY + radius;
      }
    }
    const b = this.bounds;
    p.x = Math.max(b.minX + radius, Math.min(b.maxX - radius, p.x));
    p.y = Math.max(b.minY + radius, Math.min(b.maxY - radius, p.y));
  }

  /** Remplit `nearby` avec les indices des boîtes proches (sans doublon) et renvoie leur nombre. */
  private gather(x: number, y: number, radius: number): number {
    let count = 0;
    this.stamp = (this.stamp + 1) >>> 0;
    if (this.stamp === 0) {
      this.stamps.fill(0);
      this.stamp = 1;
    }
    const x0 = Math.floor((x - radius) / CELL);
    const x1 = Math.floor((x + radius) / CELL);
    const y0 = Math.floor((y - radius) / CELL);
    const y1 = Math.floor((y + radius) / CELL);
    for (let cy = y0; cy <= y1; cy++) {
      for (let cx = x0; cx <= x1; cx++) {
        const bucket = this.buckets.get(CollisionSystem.key(cx, cy));
        if (!bucket) {
          continue;
        }
        for (let i = 0; i < bucket.length; i++) {
          const index = bucket[i];
          if (this.stamps[index] === this.stamp) {
            continue;
          }
          this.stamps[index] = this.stamp;
          this.nearby[count++] = index;
        }
      }
    }
    return count;
  }
}
