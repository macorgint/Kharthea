import type { DepthSystem, Occluder } from './DepthSystem';

const HIDDEN_ALPHA = 0.42;
const FADE_PER_SECOND = 4;

/**
 * Rend semi-transparents les bâtiments et arbres qui masquent l'héroïne, pour qu'elle reste visible
 * quand elle passe derrière.
 */
export class OcclusionFader {
  private readonly hiding: Occluder[] = [];
  private readonly faded: Occluder[] = [];

  update(depth: DepthSystem, gx: number, gy: number, px: number, py: number, deltaMs: number): void {
    depth.collectHiding(gx, gy, px, py, this.hiding);
    for (const occluder of this.hiding) {
      if (this.faded.indexOf(occluder) === -1) {
        this.faded.push(occluder);
      }
    }
    const step = (FADE_PER_SECOND * deltaMs) / 1000;
    for (let i = this.faded.length - 1; i >= 0; i--) {
      const occluder = this.faded[i];
      const target = occluder.fadeTarget;
      if (!target) continue;
      const hidden = this.hiding.indexOf(occluder) !== -1;
      const goal = hidden ? HIDDEN_ALPHA : 1;
      const alpha = target.alpha < goal ? Math.min(goal, target.alpha + step) : Math.max(goal, target.alpha - step);
      target.setAlpha(alpha);
      if (!hidden && alpha >= 1) {
        this.faded.splice(i, 1);
      }
    }
  }
}
