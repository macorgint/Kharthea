import Phaser from 'phaser';
import type { Direction } from '../core/directions';
import { Fonts, SceneKeys } from '../core/config';
import { services } from '../core/services';
import { Viewport } from '../core/Viewport';
import { TextureKeys } from '../art/ArtRegistry';
import { Button } from '../ui/Button';
import { ConfirmPanel } from '../ui/ConfirmPanel';
import { SettingsPanel } from '../ui/SettingsPanel';
import { safeInsets, uiUnit, UiColors } from '../ui/layout';

export interface WorldSceneData {
  mode: 'new' | 'continue' | 'travel';
  /** V2 : passage d'une carte à l'autre (porte d'un intérieur). */
  travel?: { map: string; x: number; y: number; facing: Direction };
}

/** Menu principal : logo, nouvelle partie, continuer, paramètres, sur fond de Karthéa en guerre. */
export class MenuScene extends Phaser.Scene {
  private background!: Phaser.GameObjects.Image;
  private glow!: Phaser.GameObjects.Image;
  private logo!: Phaser.GameObjects.Image;
  private tagline!: Phaser.GameObjects.Text;
  private footer!: Phaser.GameObjects.Text;
  private buttons: Button[] = [];
  private continueButton!: Button;
  private settings!: SettingsPanel;
  private confirm!: ConfirmPanel;
  private embers!: Phaser.GameObjects.Particles.ParticleEmitter;
  private selected = 0;
  private starting = false;

  constructor() {
    super(SceneKeys.Menu);
  }

  create(): void {
    this.starting = false;
    this.buttons = [];
    this.cameras.main.setBackgroundColor('#120c0a');

    this.background = this.add.image(0, 0, TextureKeys.menuPanorama).setOrigin(0.5);
    this.glow = this.add.image(0, 0, TextureKeys.puff).setBlendMode(Phaser.BlendModes.ADD).setTint(0xff8a3a).setAlpha(0);
    this.embers = this.add.particles(0, 0, TextureKeys.spark, {
      x: { min: 0, max: 100 },
      lifespan: { min: 3000, max: 6000 },
      frequency: 140,
      speedY: { min: -90, max: -40 },
      speedX: { min: -15, max: 25 },
      scale: { start: 0.7, end: 0 },
      alpha: { start: 0.9, end: 0 },
      tint: [0xffa040, 0xff7030, 0xffd080],
      blendMode: Phaser.BlendModes.ADD,
      maxAliveParticles: 60
    });

    this.logo = this.add.image(0, 0, TextureKeys.logo).setOrigin(0.5);
    this.tagline = this.add
      .text(0, 0, 'La Guerre du Cristal  ·  Karthéa', { fontFamily: Fonts.title, color: UiColors.goldText, fontStyle: 'italic' })
      .setOrigin(0.5)
      .setShadow(0, 2, '#000000', 6, true, true);
    this.footer = this.add
      .text(0, 0, 'Démo V1 — graphismes provisoires', { fontFamily: Fonts.ui, color: UiColors.textDim })
      .setOrigin(0, 1)
      .setAlpha(0.8);

    const newGame = new Button(this, 0, 0, { width: 10, height: 10, label: 'Nouvelle partie', fontSize: 10, variant: 'primary', onClick: () => this.onNewGame() });
    this.continueButton = new Button(this, 0, 0, { width: 10, height: 10, label: 'Continuer', fontSize: 10, onClick: () => this.startWorld('continue') });
    const settingsButton = new Button(this, 0, 0, { width: 10, height: 10, label: 'Paramètres', fontSize: 10, onClick: () => this.settings.open() });
    this.buttons = [newGame, this.continueButton, settingsButton];
    this.refreshContinue();

    this.settings = new SettingsPanel(this, 100, () => this.refreshContinue(), () => this.refreshContinue());
    this.confirm = new ConfirmPanel(this, 110);

    this.layout();
    this.scale.on(Phaser.Scale.Events.RESIZE, this.layout, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.scale.off(Phaser.Scale.Events.RESIZE, this.layout, this);
    });

