import Phaser from 'phaser';
import { Fonts, SceneKeys } from '../core/config';
import { eventBus, listenWhileActive } from '../core/EventBus';
import { services } from '../core/services';
import { Viewport } from '../core/Viewport';
import { TextureKeys } from '../art/ArtRegistry';
import { ActionButton } from '../ui/ActionButton';
import { Button } from '../ui/Button';
import { DialogBox } from '../ui/DialogBox';
import { PauseMenu } from '../ui/PauseMenu';
import { SettingsPanel } from '../ui/SettingsPanel';
import { VirtualJoystick } from '../ui/VirtualJoystick';
import { controlsFactor, safeInsets, uiUnit, UiColors } from '../ui/layout';

/**
 * Interface en surimpression du monde : joystick, bouton d'action, objectif, dialogues, pause.
 * Elle a sa propre caméra : elle ne bouge pas et ne zoome pas avec le monde.
 */
export class UIScene extends Phaser.Scene {
  private joystick!: VirtualJoystick;
  private actionButton!: ActionButton;
  private pauseButton!: Button;
  private dialog!: DialogBox;
  private pauseMenu!: PauseMenu;
  private settingsPanel!: SettingsPanel;
  private vignette!: Phaser.GameObjects.Image;
  private objectiveTitle!: Phaser.GameObjects.Text;
  private objectiveText!: Phaser.GameObjects.Text;
  private objectiveBg!: Phaser.GameObjects.Graphics;
  private areaBanner!: Phaser.GameObjects.Text;
  private toast!: Phaser.GameObjects.Text;
  private fpsText!: Phaser.GameObjects.Text;
  private fpsTimer = 0;
  private paused = false;

  constructor() {
    super(SceneKeys.UI);
  }

  create(): void {
    this.paused = false;
    this.input.addPointer(2);

    this.vignette = this.add.image(0, 0, TextureKeys.vignette).setOrigin(0).setAlpha(0.42).setDepth(0);

    this.objectiveBg = this.add.graphics().setDepth(5);
    this.objectiveTitle = this.add.text(0, 0, 'OBJECTIF', { fontFamily: Fonts.ui, color: UiColors.goldText, fontStyle: 'bold' }).setDepth(6);
    this.objectiveText = this.add.text(0, 0, '', { fontFamily: Fonts.ui, color: UiColors.text }).setDepth(6);
    this.areaBanner = this.add
      .text(0, 0, '', { fontFamily: Fonts.title, color: UiColors.goldText, align: 'center' })
      .setOrigin(0.5)
      .setShadow(0, 2, '#000000', 8, true, true)
      .setAlpha(0)
      .setDepth(7);
    this.toast = this.add
      .text(0, 0, '', { fontFamily: Fonts.ui, color: UiColors.text, backgroundColor: '#1d140fcc', padding: { x: 12, y: 6 } })
      .setOrigin(0.5)
      .setAlpha(0)
      .setDepth(60);
    this.fpsText = this.add.text(0, 0, '', { fontFamily: 'monospace', color: '#9ff8ff' }).setDepth(70);

    this.joystick = new VirtualJoystick(this, services.input, {
      restX: 0,
      restY: 0,
      radius: 60,
      zone: new Phaser.Geom.Rectangle(0, 0, 1, 1),
      floating: services.settings.joystickMode === 'floating'
    });
    this.actionButton = new ActionButton(this, () => this.onAction(), !Viewport.isTouchDevice);
    this.actionButton.setDepth(20);
    this.pauseButton = new Button(this, 0, 0, { width: 10, height: 10, label: 'II', fontSize: 10, onClick: () => this.openPause() });
    this.pauseButton.setDepth(20);

    this.dialog = new DialogBox(this, (choiceIndex) => eventBus.emit('dialogue-advance', { choiceIndex }));
    this.pauseMenu = new PauseMenu(this, 80, {
      resume: () => this.closePause(),
      save: () => eventBus.emit('save-requested'),
      settings: () => {
        this.pauseMenu.close();
        this.settingsPanel.open();
      },
      quit: () => this.quitToMenu()
    });
    this.settingsPanel = new SettingsPanel(this, 90, () => this.pauseMenu.open());

    listenWhileActive(this, 'interaction-changed', (payload) => this.actionButton.setAvailable(payload ? payload.label : null));
    listenWhileActive(this, 'dialogue-show', (view) => {
      this.dialog.show(view);
      this.joystick.setEnabled(false);
      this.actionButton.setVisible(false);
    });
    listenWhileActive(this, 'dialogue-ended', () => {
      this.dialog.hide();
      this.joystick.setEnabled(true);
      this.actionButton.setVisible(true);
    });
    listenWhileActive(this, 'objective-changed', ({ text }) => this.setObjective(text));
    listenWhileActive(this, 'area-entered', ({ name }) => this.showAreaBanner(name));
    listenWhileActive(this, 'game-saved', ({ ok }) => {
      const message = ok ? 'Partie sauvegardée' : 'Sauvegarde impossible sur ce navigateur';
      this.showToast(message);
      this.pauseMenu.setStatus(message);
    });
    listenWhileActive(this, 'settings-changed', () => this.layout());

    this.setupKeyboard();

    this.game.events.on(Phaser.Core.Events.BLUR, this.onBlur, this);
    this.scale.on(Phaser.Scale.Events.RESIZE, this.layout, this);
    this.events.once(Phaser.Scenes.Events.SHUTDOWN, () => {
      this.game.events.off(Phaser.Core.Events.BLUR, this.onBlur, this);
      this.scale.off(Phaser.Scale.Events.RESIZE, this.layout, this);
    });

    this.layout();
  }

