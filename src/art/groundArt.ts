import { TILE_H, TILE_W } from '../core/config';
import type { GroundType } from '../world/types';
import { createCanvas, createRng, fillPolygon, mix, polygon, rgba, shade, type Point } from './canvasUtils';

export const GROUND_TYPES: GroundType[] = ['outer', 'grass', 'street', 'plaza', 'mosaic', 'dirt', 'scorched'];
export const GROUND_VARIANTS = 3;
export const GROUND_TILESET = {
  columns: 7,
  margin: 2,
  spacing: 4
};

export interface GroundTileset {
  canvas: HTMLCanvasElement;
  columns: number;
  tileCount: number;
  margin: number;
  spacing: number;
}

/** Index (à partir de 0) d'une tuile de sol dans le jeu de tuiles. */
export function groundTileIndex(type: GroundType, variant: number): number {
  return GROUND_TYPES.indexOf(type) * GROUND_VARIANTS + (variant % GROUND_VARIANTS);
}

const BASE_COLORS: Record<GroundType, string> = {
  outer: '#6d5a43',
  grass: '#97a65a',
  street: '#a89a84',
  plaza: '#d8c6a2',
  mosaic: '#d2bb92',
  dirt: '#a57f58',
  scorched: '#4b3e35'
};

/** Coordonnées locales (u, v ∈ [0, 1]) d'un losange de tuile vers les pixels de la cellule. */
function uv(u: number, v: number): Point {
  return [TILE_W / 2 + (u - v) * (TILE_W / 2), (u + v) * (TILE_H / 2)];
}

function cellPolygon(u0: number, v0: number, u1: number, v1: number): Point[] {
  return [uv(u0, v0), uv(u1, v0), uv(u1, v1), uv(u0, v1)];
}

