import Phaser from 'phaser';
import { Fonts } from '../core/config';
import { services } from '../core/services';
import type { GameSettings } from '../core/GameSettings';
import { Button } from './Button';
import { Overlay } from './Overlay';
import { UiColors } from './layout';

interface Row {
  label: string;
  value: () => string;
  previous: () => void;
  next: () => void;
}

/** Fenêtre des paramètres, partagée par le menu principal et le menu de pause. */
export class SettingsPanel extends Overlay {
  private confirmingErase = false;

  constructor(scene: Phaser.Scene, depth: number, private readonly onClose: () => void, private readonly onSaveErased?: () => void) {
    super(scene, depth);
  }

  override open(): void {
    this.confirmingErase = false;
    super.open();
  }

  private update(patch: Partial<GameSettings>): void {
    services.updateSettings(patch);
    this.rebuild();
  }

  protected buildContent(): { width: number; height: number } {
    const u = this.unit;
    const s = services.settings;
    const width = 460 * u;
    const rowH = 50 * u;
    const rows: Row[] = [
      {
        label: 'Musique',
        value: () => `${s.musicVolume}`,
        previous: () => this.update({ musicVolume: Math.max(0, s.musicVolume - 1) }),
        next: () => this.update({ musicVolume: Math.min(10, s.musicVolume + 1) })
      },
      {
        label: 'Effets sonores',
        value: () => `${s.sfxVolume}`,
        previous: () => this.update({ sfxVolume: Math.max(0, s.sfxVolume - 1) }),
        next: () => this.update({ sfxVolume: Math.min(10, s.sfxVolume + 1) })
      },
      {
        label: 'Taille des contrôles',
        value: () => (s.controlsSize === 'large' ? 'Grande' : 'Normale'),
        previous: () => this.update({ controlsSize: s.controlsSize === 'large' ? 'normal' : 'large' }),
        next: () => this.update({ controlsSize: s.controlsSize === 'large' ? 'normal' : 'large' })
      },
      {
        label: 'Joystick',
        value: () => (s.joystickMode === 'fixed' ? 'Fixe' : 'Flottant'),
        previous: () => this.update({ joystickMode: s.joystickMode === 'fixed' ? 'floating' : 'fixed' }),
        next: () => this.update({ joystickMode: s.joystickMode === 'fixed' ? 'floating' : 'fixed' })
      },
      {
        label: 'Afficher les FPS',
        value: () => (s.showFps ? 'Oui' : 'Non'),
        previous: () => this.update({ showFps: !s.showFps }),
        next: () => this.update({ showFps: !s.showFps })
      }
    ];

    const titleH = 64 * u;
    const footerH = 2 * 58 * u + 34 * u;
    const height = titleH + rows.length * rowH + footerH;
    let y = -height / 2;

    const title = this.scene.add
      .text(0, y + 36 * u, 'Paramètres', { fontFamily: Fonts.title, fontSize: `${Math.round(26 * u)}px`, color: UiColors.goldText })
      .setOrigin(0.5);
    this.content.add(title);
    y += titleH;

    const arrowSize = 40 * u;
    for (const row of rows) {
      const cy = y + rowH / 2;
      const label = this.scene.add
        .text(-width / 2 + 28 * u, cy, row.label, { fontFamily: Fonts.ui, fontSize: `${Math.round(16 * u)}px`, color: UiColors.text })
        .setOrigin(0, 0.5);
      const valueX = width / 2 - 28 * u - arrowSize * 1.5 - 40 * u;
      const value = this.scene.add
        .text(valueX + arrowSize / 2 + 40 * u, cy, row.value(), { fontFamily: Fonts.ui, fontSize: `${Math.round(16 * u)}px`, color: UiColors.goldText })
        .setOrigin(0.5);
      const prev = new Button(this.scene, valueX, cy, { width: arrowSize, height: arrowSize, label: '◀', fontSize: 14 * u, onClick: row.previous });
      const next = new Button(this.scene, width / 2 - 28 * u - arrowSize / 2, cy, { width: arrowSize, height: arrowSize, label: '▶', fontSize: 14 * u, onClick: row.next });
      this.content.add([label, value, prev, next]);
      y += rowH;
    }

    y += 18 * u;
    const buttonW = width - 56 * u;
    const buttonH = 48 * u;
    const hasSave = services.save.hasSave();
    const eraseLabel = this.confirmingErase ? 'Confirmer : effacer la partie ?' : 'Effacer la sauvegarde';
    const erase = new Button(this.scene, 0, y + buttonH / 2, {
      width: buttonW,
      height: buttonH,
      label: hasSave ? eraseLabel : 'Aucune sauvegarde',
      fontSize: 16 * u,
      variant: 'danger',
      onClick: () => {
        if (!this.confirmingErase) {
          this.confirmingErase = true;
          this.rebuild();
          return;
        }
        services.save.deleteGame();
        this.confirmingErase = false;
        this.onSaveErased?.();
        this.rebuild();
      }
    }).setEnabled(hasSave);
    y += 58 * u;
    const close = new Button(this.scene, 0, y + buttonH / 2, {
      width: buttonW,
      height: buttonH,
      label: 'Fermer',
      fontSize: 18 * u,
      variant: 'primary',
      onClick: () => {
        this.close();
        this.onClose();
      }
    });
    this.content.add([erase, close]);
    return { width, height };
  }
}
