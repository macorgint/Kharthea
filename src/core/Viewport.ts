import { MAX_DEVICE_PIXEL_RATIO } from './config';

/**
 * Informations sur l'écran physique : taille CSS, ratio de pixels et marges de sécurité (encoche, barre d'accueil).
 *
 * Le jeu est rendu à la résolution réelle de l'écran (taille CSS × ratio de pixels) pour rester net sur
 * les écrans Retina. Toutes les tailles d'interface sont donc exprimées en « pixels CSS » puis multipliées
 * par `Viewport.pixelRatio`.
 */
export interface SafeInsets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

class ViewportInfo {
  pixelRatio = 1;
  cssWidth = 1;
  cssHeight = 1;
  /** Marges de sécurité en pixels CSS. */
  readonly insets: SafeInsets = { top: 0, right: 0, bottom: 0, left: 0 };

  measure(): void {
    this.pixelRatio = Math.min(window.devicePixelRatio || 1, MAX_DEVICE_PIXEL_RATIO);
    const visual = window.visualViewport;
    const width = visual ? visual.width : window.innerWidth;
    const height = visual ? visual.height : window.innerHeight;
    this.cssWidth = Math.max(1, Math.round(width));
    this.cssHeight = Math.max(1, Math.round(height));

    const probe = document.getElementById('safe-area-probe');
    if (probe) {
      const style = window.getComputedStyle(probe);
      this.insets.top = parseFloat(style.paddingTop) || 0;
      this.insets.right = parseFloat(style.paddingRight) || 0;
      this.insets.bottom = parseFloat(style.paddingBottom) || 0;
      this.insets.left = parseFloat(style.paddingLeft) || 0;
    }
  }

  /** Largeur du canvas en pixels physiques. */
  get pixelWidth(): number {
    return Math.round(this.cssWidth * this.pixelRatio);
  }

  /** Hauteur du canvas en pixels physiques. */
  get pixelHeight(): number {
    return Math.round(this.cssHeight * this.pixelRatio);
  }

  get isPortrait(): boolean {
    return this.cssHeight > this.cssWidth;
  }

  get isTouchDevice(): boolean {
    return 'ontouchstart' in window || navigator.maxTouchPoints > 0;
  }
}

export const Viewport = new ViewportInfo();
