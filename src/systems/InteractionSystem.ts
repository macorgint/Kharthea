/**
 * Repère l'élément interactif le plus proche du joueur et déclenche son action.
 * Tout objet du monde (PNJ, porte, coffre, panneau…) peut devenir interactif.
 */
export interface Interactable {
  id: string;
  gx: number;
  gy: number;
  range: number;
  label: string;
  enabled: boolean;
  interact(): void;
}

export class InteractionSystem {
  private readonly items: Interactable[] = [];
  private current: Interactable | null = null;

  constructor(private readonly onChange: (target: Interactable | null) => void) {}

  register(item: Interactable): void {
    this.items.push(item);
  }

  get target(): Interactable | null {
    return this.current;
  }

  update(gx: number, gy: number, allowed: boolean): void {
    let best: Interactable | null = null;
    if (allowed) {
      let bestDistance = Infinity;
      for (let i = 0; i < this.items.length; i++) {
        const item = this.items[i];
        if (!item.enabled) {
          continue;
        }
        const dx = item.gx - gx;
        const dy = item.gy - gy;
        const d2 = dx * dx + dy * dy;
        if (d2 <= item.range * item.range && d2 < bestDistance) {
          bestDistance = d2;
          best = item;
        }
      }
    }
    if (best !== this.current) {
      this.current = best;
      this.onChange(best);
    }
  }

  interact(): boolean {
    if (!this.current) {
      return false;
    }
    this.current.interact();
    return true;
  }
}
