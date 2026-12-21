import { Viewport } from '../core/Viewport';
import { services } from '../core/services';

/**
 * Unité d'interface : 1 « point » d'interface en pixels du canvas. Elle tient compte de la densité de
 * l'écran et de sa taille, pour garder des contrôles confortables du téléphone à la tablette.
 */
export function uiUnit(): number {
  const shortSide = Math.min(Viewport.cssWidth, Viewport.cssHeight);
  const sizeFactor = Math.min(1.3, Math.max(0.85, shortSide / 420));
  return Viewport.pixelRatio * sizeFactor;
}

/** Facteur supplémentaire pour les contrôles tactiles (paramètre « Taille des contrôles »). */
export function controlsFactor(): number {
  return services.settings.controlsSize === 'large' ? 1.2 : 1;
}

export interface Insets {
  top: number;
  right: number;
  bottom: number;
  left: number;
}

/** Marges de sécurité en pixels du canvas (encoche, coins arrondis, barre d'accueil), avec un minimum. */
export function safeInsets(minimumCss = 12): Insets {
  const r = Viewport.pixelRatio;
  const i = Viewport.insets;
  return {
    top: Math.max(i.top, minimumCss) * r,
    right: Math.max(i.right, minimumCss) * r,
    bottom: Math.max(i.bottom, minimumCss) * r,
    left: Math.max(i.left, minimumCss) * r
  };
}

export const UiColors = {
  panel: 0x1d140f,
  panelBorder: 0xc99a52,
  panelInner: 0x2a1d15,
  gold: 0xf0c46a,
  goldText: '#f3d9a4',
  text: '#f6ead2',
  textDim: '#b9a888',
  primary: 0x2f6f73,
  primaryLight: 0x4f9a9a,
  danger: 0x8c2f2a,
  disabled: 0x3d3530
} as const;
