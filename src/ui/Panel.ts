import type Phaser from 'phaser';
import { UiColors } from './layout';

/** Dessine un panneau décoratif (fond sombre, double filet doré) centré sur (0, 0). */
export function drawPanel(g: Phaser.GameObjects.Graphics, width: number, height: number, unit: number): void {
  const radius = 14 * unit;
  g.clear();
  g.fillStyle(0x000000, 0.5);
  g.fillRoundedRect(-width / 2, -height / 2 + 6 * unit, width, height, radius);
  g.fillStyle(UiColors.panel, 0.96);
  g.fillRoundedRect(-width / 2, -height / 2, width, height, radius);
  g.lineStyle(2.5 * unit, UiColors.panelBorder, 1);
  g.strokeRoundedRect(-width / 2, -height / 2, width, height, radius);
  g.lineStyle(1 * unit, UiColors.panelBorder, 0.4);
  g.strokeRoundedRect(-width / 2 + 6 * unit, -height / 2 + 6 * unit, width - 12 * unit, height - 12 * unit, radius * 0.7);
}