  private onBlur(): void {
    this.joystick.release();
  }

  private setupKeyboard(): void {
    const keyboard = this.input.keyboard;
    if (!keyboard) return;
    const down = Phaser.Input.Keyboard.Events.KEY_DOWN;
    const action = () => this.onAction();
    keyboard.on(down + 'E', action);
    keyboard.on(down + 'SPACE', action);
    keyboard.on(down + 'ENTER', action);
    const up = () => this.dialog.moveSelection(-1);
    const next = () => this.dialog.moveSelection(1);
    for (const key of ['UP', 'W', 'Z']) keyboard.on(down + key, up);
    for (const key of ['DOWN', 'S']) keyboard.on(down + key, next);
    keyboard.on(down + 'ESC', () => (this.paused ? this.closePause() : this.openPause()));
    keyboard.on(down + 'P', () => (this.paused ? this.closePause() : this.openPause()));
    keyboard.addCapture([Phaser.Input.Keyboard.KeyCodes.SPACE, Phaser.Input.Keyboard.KeyCodes.UP, Phaser.Input.Keyboard.KeyCodes.DOWN]);
  }

  private onAction(): void {
    if (this.paused) return;
    if (this.dialog.isOpen) {
      this.dialog.confirm();
      return;
    }
    eventBus.emit('interact-pressed');
  }

  private openPause(): void {
    if (this.paused) return;
    if (this.dialog.isOpen) return;
    this.paused = true;
    this.joystick.release();
    this.scene.pause(SceneKeys.World);
    this.pauseMenu.open();
    eventBus.emit('pause-changed', { paused: true });
  }

  private closePause(): void {
    if (!this.paused) return;
    this.paused = false;
    this.pauseMenu.close();
    this.settingsPanel.close();
    this.scene.resume(SceneKeys.World);
    eventBus.emit('pause-changed', { paused: false });
  }

  private quitToMenu(): void {
    eventBus.emit('save-requested');
    this.scene.stop(SceneKeys.World);
    this.scene.start(SceneKeys.Menu);
  }

  private setObjective(text: string | null): void {
    this.objectiveText.setText(text ?? '');
    const visible = text !== null;
    this.objectiveTitle.setVisible(visible);
    this.objectiveText.setVisible(visible);
    this.objectiveBg.setVisible(visible);
    this.layoutObjective();
    if (visible) {
      this.objectiveText.setAlpha(0);
      this.tweens.add({ targets: this.objectiveText, alpha: 1, duration: 500 });
    }
  }

  private showAreaBanner(name: string): void {
    this.areaBanner.setText(name);
    this.tweens.killTweensOf(this.areaBanner);
    this.areaBanner.setAlpha(0);
    this.tweens.chain({
      targets: this.areaBanner,
      tweens: [
        { alpha: 1, duration: 900, ease: 'Sine.easeOut' },
        { alpha: 1, duration: 1800 },
        { alpha: 0, duration: 900, ease: 'Sine.easeIn' }
      ]
    });
  }

