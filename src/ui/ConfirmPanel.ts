import Phaser from 'phaser';
import { Fonts } from '../core/config';
import { Button } from './Button';
import { Overlay } from './Overlay';
import { UiColors } from './layout';

/** Petite fenêtre de confirmation Oui / Non. */
export class ConfirmPanel extends Overlay {
  private message = '';
  private onConfirm: () => void = () => undefined;

  constructor(scene: Phaser.Scene, depth: number) {
    super(scene, depth);
  }

  ask(message: string, onConfirm: () => void): void {
    this.message = message;
    this.onConfirm = onConfirm;
    this.open();
  }

  protected buildContent(): { width: number; height: number } {
    const u = this.unit;
    const width = 420 * u;
    const text = this.scene.add
      .text(0, 0, this.message, {
        fontFamily: Fonts.ui,
        fontSize: `${Math.round(17 * u)}px`,
        color: UiColors.text,
        align: 'center',
        wordWrap: { width: width - 60 * u }
      })
      .setOrigin(0.5, 0);
    const buttonH = 48 * u;
    const height = 40 * u + text.height + 30 * u + buttonH + 34 * u;
    text.setY(-height / 2 + 40 * u);
    const buttonY = height / 2 - 34 * u - buttonH / 2;
    const buttonW = (width - 80 * u) / 2;
    const no = new Button(this.scene, -buttonW / 2 - 10 * u, buttonY, {
      width: buttonW,
      height: buttonH,
      label: 'Annuler',
      fontSize: 17 * u,
      onClick: () => this.close()
    });
    const yes = new Button(this.scene, buttonW / 2 + 10 * u, buttonY, {
      width: buttonW,
      height: buttonH,
      label: 'Confirmer',
      fontSize: 17 * u,
      variant: 'danger',
      onClick: () => {
        this.close();
        this.onConfirm();
      }
    });
    this.content.add([text, no, yes]);
    return { width, height };
  }
}
