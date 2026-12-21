import Phaser from 'phaser';
import { drawPanel } from './Panel';

/**
 * Fenêtre modale : assombrit l'écran, bloque les appuis vers ce qui est dessous et affiche un panneau
 * centré. Le contenu est reconstruit à chaque changement de taille d'écran, puis réduit si besoin pour
 * tenir à l'écran (téléphone en paysage).
 */
export abstract class Overlay {
  protected readonly root: Phaser.GameObjects.Container;
  protected readonly content: Phaser.GameObjects.Container;
  private readonly dim: Phaser.GameObjects.Rectangle;
  private readonly panel: Phaser.GameObjects.Graphics;
  protected unit = 1;
  protected screenWidth = 1;
  protected screenHeight = 1;

  constructor(protected readonly scene: Phaser.Scene, depth: number) {
    this.dim = scene.add.rectangle(0, 0, 10, 10, 0x0b0705, 0.62).setOrigin(0).setInteractive();
    this.panel = scene.add.graphics();
    this.content = scene.add.container(0, 0);
    this.root = scene.add.container(0, 0, [this.dim, this.panel, this.content]).setDepth(depth).setVisible(false);
    this.root.setDepth(depth);
  }

  get isOpen(): boolean {
    return this.root.visible;
  }

  open(): void {
    this.root.setVisible(true);
    this.rebuild();
  }

  close(): void {
    this.root.setVisible(false);
    this.content.removeAll(true);
  }

  layout(screenWidth: number, screenHeight: number, unit: number): void {
    this.screenWidth = screenWidth;
    this.screenHeight = screenHeight;
    this.unit = unit;
    if (this.isOpen) {
      this.rebuild();
    }
  }

  protected rebuild(): void {
    this.content.removeAll(true);
    this.dim.setSize(this.screenWidth, this.screenHeight);
    if (this.dim.input) {
      this.dim.input.hitArea.setTo(0, 0, this.screenWidth, this.screenHeight);
    }
    const { width, height } = this.buildContent();
    const fit = Math.min(1, (this.screenWidth * 0.94) / width, (this.screenHeight * 0.94) / height);
    drawPanel(this.panel, width, height, this.unit);
    this.panel.setPosition(this.screenWidth / 2, this.screenHeight / 2).setScale(fit);
    this.content.setPosition(this.screenWidth / 2, this.screenHeight / 2).setScale(fit);
  }

  /** Ajoute les éléments au conteneur `content` (centré en 0, 0) et renvoie la taille du panneau. */
  protected abstract buildContent(): { width: number; height: number };
}