  private showToast(message: string): void {
    this.toast.setText(message);
    this.tweens.killTweensOf(this.toast);
    this.toast.setAlpha(0);
    this.tweens.chain({
      targets: this.toast,
      tweens: [
        { alpha: 1, duration: 200 },
        { alpha: 1, duration: 1400 },
        { alpha: 0, duration: 400 }
      ]
    });
  }

  private layoutObjective(): void {
    const u = uiUnit();
    const insets = safeInsets(12);
    const x = insets.left + 4 * u;
    const y = insets.top + 2 * u;
    const maxWidth = Math.min(this.scale.width * 0.5, 300 * u);
    this.objectiveTitle.setFontSize(Math.round(10 * u)).setPosition(x + 12 * u, y + 8 * u);
    this.objectiveText
      .setFontSize(Math.round(13 * u))
      .setWordWrapWidth(maxWidth - 24 * u)
      .setPosition(x + 12 * u, y + 8 * u + this.objectiveTitle.height + 2 * u);
    const width = Math.max(this.objectiveText.width, this.objectiveTitle.width) + 24 * u;
    const height = this.objectiveTitle.height + this.objectiveText.height + 20 * u;
    this.objectiveBg.clear();
    this.objectiveBg.fillStyle(0x1d140f, 0.72);
    this.objectiveBg.fillRoundedRect(x, y, width, height, 10 * u);
    this.objectiveBg.fillStyle(UiColors.gold, 1);
    this.objectiveBg.fillRect(x, y + 8 * u, 3 * u, height - 16 * u);
  }

  private layout(): void {
    const { width, height } = this.scale;
    const u = uiUnit();
    const c = controlsFactor();
    const insets = safeInsets(14);

    this.vignette.setDisplaySize(width, height);

    // Joystick : coin inférieur gauche ; zone d'activation sur la moitié gauche (sous l'objectif).
    const joyRadius = 62 * u * c;
    const restX = insets.left + joyRadius + 18 * u;
    const restY = height - insets.bottom - joyRadius - 18 * u;
    const zoneTop = Math.min(height * 0.3, insets.top + 110 * u);
    this.joystick.applyLayout({
      restX,
      restY,
      radius: joyRadius,
      zone: new Phaser.Geom.Rectangle(insets.left, zoneTop, width * 0.5 - insets.left, height - zoneTop - insets.bottom * 0.5),
      floating: services.settings.joystickMode === 'floating'
    });

    // Bouton d'action : coin inférieur droit.
    const actionRadius = 46 * u * c;
    this.actionButton.layout(width - insets.right - actionRadius - 26 * u, height - insets.bottom - actionRadius - 34 * u, actionRadius, u);

    // Pause : coin supérieur droit.
    const pauseSize = 46 * u;
    this.pauseButton.setPosition(width - insets.right - pauseSize / 2, insets.top + pauseSize / 2);
    this.pauseButton.resize(pauseSize, pauseSize, 18 * u);

    this.layoutObjective();
    this.areaBanner.setFontSize(Math.round(24 * u)).setPosition(width / 2, insets.top + Math.min(height * 0.18, 110 * u));
    this.toast.setFontSize(Math.round(14 * u)).setPosition(width / 2, insets.top + 24 * u);
    this.fpsText.setFontSize(Math.round(11 * u)).setPosition(width / 2 - 30 * u, height - insets.bottom - 14 * u);
    this.fpsText.setVisible(services.settings.showFps);

    // Boîte de dialogue : en bas, entre les marges, au-dessus de la barre d'accueil.
    const dialogWidth = Math.min(width - insets.left - insets.right - 16 * u, 760 * u);
    this.dialog.layout({
      centerX: width / 2,
      bottom: height - insets.bottom - 8 * u,
      width: dialogWidth,
      unit: u,
      screenWidth: width,
      screenHeight: height
    });

    this.pauseMenu.layout(width, height, u);
    this.settingsPanel.layout(width, height, u);
  }

  update(_time: number, delta: number): void {
    this.dialog.update(delta);
    if (services.settings.showFps) {
      this.fpsTimer += delta;
      if (this.fpsTimer > 500) {
        this.fpsTimer = 0;
        this.fpsText.setText(`${Math.round(this.game.loop.actualFps)} FPS`);
      }
    }
  }
}
