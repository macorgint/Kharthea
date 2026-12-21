import Phaser from 'phaser';
import { Viewport } from './core/Viewport';
import { BootScene } from './scenes/BootScene';
import { MenuScene } from './scenes/MenuScene';
import { WorldScene } from './scenes/WorldScene';
import { UIScene } from './scenes/UIScene';

/**
 * Point d'entrée. Le canvas est rendu à la résolution physique de l'écran (taille CSS × ratio de pixels,
 * plafonné à 2) puis affiché à la taille CSS : le rendu reste net sur les écrans Retina.
 */
Viewport.measure();

const game = new Phaser.Game({
  type: Phaser.AUTO,
  parent: 'game',
  backgroundColor: '#120c0a',
  scale: {
    mode: Phaser.Scale.NONE,
    width: Viewport.pixelWidth,
    height: Viewport.pixelHeight,
    zoom: 1 / Viewport.pixelRatio,
    autoCenter: Phaser.Scale.NO_CENTER
  },
  input: {
    activePointers: 3
  },
  render: {
    antialias: true,
    powerPreference: 'high-performance'
  },
  disableContextMenu: true,
  scene: [BootScene, MenuScene, WorldScene, UIScene]
});

function applyViewport(): void {
  Viewport.measure();
  const scale = game.scale;
  scale.zoom = 1 / Viewport.pixelRatio;
  if (scale.width !== Viewport.pixelWidth || scale.height !== Viewport.pixelHeight) {
    scale.resize(Viewport.pixelWidth, Viewport.pixelHeight);
  }
  const canvas = game.canvas;
  if (canvas) {
    const cssWidth = `${Viewport.cssWidth}px`;
    const cssHeight = `${Viewport.cssHeight}px`;
    if (canvas.style.width !== cssWidth || canvas.style.height !== cssHeight) {
      canvas.style.width = cssWidth;
      canvas.style.height = cssHeight;
      scale.refresh();
    }
  }
}

let resizeFrame = 0;
function scheduleViewportUpdate(): void {
  cancelAnimationFrame(resizeFrame);
  resizeFrame = requestAnimationFrame(applyViewport);
}

game.events.once(Phaser.Core.Events.READY, applyViewport);
window.addEventListener('resize', scheduleViewportUpdate);
window.addEventListener('orientationchange', () => window.setTimeout(scheduleViewportUpdate, 250));
window.visualViewport?.addEventListener('resize', scheduleViewportUpdate);

// Empêche le zoom par pincement et le défilement élastique de Safari iOS.
document.addEventListener('gesturestart', (event) => event.preventDefault(), { passive: false });
document.addEventListener('touchmove', (event) => event.preventDefault(), { passive: false });

// Accès de débogage en développement uniquement (console du navigateur : window.__infinia).
if (import.meta.env.DEV) {
  (window as unknown as { __infinia: Phaser.Game }).__infinia = game;
}

// Outil de mise au point (serveur de développement uniquement) : accès au jeu depuis la console.
if (import.meta.env.DEV) {
  (window as unknown as { __game: Phaser.Game }).__game = game;
}
