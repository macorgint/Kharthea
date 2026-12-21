import Phaser from 'phaser';
import { Fonts } from '../core/config';
import type { DialogueView } from '../systems/DialogueSystem';
import { Button } from './Button';
import { drawPanel } from './Panel';
import { UiColors } from './layout';

export interface DialogLayout {
  /** Centre horizontal et bas de la boîte (pixels du canvas). */
  centerX: number;
  bottom: number;
  width: number;
  unit: number;
  screenWidth: number;
  screenHeight: number;
}

const CHARS_PER_SECOND = 60;

/**
 * Boîte de dialogue : nom de l'interlocuteur, texte affiché progressivement, choix de réponses.
 * Un appui n'importe où termine le texte en cours, puis passe à la suite.
 */
export class DialogBox {
  private readonly container: Phaser.GameObjects.Container;
  private readonly blocker: Phaser.GameObjects.Zone;
  private readonly panel: Phaser.GameObjects.Graphics;
  private readonly namePlate: Phaser.GameObjects.Graphics;
  private readonly nameText: Phaser.GameObjects.Text;
  private readonly bodyText: Phaser.GameObjects.Text;
  private readonly continueMark: Phaser.GameObjects.Text;
  private choiceButtons: Button[] = [];
  private view: DialogueView | null = null;
  private visibleChars = 0;
  private typing = false;
  private selectedChoice = 0;
  private layoutInfo: DialogLayout | null = null;
  private boxHeight = 100;

  constructor(private readonly scene: Phaser.Scene, private readonly onAdvance: (choiceIndex: number | null) => void) {
    this.blocker = scene.add.zone(0, 0, 10, 10).setOrigin(0).setInteractive().setDepth(40);
    this.blocker.on(Phaser.Input.Events.GAMEOBJECT_POINTER_UP, () => this.confirm());
    this.panel = scene.add.graphics();
    this.namePlate = scene.add.graphics();
    this.nameText = scene.add.text(0, 0, '', { fontFamily: Fonts.title, fontSize: '20px', color: UiColors.goldText }).setOrigin(0, 0.5);
    this.bodyText = scene.add.text(0, 0, '', { fontFamily: Fonts.ui, fontSize: '18px', color: UiColors.text, lineSpacing: 6 });
    this.continueMark = scene.add.text(0, 0, '▼', { fontFamily: Fonts.ui, fontSize: '16px', color: UiColors.goldText }).setOrigin(1, 1);
    this.container = scene.add.container(0, 0, [this.panel, this.namePlate, this.nameText, this.bodyText, this.continueMark]).setDepth(41);
    scene.tweens.add({ targets: this.continueMark, alpha: { from: 1, to: 0.2 }, duration: 500, yoyo: true, repeat: -1 });
    this.hide();
  }

  get isOpen(): boolean {
    return this.view !== null;
  }

  layout(info: DialogLayout): void {
    this.layoutInfo = info;
    this.blocker.setSize(info.screenWidth, info.screenHeight);
    if (this.view) {
      this.render();
    }
  }

  show(view: DialogueView): void {
    this.view = view;
    this.visibleChars = 0;
    this.typing = true;
    this.selectedChoice = 0;
    this.container.setVisible(true);
    this.blocker.setVisible(true);
    if (this.blocker.input) this.blocker.input.enabled = true;
    this.render();
  }

  hide(): void {
    this.view = null;
    this.container.setVisible(false);
    this.blocker.setVisible(false);
    if (this.blocker.input) this.blocker.input.enabled = false;
    this.clearChoices();
  }

  update(deltaMs: number): void {
    if (!this.view || !this.typing) {
      return;
    }
    this.visibleChars += (CHARS_PER_SECOND * deltaMs) / 1000;
    const total = this.view.text.length;
    if (this.visibleChars >= total) {
      this.finishTyping();
    } else {
      this.bodyText.setText(this.view.text.slice(0, Math.floor(this.visibleChars)));
    }
  }

  /** Appui sur l'écran ou sur la touche d'action. */
  confirm(): void {
    if (!this.view) {
      return;
    }
    if (this.typing) {
      this.finishTyping();
      return;
    }
    if (this.view.choices.length > 0) {
      this.choiceButtons[this.selectedChoice]?.activate();
      return;
    }
    this.onAdvance(null);
  }