function paintTile(ctx: CanvasRenderingContext2D, type: GroundType, variant: number): void {
  const rng = createRng(GROUND_TYPES.indexOf(type) * 97 + variant * 13 + 1);
  const base = BASE_COLORS[type];
  // Losange légèrement agrandi pour éviter les jointures visibles entre tuiles.
  const diamond: Point[] = [
    [TILE_W / 2, -1],
    [TILE_W + 1, TILE_H / 2],
    [TILE_W / 2, TILE_H + 1],
    [-1, TILE_H / 2]
  ];
  ctx.save();
  polygon(ctx, diamond);
  ctx.clip();
  fillPolygon(ctx, diamond, shade(base, (rng() - 0.5) * 0.06));

  switch (type) {
    case 'grass': {
      for (let i = 0; i < 70; i++) {
        const [x, y] = uv(rng(), rng());
        ctx.strokeStyle = mix('#6f8a3c', '#c2b469', rng());
        ctx.lineWidth = 1.2;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (rng() - 0.5) * 4, y - 3 - rng() * 4);
        ctx.stroke();
      }
      for (let i = 0; i < 8; i++) {
        const [x, y] = uv(rng(), rng());
        ctx.fillStyle = rgba('#3f5225', 0.25);
        ctx.beginPath();
        ctx.ellipse(x, y, 6 + rng() * 8, 3 + rng() * 3, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (variant === 2) {
        for (let i = 0; i < 5; i++) {
          const [x, y] = uv(0.2 + rng() * 0.6, 0.2 + rng() * 0.6);
          ctx.fillStyle = ['#f1e3a1', '#e8a0b0', '#ffffff'][i % 3];
          ctx.fillRect(x, y, 2, 2);
        }
      }
      break;
    }
    case 'street': {
      const n = 3;
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          const offset = (j % 2) * 0.5 / n;
          const u0 = Math.max(0, i / n - offset);
          const u1 = Math.min(1, (i + 1) / n - offset);
          const pts = cellPolygon(u0, j / n, u1 <= u0 ? 1 : u1, (j + 1) / n);
          fillPolygon(ctx, pts, shade(base, (rng() - 0.5) * 0.18));
          ctx.strokeStyle = rgba('#4a3f33', 0.45);
          ctx.lineWidth = 1.5;
          polygon(ctx, pts);
          ctx.stroke();
        }
      }
      for (let i = 0; i < 20; i++) {
        const [x, y] = uv(rng(), rng());
        ctx.fillStyle = rgba('#000000', 0.08);
        ctx.fillRect(x, y, 2, 1);
      }
      break;
    }
    case 'plaza': {
      const pts = cellPolygon(0.03, 0.03, 0.97, 0.97);
      const g = ctx.createLinearGradient(0, 0, TILE_W, TILE_H);
      g.addColorStop(0, shade(base, 0.08));
      g.addColorStop(1, shade(base, -0.06));
      fillPolygon(ctx, pts, g);
      ctx.strokeStyle = rgba('#7d6a50', 0.55);
      ctx.lineWidth = 1.5;
      polygon(ctx, pts);
      ctx.stroke();
      for (let i = 0; i < 14; i++) {
        const [x, y] = uv(rng(), rng());
        ctx.fillStyle = rgba('#8b7558', 0.18);
        ctx.fillRect(x, y, 3, 1);
      }
      break;
    }
    case 'mosaic': {
      const colors = ['#2f7f86', '#c9743f', '#e8d6a8', '#7a2f3a'];
      for (let k = 0; k < 4; k++) {
        const inset = k * 0.12;
        fillPolygon(ctx, cellPolygon(inset, inset, 1 - inset, 1 - inset), shade(colors[(k + variant) % colors.length], (rng() - 0.5) * 0.08));
      }
      ctx.fillStyle = '#f2e6c4';
      const [cx, cy] = uv(0.5, 0.5);
      ctx.beginPath();
      ctx.ellipse(cx, cy, 6, 3, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = rgba('#3a2c20', 0.35);
      ctx.lineWidth = 1;
      polygon(ctx, cellPolygon(0, 0, 1, 1));
      ctx.stroke();
      break;
    }
    case 'dirt': {
      for (let i = 0; i < 30; i++) {
        const [x, y] = uv(rng(), rng());
        ctx.fillStyle = mix('#6e5034', '#c9a37a', rng());
        ctx.beginPath();
        ctx.ellipse(x, y, 1 + rng() * 2.5, 0.8 + rng() * 1.5, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < 2; i++) {
        const [x, y] = uv(rng(), rng());
        ctx.strokeStyle = rgba('#5a4028', 0.3);
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x - 20, y);
        ctx.quadraticCurveTo(x, y + 4, x + 22, y - 2);
        ctx.stroke();
      }
      break;
    }
    case 'scorched': {
      for (let i = 0; i < 40; i++) {
        const [x, y] = uv(rng(), rng());
        ctx.fillStyle = mix('#241a15', '#7a6a5e', rng());
        ctx.fillRect(x, y, 1 + rng() * 3, 1 + rng() * 2);
      }
      for (let i = 0; i < 3; i++) {
        const [x, y] = uv(0.2 + rng() * 0.6, 0.2 + rng() * 0.6);
        const g = ctx.createRadialGradient(x, y, 0, x, y, 18);
        g.addColorStop(0, rgba('#120a06', 0.5));
        g.addColorStop(1, rgba('#120a06', 0));
        ctx.fillStyle = g;
        ctx.fillRect(x - 18, y - 18, 36, 36);
      }
      if (variant === 1) {
        const [x, y] = uv(0.5, 0.5);
        ctx.fillStyle = rgba('#ff8a3a', 0.7);
        ctx.fillRect(x, y, 2, 2);
      }
      break;
    }
    case 'outer': {
      for (let i = 0; i < 26; i++) {
        const [x, y] = uv(rng(), rng());
        ctx.fillStyle = mix('#4f3f2e', '#8c7658', rng());
        ctx.beginPath();
        ctx.ellipse(x, y, 2 + rng() * 4, 1 + rng() * 2, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      for (let i = 0; i < 18; i++) {
        const [x, y] = uv(rng(), rng());
        ctx.strokeStyle = mix('#6b7036', '#9a8f55', rng());
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(x, y);
        ctx.lineTo(x + (rng() - 0.5) * 3, y - 3);
        ctx.stroke();
      }
      break;
    }
  }

  // Ombrage léger du bord inférieur pour donner du relief.
  const g = ctx.createLinearGradient(0, 0, 0, TILE_H);
  g.addColorStop(0, 'rgba(255,255,255,0.04)');
  g.addColorStop(1, 'rgba(0,0,0,0.06)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, TILE_W, TILE_H);
  ctx.restore();
}

/** Génère le jeu de tuiles du sol (toutes les variantes de chaque type). */
export function paintGroundTileset(): GroundTileset {
  const { columns, margin, spacing } = GROUND_TILESET;
  const tileCount = GROUND_TYPES.length * GROUND_VARIANTS;
  const rows = Math.ceil(tileCount / columns);
  const width = margin * 2 + columns * TILE_W + (columns - 1) * spacing;
  const height = margin * 2 + rows * TILE_H + (rows - 1) * spacing;
  const { canvas, ctx } = createCanvas(width, height);
  for (let index = 0; index < tileCount; index++) {
    const col = index % columns;
    const row = Math.floor(index / columns);
    ctx.save();
    ctx.translate(margin + col * (TILE_W + spacing), margin + row * (TILE_H + spacing));
    ctx.beginPath();
    ctx.rect(0, 0, TILE_W, TILE_H);
    ctx.clip();
    paintTile(ctx, GROUND_TYPES[Math.floor(index / GROUND_VARIANTS)], index % GROUND_VARIANTS);
    ctx.restore();
  }
  return { canvas, columns, tileCount, margin, spacing };
}

export function groundBaseColor(type: GroundType): string {
  return BASE_COLORS[type];
}
