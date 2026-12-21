import { createCanvas, createRng } from './canvasUtils';

/** Textures d'effets de la V2 (flammes animées, halos, cendres, fumée dense, lueur d'horizon). */
export const FxKeys = {
  flame: 'fx-flame',
  glow: 'fx-glow',
  ash: 'fx-ash',
  smoke: 'fx-smoke',
  horizon: 'fx-horizon',
  dust: 'fx-dust',
  shadow: 'fx-shadow'
} as const;

export const FLAME_FRAMES = 6;
export const FLAME_SIZE = { width: 48, height: 80 };

/** Flamme peinte à la main : 6 images, langues de feu décalées (boucle). */
function paintFlames(): { canvas: HTMLCanvasElement; frames: { name: string; x: number }[] } {
  const { width, height } = FLAME_SIZE;
  const { canvas, ctx } = createCanvas(width * FLAME_FRAMES, height);
  const frames: { name: string; x: number }[] = [];
  const rng = createRng(77);
  const offsets = Array.from({ length: 5 }, () => rng() * Math.PI * 2);
  for (let f = 0; f < FLAME_FRAMES; f++) {
    const ox = f * width;
    const t = (f / FLAME_FRAMES) * Math.PI * 2;
    const layers: [string, number, number][] = [
      ['rgba(190,60,20,0.85)', 1, 1],
      ['rgba(255,140,40,0.9)', 0.72, 0.82],
      ['rgba(255,220,120,0.95)', 0.42, 0.55]
    ];
    for (const [color, scaleW, scaleH] of layers) {
      ctx.fillStyle = color;
      for (let tongue = 0; tongue < 3; tongue++) {
        const phase = t + offsets[tongue];
        const cx = ox + width / 2 + (tongue - 1) * 8 * scaleW + Math.sin(phase) * 3;
        const h = (height - 14) * scaleH * (0.75 + 0.25 * Math.sin(phase * 1 + tongue));
        const w = 13 * scaleW * (tongue === 1 ? 1.25 : 0.9);
        const base = height - 6;
        const tipX = cx + Math.sin(phase + 1.3) * 6;
        ctx.beginPath();
        ctx.moveTo(cx - w, base);
        ctx.bezierCurveTo(cx - w * 1.1, base - h * 0.45, tipX - w * 0.3, base - h * 0.75, tipX, base - h);
        ctx.bezierCurveTo(tipX + w * 0.3, base - h * 0.75, cx + w * 1.1, base - h * 0.45, cx + w, base);
        ctx.closePath();
        ctx.fill();
      }
    }
    frames.push({ name: `flame-${f}`, x: ox });
  }
  return { canvas, frames };
}

function radial(size: number, stops: [number, string][]): HTMLCanvasElement {
  const { canvas, ctx } = createCanvas(size, size);
  const g = ctx.createRadialGradient(size / 2, size / 2, 0, size / 2, size / 2, size / 2);
  for (const [at, color] of stops) g.addColorStop(at, color);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  return canvas;
}

/** Fumée : bouffée irrégulière (plusieurs lobes) plutôt qu'un simple disque. */
function paintSmoke(): HTMLCanvasElement {
  const size = 96;
  const { canvas, ctx } = createCanvas(size, size);
  const rng = createRng(31);
  for (let i = 0; i < 9; i++) {
    const x = size / 2 + (rng() - 0.5) * 34;
    const y = size / 2 + (rng() - 0.5) * 26;
    const r = 16 + rng() * 18;
    const g = ctx.createRadialGradient(x, y, 0, x, y, r);
    g.addColorStop(0, 'rgba(255,255,255,0.32)');
    g.addColorStop(0.6, 'rgba(255,255,255,0.14)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  return canvas;
}

/** Lueur d'incendie à l'horizon (dégradé vertical, se répète horizontalement). */
function paintHorizon(): HTMLCanvasElement {
  const { canvas, ctx } = createCanvas(64, 256);
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, 'rgba(255,255,255,0)');
  g.addColorStop(0.55, 'rgba(255,255,255,0.35)');
  g.addColorStop(1, 'rgba(255,255,255,1)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 64, 256);
  return canvas;
}

function paintAsh(): HTMLCanvasElement {
  const { canvas, ctx } = createCanvas(8, 8);
  ctx.fillStyle = 'rgba(255,255,255,0.9)';
  ctx.beginPath();
  ctx.moveTo(1, 4);
  ctx.lineTo(4, 1);
  ctx.lineTo(7, 3);
  ctx.lineTo(5, 7);
  ctx.closePath();
  ctx.fill();
  return canvas;
}

export interface FxTextures {
  canvases: Record<string, HTMLCanvasElement>;
  flame: { canvas: HTMLCanvasElement; frames: { name: string; x: number }[] };
}

export function paintFxV2(): FxTextures {
  return {
    canvases: {
      [FxKeys.glow]: radial(128, [
        [0, 'rgba(255,255,255,0.85)'],
        [0.25, 'rgba(255,255,255,0.42)'],
        [0.6, 'rgba(255,255,255,0.12)'],
        [1, 'rgba(255,255,255,0)']
      ]),
      [FxKeys.dust]: radial(32, [
        [0, 'rgba(255,255,255,0.5)'],
        [1, 'rgba(255,255,255,0)']
      ]),
      [FxKeys.shadow]: radial(64, [
        [0, 'rgba(20,10,6,0.45)'],
        [0.7, 'rgba(20,10,6,0.25)'],
        [1, 'rgba(20,10,6,0)']
      ]),
      [FxKeys.ash]: paintAsh(),
      [FxKeys.smoke]: paintSmoke(),
      [FxKeys.horizon]: paintHorizon()
    },
    flame: paintFlames()
  };
}