  /** Navigation au clavier entre les réponses. */
  moveSelection(delta: number): void {
    if (!this.view || this.typing || this.choiceButtons.length === 0) {
      return;
    }
    const count = this.choiceButtons.length;
    this.selectedChoice = (this.selectedChoice + delta + count) % count;
    this.choiceButtons.forEach((button, i) => button.setHighlighted(i === this.selectedChoice));
  }

  private finishTyping(): void {
    if (!this.view) return;
    this.typing = false;
    this.visibleChars = this.view.text.length;
    this.bodyText.setText(this.view.text);
    this.continueMark.setVisible(this.view.choices.length === 0);
    this.buildChoices();
  }

  private clearChoices(): void {
    this.choiceButtons.forEach((button) => button.destroy());
    this.choiceButtons = [];
  }

  private render(): void {
    const view = this.view;
    const info = this.layoutInfo;
    if (!view || !info) return;
    const u = info.unit;
    const padding = 18 * u;
    const width = info.width;
    this.bodyText.setFontSize(Math.round(16 * u));
    this.bodyText.setLineSpacing(5 * u);
    this.bodyText.setWordWrapWidth(width - padding * 2);
    // Hauteur calculée sur le texte complet pour éviter que la boîte ne grandisse pendant l'affichage.
    this.bodyText.setText(view.text);
    const textHeight = this.bodyText.height;
    this.bodyText.setText(this.typing ? view.text.slice(0, Math.floor(this.visibleChars)) : view.text);
    this.boxHeight = Math.max(96 * u, textHeight + padding * 2 + 10 * u);

    this.container.setPosition(info.centerX, info.bottom - this.boxHeight / 2);
    drawPanel(this.panel, width, this.boxHeight, u);

    this.nameText.setFontSize(Math.round(16 * u));
    this.nameText.setText(view.speaker);
    const plateW = this.nameText.width + 28 * u;
    const plateH = 30 * u;
    const plateX = -width / 2 + 16 * u;
    const plateY = -this.boxHeight / 2 - plateH * 0.55;
    this.namePlate.clear();
    this.namePlate.fillStyle(0x3b2414, 1);
    this.namePlate.fillRoundedRect(plateX, plateY, plateW, plateH, 8 * u);
    this.namePlate.lineStyle(2 * u, UiColors.panelBorder, 1);
    this.namePlate.strokeRoundedRect(plateX, plateY, plateW, plateH, 8 * u);
    this.nameText.setPosition(plateX + 14 * u, plateY + plateH / 2);
    this.nameText.setVisible(view.speaker.length > 0);
    this.namePlate.setVisible(view.speaker.length > 0);

    this.bodyText.setPosition(-width / 2 + padding, -this.boxHeight / 2 + padding + 4 * u);
    this.continueMark.setFontSize(Math.round(14 * u));
    this.continueMark.setPosition(width / 2 - padding * 0.8, this.boxHeight / 2 - padding * 0.6);
    this.continueMark.setVisible(!this.typing && view.choices.length === 0);
    if (!this.typing) {
      this.buildChoices();
    } else {
      this.clearChoices();
    }
  }

  private buildChoices(): void {
    this.clearChoices();
    const view = this.view;
    const info = this.layoutInfo;
    if (!view || !info || view.choices.length === 0) return;
    const u = info.unit;
    const buttonH = 44 * u;
    const gap = 10 * u;
    const buttonW = Math.min(info.width * 0.8, 380 * u);
    const right = info.centerX + info.width / 2;
    const boxTop = info.bottom - this.boxHeight;
    view.choices.forEach((choice, index) => {
      const fromBottom = view.choices.length - 1 - index;
      const y = boxTop - 26 * u - buttonH / 2 - fromBottom * (buttonH + gap);
      const button = new Button(this.scene, right - buttonW / 2, y, {
        width: buttonW,
        height: buttonH,
        label: choice,
        fontSize: 15 * u,
        variant: 'secondary',
        onClick: () => this.onAdvance(index)
      });
      button.setDepth(42);
      button.setHighlighted(index === this.selectedChoice);
      this.choiceButtons.push(button);
    });
  }
}
