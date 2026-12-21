import Phaser from 'phaser';
import { Fonts } from '../core/config';
import { UiColors } from './layout';

/**
 * Bouton d'interaction (côté droit). S'illumine et affiche l'action possible (« Parler »…) quand
 * l'héroïne est près d'un élément interactif.
 */
export class ActionButton extends Phaser.GameObjects.Container {
  private readonly ring: Phaser.GameObjects.Graphics;
  private readonly label: Phaser.GameObjects.Text;
  private readonly icon: Phaser.GameObjects.Text;
  private readonly keyHint: Phaser.GameObjects.Text;
  private readonly hit: Phaser.GameObjects.Zone;
  private radius = 40;
  private available = false;
  private pressed = false;
  private pulse: Phaser.Tweens.Tween | null = null;

  constructor(scene: Phaser.Scene, private readonly onPress: () => void, showKeyHint: boolean) {
    super(scene, 0, 0);
    this.ring = scene.add.graphics();
    this.icon = scene.add.text(0, 0, '✦', { fontFamily: Fonts.title, fontSize: '32px', color: UiColors.goldText }).setOrigin(0.5);
    this.label = scene.add
      .text(0, 0, 'Interagir', {
        fontFamily: Fonts.ui,
        fontSize: '16px',
        color: UiColors.text,
        stroke: '#000000',
        strokeThickness: 4
      })
      .setOrigin(0.5, 0);
    this.keyHint = scene.add
      .text(0, 0, 'E', { fontFamily: Fonts.ui, fontSize: '14px', color: '#1d140f', backgroundColor: '#f0c46a', padding: { x: 5, y: 2 } })
      .setOrigin(0.5)
      .setVisible(showKeyHint);
    this.hit = scene.add.zone(0, 0, 10, 10).setInteractive(new Phaser.Geom.Circle(5, 5, 5), Phaser.Geom.Circle.Contains);
    this.add([this.ring, this.icon, this.label, this.keyHint, this.hit]);

    this.hit.on(Phaser.Input.Events.GAMEOBJECT_POINTER_DOWN, () => {
      this.pressed = true;
      this.redraw();
    });
    // L'action part au relâchement : la boîte de dialogue qui s'ouvre ne reçoit pas ce même appui.
    this.hit.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => {
      const wasPressed = this.pressed;
      this.pressed = false;
      this.redraw();
      if (wasPressed) {
        this.onPress();
      }
    });
    this.hit.on(Phaser.Input.Events.GAMEOBJECT_POINTER_OUT, () => {
      this.pressed = false;
      this.redraw();
    });
    scene.add.existing(this);
  }

  layout(x: number, y: number, radius: number, unit: number): void {
    this.setPosition(x, y);
    this.radius = radius;
    this.icon.setFontSize(Math.round(radius * 0.8));
    this.label.setFontSize(Math.round(13 * unit));
    this.label.setStroke('#000000', Math.max(2, 3 * unit));
    this.label.setPosition(0, radius + 6 * unit);
    this.keyHint.setFontSize(Math.round(11 * unit));
    this.keyHint.setPosition(radius * 0.72, -radius * 0.72);
    // Zone tactile plus grande que le dessin, pour un appui confortable.
    const hitRadius = radius * 1.25;
    this.hit.setSize(hitRadius * 2, hitRadius * 2);
    const shape = this.hit.input?.hitArea as Phaser.Geom.Circle | undefined;
    shape?.setTo(hitRadius, hitRadius, hitRadius);
    this.redraw();
  }

  setAvailable(label: string | null): void {
    this.available = label !== null;
    this.label.setText(label ?? 'Interagir');
    this.label.setAlpha(this.available ? 1 : 0.55);
    this.icon.setText(this.available ? '!' : '✦');
    if (this.available && !this.pulse) {
      this.pulse = this.scene.tweens.add({ targets: this.ring, alpha: { from: 1, to: 0.75 }, duration: 600, yoyo: true, repeat: -1 });
    } else if (!this.available && this.pulse) {
      this.pulse.stop();
      this.pulse = null;
      this.ring.setAlpha(1);
    }
    this.redraw();
  }

  private redraw(): void {
    const r = this.radius;
    const g = this.ring;
    g.clear();
    g.fillStyle(0x000000, 0.35);
    g.fillCircle(0, r * 0.06, r);
    g.fillStyle(this.available ? UiColors.primary : 0x2a1d15, this.available ? 0.95 : 0.6);
    g.fillCircle(0, this.pressed ? r * 0.04 : 0, r * (this.pressed ? 0.94 : 1));
    g.fillStyle(0xffffff, 0.1);
    g.fillCircle(-r * 0.2, -r * 0.25, r * 0.5);
    g.lineStyle(Math.max(2, r * 0.07), this.available ? 0xffe7a8 : UiColors.panelBorder, this.available ? 1 : 0.6);
    g.strokeCircle(0, this.pressed ? r * 0.04 : 0, r * (this.pressed ? 0.94 : 1));
    this.icon.setAlpha(this.available ? 1 : 0.6);
  }
}
