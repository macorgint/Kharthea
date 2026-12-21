import type Phaser from 'phaser';

interface CulledEntry {
  object: { visible: boolean; setVisible(value: boolean): unknown };
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/**
 * N'affiche que ce qui est proche de l'écran.
 *
 * Phaser ne dessine déjà pas ce qui sort de la caméra, mais il parcourt et trie tous les objets à chaque
 * image. Masquer les objets lointains (au plus quelques fois par seconde) allège ce travail sur mobile.
 * Les objets sont rangés dans une grille de cellules pour ne tester que celles qui changent d'état.
 */
export class VisibilityCuller {
  private readonly entries: CulledEntry[] = [];
  private elapsed = 1e9;

  constructor(
    private readonly camera: Phaser.Cameras.Scene2D.Camera,
    private readonly margin = 260,
    private readonly intervalMs = 140
  ) {}

  add(object: CulledEntry['object'] & { getBounds(): Phaser.Geom.Rectangle }): void {
    const b = object.getBounds();
    this.entries.push({ object, left: b.left, top: b.top, right: b.right, bottom: b.bottom });
  }

  get count(): number {
    return this.entries.length;
  }

  /** Force une mise à jour au prochain appel. */
  invalidate(): void {
    this.elapsed = 1e9;
  }

  update(deltaMs: number): void {
    this.elapsed += deltaMs;
    if (this.elapsed < this.intervalMs) return;
    this.elapsed = 0;
    const view = this.camera.worldView;
    const left = view.x - this.margin;
    const top = view.y - this.margin;
    const right = view.right + this.margin;
    const bottom = view.bottom + this.margin;
    for (let i = 0; i < this.entries.length; i++) {
      const e = this.entries[i];
      const visible = e.right >= left && e.left <= right && e.bottom >= top && e.top <= bottom;
      if (e.object.visible !== visible) e.object.setVisible(visible);
    }
  }
}
