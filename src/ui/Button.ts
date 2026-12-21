import Phaser from 'phaser';
import { Fonts } from '../core/config';
import { UiColors } from './layout';

export type ButtonVariant = 'primary' | 'secondary' | 'danger';

export interface ButtonOptions {
  width: number;
  height: number;
  label: string;
  fontSize: number;
  variant?: ButtonVariant;
  onClick: () => void;
}

/**
 * Bouton d'interface tactile : retour visuel à l'appui, déclenchement au relâchement (comme sur iOS),
 * état désactivé.
 */
export class Button extends Phaser.GameObjects.Container {
  private readonly background: Phaser.GameObjects.Graphics;
  private readonly text: Phaser.GameObjects.Text;
  private readonly hitZone: Phaser.GameObjects.Zone;
  private options: ButtonOptions;
  private enabled = true;
  private pressed = false;
  private highlighted = false;

  constructor(scene: Phaser.Scene, x: number, y: number, options: ButtonOptions) {
    super(scene, x, y);
    this.options = options;
    this.background = scene.add.graphics();
    this.text = scene.add
      .text(0, 0, options.label, {
        fontFamily: Fonts.title,
        fontSize: `${Math.round(options.fontSize)}px`,
        color: UiColors.text,
        align: 'center'
      })
      .setOrigin(0.5);
    this.hitZone = scene.add.zone(0, 0, options.width, options.height).setInteractive({ useHandCursor: true });
    this.add([this.background, this.text, this.hitZone]);

    this.hitZone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
      if (!this.enabled) return;
      this.pressed = true;
      this.redraw();
    });
    this.hitZone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () => {
      this.pressed = false;
      this.redraw();
    });
    this.hitZone.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => {
      if (!this.enabled || !this.pressed) return;
      this.pressed = false;
      this.redraw();
      this.options.onClick();
    });

    this.redraw();
    scene.add.existing(this);
  }

  setEnabled(enabled: boolean): this {
    this.enabled = enabled;
    this.pressed = false;
    this.hitZone.input!.cursor = enabled ? 'pointer' : 'default';
    this.redraw();
    return this;
  }

  get isEnabled(): boolean {
    return this.enabled;
  }

  setLabel(label: string): this {
    this.text.setText(label);
    return this;
  }

  /** Mise en évidence (navigation au clavier). */
  setHighlighted(highlighted: boolean): this {
    if (highlighted !== this.highlighted) {
      this.highlighted = highlighted;
      this.redraw();
    }
    return this;
  }

  /** Déclenche le bouton comme un appui (utilisé par le clavier). */
  activate(): void {
    if (this.enabled) {
      this.options.onClick();
    }
  }

  resize(width: number, height: number, fontSize: number): this {
    this.options = { ...this.options, width, height, fontSize };
    this.text.setFontSize(Math.round(fontSize));
    this.hitZone.setSize(width, height);
    this.redraw();
    return this;
  }

  private redraw(): void {
    const { width, height, variant = 'secondary' } = this.options;
    const g = this.background;
    const radius = Math.min(height * 0.3, 18 * (height / 60));
    g.clear();
    const base =
      !this.enabled ? UiColors.disabled : variant === 'primary' ? UiColors.primary : variant === 'danger' ? UiColors.danger : UiColors.panelInner;
    const offset = this.pressed ? height * 0.04 : 0;
    // Ombre.
    g.fillStyle(0x000000, 0.45);
    g.fillRoundedRect(-width / 2, -height / 2 + height * 0.08, width, height, radius);
    // Corps.
    g.fillStyle(base, this.pressed ? 0.85 : 1);
    g.fillRoundedRect(-width / 2, -height / 2 + offset, width, height, radius);
    // Reflet supérieur.
    g.fillStyle(0xffffff, this.enabled ? 0.08 : 0.03);
    g.fillRoundedRect(-width / 2 + 3, -height / 2 + offset + 3, width - 6, height * 0.42, radius * 0.8);
    // Bordure dorée.
    g.lineStyle(Math.max(2, height * 0.045), this.highlighted ? 0xffe7a8 : UiColors.panelBorder, this.enabled ? 1 : 0.35);
    g.strokeRoundedRect(-width / 2, -height / 2 + offset, width, height, radius);
    this.text.setY(offset);
    this.text.setAlpha(this.enabled ? 1 : 0.45);
  }
}