    this.setupKeyboard();
    this.scheduleFlash();
    this.cameras.main.fadeIn(600, 18, 12, 10);
  }

  private refreshContinue(): void {
    this.continueButton.setEnabled(services.save.hasSave());
    this.highlight(this.continueButton.isEnabled ? 1 : 0);
  }

  private highlight(index: number): void {
    this.selected = index;
    this.buttons.forEach((button, i) => button.setHighlighted(i === index));
  }

  private setupKeyboard(): void {
    const keyboard = this.input.keyboard;
    if (!keyboard) return;
    const move = (delta: number) => {
      if (this.settings.isOpen || this.confirm.isOpen) return;
      let next = this.selected;
      for (let i = 0; i < this.buttons.length; i++) {
        next = (next + delta + this.buttons.length) % this.buttons.length;
        if (this.buttons[next].isEnabled) break;
      }
      this.highlight(next);
    };
    keyboard.on(Phaser.Input.Keyboard.Events.KEY_DOWN + 'UP', () => move(-1));
    keyboard.on(Phaser.Input.Keyboard.Events.KEY_DOWN + 'DOWN', () => move(1));
    keyboard.on(Phaser.Input.Keyboard.Events.KEY_DOWN + 'ENTER', () => {
      if (this.settings.isOpen || this.confirm.isOpen) return;
      this.buttons[this.selected]?.activate();
    });
  }

  private scheduleFlash(): void {
    // Lueurs lointaines de bombardement.
    this.time.addEvent({
      delay: Phaser.Math.Between(2500, 5000),
      callback: () => {
        const { width, height } = this.scale;
        this.glow.setPosition(Phaser.Math.Between(width * 0.1, width * 0.9), height * Phaser.Math.FloatBetween(0.5, 0.62));
        this.glow.setScale(Phaser.Math.FloatBetween(4, 8) * (height / 900));
        this.tweens.add({ targets: this.glow, alpha: { from: 0.7, to: 0 }, duration: 1400, ease: 'Quad.easeOut' });
        this.scheduleFlash();
      }
    });
  }

  private layout(): void {
    const { width, height } = this.scale;
    const u = uiUnit();
    const insets = safeInsets(16);

    // Fond « couvrant » l'écran, avec un lent travelling.
    const cover = Math.max(width / this.background.width, height / this.background.height) * 1.08;
    this.background.setPosition(width / 2, height / 2).setScale(cover);
    this.tweens.killTweensOf(this.background);
    this.tweens.add({ targets: this.background, x: width / 2 - width * 0.03, scale: cover * 1.04, duration: 18000, yoyo: true, repeat: -1, ease: 'Sine.easeInOut' });

    this.embers.setPosition(0, height + 10);
    this.embers.updateConfig({ x: { min: 0, max: width } });

    const portrait = Viewport.isPortrait;
    const buttonH = 52 * u;
    const gap = 14 * u;
    const blockH = this.buttons.length * buttonH + (this.buttons.length - 1) * gap;
    const usableH = height - insets.top - insets.bottom;

    // Disposition empilée (portrait, tablette) ou côte à côte (téléphone en paysage).
    let logoWidth = Math.min(width * (portrait ? 0.86 : 0.56), 640 * u);
    const stackedH = (logoWidth / this.logo.width) * this.logo.height + 40 * u + blockH + 40 * u;
    const sideBySide = !portrait && stackedH > usableH;

    let buttonX = width / 2;
    let buttonW = Math.min(width - insets.left - insets.right - 40 * u, 320 * u);
    let startY: number;
    if (sideBySide) {
      const columnW = (width - insets.left - insets.right) / 2;
      logoWidth = Math.min(columnW * 0.95, 560 * u);
      this.logo.setScale(logoWidth / this.logo.width);
      const logoX = insets.left + columnW / 2;
      const groupH = this.logo.displayHeight + 34 * u;
      const logoY = insets.top + (usableH - groupH) / 2 + this.logo.displayHeight / 2;
      this.logo.setPosition(logoX, logoY);
      this.tagline.setFontSize(Math.round(15 * u)).setPosition(logoX, logoY + this.logo.displayHeight / 2 + 12 * u);
      buttonX = insets.left + columnW * 1.5;
      buttonW = Math.min(columnW * 0.85, 300 * u);
      startY = insets.top + (usableH - blockH) / 2;
    } else {
      this.logo.setScale(logoWidth / this.logo.width);
      const logoH = this.logo.displayHeight;
      const logoY = insets.top + logoH / 2 + (portrait ? height * 0.06 : height * 0.02);
      this.logo.setPosition(width / 2, logoY);
      this.tagline.setFontSize(Math.round(17 * u)).setPosition(width / 2, logoY + logoH / 2 + 8 * u);
      const areaTop = this.tagline.y + 26 * u;
      const areaBottom = height - insets.bottom - 30 * u;
      startY = Math.max(areaTop, areaTop + (areaBottom - areaTop - blockH) / 2);
    }
    this.buttons.forEach((button, i) => {
      button.setPosition(buttonX, startY + buttonH / 2 + i * (buttonH + gap));
      button.resize(buttonW, buttonH, 19 * u);
    });

    this.footer.setFontSize(Math.round(11 * u)).setPosition(insets.left, height - insets.bottom * 0.6);
    this.settings.layout(width, height, u);
    this.confirm.layout(width, height, u);
  }

  private onNewGame(): void {
    if (services.save.hasSave()) {
      this.confirm.ask('Une partie sauvegardée existe déjà.\nCommencer une nouvelle partie l’effacera.', () => this.startWorld('new'));
      return;
    }
    this.startWorld('new');
  }

  private startWorld(mode: WorldSceneData['mode']): void {
    if (this.starting) return;
    this.starting = true;
    this.cameras.main.fadeOut(450, 18, 12, 10);
    this.cameras.main.once(Phaser.Cameras.Scene2D.Events.FADE_OUT_COMPLETE, () => {
      const data: WorldSceneData = { mode };
      this.scene.start(SceneKeys.World, data);
    });
  }
}
