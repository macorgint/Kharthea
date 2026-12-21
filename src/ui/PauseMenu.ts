import Phaser from 'phaser';
import { Fonts } from '../core/config';
import { Button } from './Button';
import { Overlay } from './Overlay';
import { UiColors } from './layout';

export interface PauseMenuActions {
  resume: () => void;
  save: () => void;
  settings: () => void;
  quit: () => void;
}

/** Menu de pause : reprendre, sauvegarder, paramètres, retour au menu principal. */
export class PauseMenu extends Overlay {
  private status = '';

  constructor(scene: Phaser.Scene, depth: number, private readonly actions: PauseMenuActions) {
    super(scene, depth);
  }

  setStatus(text: string): void {
    this.status = text;
    if (this.isOpen) {
      this.rebuild();
    }
  }

  override open(): void {
    this.status = '';
    super.open();
  }

  protected buildContent(): { width: number; height: number } {
    const u = this.unit;
    const width = 380 * u;
    const buttonH = 50 * u;
    const gap = 12 * u;
    const entries: { label: string; variant: 'primary' | 'secondary'; action: () => void }[] = [
      { label: 'Reprendre', variant: 'primary', action: this.actions.resume },
      { label: 'Sauvegarder', variant: 'secondary', action: this.actions.save },
      { label: 'Paramètres', variant: 'secondary', action: this.actions.settings },
      { label: 'Menu principal', variant: 'secondary', action: this.actions.quit }
    ];
    const titleH = 70 * u;
    const statusH = 30 * u;
    const height = titleH + entries.length * (buttonH + gap) + statusH + 16 * u;
    let y = -height / 2;
    this.content.add(
      this.scene.add
        .text(0, y + 38 * u, 'Pause', { fontFamily: Fonts.title, fontSize: `${Math.round(28 * u)}px`, color: UiColors.goldText })
        .setOrigin(0.5)
    );
    y += titleH;
    for (const entry of entries) {
      this.content.add(
        new Button(this.scene, 0, y + buttonH / 2, {
          width: width - 60 * u,
          height: buttonH,
          label: entry.label,
          fontSize: 18 * u,
          variant: entry.variant,
          onClick: entry.action
        })
      );
      y += buttonH + gap;
    }
    this.content.add(
      this.scene.add
        .text(0, y + statusH / 2, this.status, { fontFamily: Fonts.ui, fontSize: `${Math.round(14 * u)}px`, color: UiColors.textDim })
        .setOrigin(0.5)
    );
    return { width, height };
  }
}
