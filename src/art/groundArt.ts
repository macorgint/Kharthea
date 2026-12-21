import { TILE_H, TILE_W } from '../core/config';
import type { GroundType } from '../world/types';
import { createCanvas, createRng, fillPolygon, mix, polygon, rgba, shade, type Point } from './canvasUtils';

export const GROUND_TYPES: GroundType[] = [
  'outer',
  'grass',
  'street',
  'plaza',
  'mosaic',
  'dirt',
  'scorched',
  // V2 (ajoutés à la fin : les index des types de V1 ne changent pas)
  'cobble',
  'flagstone',
  'alley',
  'packed',
  'market',
  'rubbleground',
  'terrace',
  'wood',
  'tiles',
  'roofs'
];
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
  scorched: '#4b3e35',
  cobble: '#8d7c69',
  flagstone: '#cdb894',
  alley: '#9c8468',
  packed: '#b39370',
  market: '#b9805a',
  rubbleground: '#7d6e60',
  terrace: '#d9c4a0',
  wood: '#8a5f3c',
  tiles: '#c9b08a',
  roofs: '#6e5a48'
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

  paintTileV2(ctx, type, variant, rng, base);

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

/** Pavés arrondis (rues de Karthéa). */
function cobbles(ctx: CanvasRenderingContext2D, rng: () => number, base: string, rows: number, jitter: number): void {
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < rows; i++) {
      const u = (i + 0.5 + (j % 2) * 0.5 + (rng() - 0.5) * jitter) / rows;
      const v = (j + 0.5 + (rng() - 0.5) * jitter) / rows;
      const [x, y] = uv(u, v);
      const r = (TILE_W / rows) * 0.32 * (0.8 + rng() * 0.35);
      ctx.fillStyle = rgba('#2a2018', 0.35);
      ctx.beginPath();
      ctx.ellipse(x + 1, y + 1.5, r, r * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = shade(base, (rng() - 0.5) * 0.3);
      ctx.beginPath();
      ctx.ellipse(x, y, r, r * 0.55, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = rgba('#fff3dc', 0.16);
      ctx.beginPath();
      ctx.ellipse(x - r * 0.25, y - r * 0.18, r * 0.5, r * 0.22, 0, 0, Math.PI * 2);
      ctx.fill();
    }
  }
}

function speckle(ctx: CanvasRenderingContext2D, rng: () => number, count: number, colors: string[], alpha: number, size = 2): void {
  for (let i = 0; i < count; i++) {
    const [x, y] = uv(rng(), rng());
    ctx.fillStyle = rgba(colors[Math.floor(rng() * colors.length)], alpha);
    ctx.fillRect(x, y, 1 + rng() * size, 1 + rng() * size * 0.6);
  }
}

function crack(ctx: CanvasRenderingContext2D, rng: () => number, color: string, alpha: number): void {
  let [x, y] = uv(rng(), rng());
  ctx.strokeStyle = rgba(color, alpha);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(x, y);
  for (let k = 0; k < 4; k++) {
    x += (rng() - 0.5) * 22;
    y += (rng() - 0.5) * 10;
    ctx.lineTo(x, y);
  }
  ctx.stroke();
}

/** Sols ajoutés en V2. */
function paintTileV2(ctx: CanvasRenderingContext2D, type: GroundType, variant: number, rng: () => number, base: string): void {
  switch (type) {
    case 'cobble': {
      fillPolygon(ctx, cellPolygon(0, 0, 1, 1), shade(base, -0.35));
      cobbles(ctx, rng, base, 5, 0.25);
      if (variant === 1) {
        // Caniveau central usé.
        ctx.strokeStyle = rgba('#3a2e24', 0.25);
        ctx.lineWidth = 3;
        ctx.beginPath();
        const a = uv(0.5, 0);
        const b = uv(0.5, 1);
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
      }
      if (variant === 2) speckle(ctx, rng, 10, ['#e8d9b8', '#3a2a1e'], 0.4, 2);
      break;
    }
    case 'flagstone': {
      // Grandes dalles irrégulières de calcaire.
      const splits = [0, 0.38 + rng() * 0.2, 1];
      const vsplits = [0, 0.45 + (rng() - 0.5) * 0.2, 1];
      for (let i = 0; i < 2; i++) {
        for (let j = 0; j < 2; j++) {
          const off = j === 1 ? (rng() - 0.5) * 0.15 : 0;
          const pts = cellPolygon(Math.max(0, splits[i] + (i ? off : 0)), vsplits[j], Math.min(1, splits[i + 1] + (i ? 0 : off)), vsplits[j + 1]);
          const g = ctx.createLinearGradient(pts[0][0], pts[0][1], pts[2][0], pts[2][1]);
          const tone = (rng() - 0.5) * 0.12;
          g.addColorStop(0, shade(base, tone + 0.07));
          g.addColorStop(1, shade(base, tone - 0.06));
          fillPolygon(ctx, pts, g);
          ctx.strokeStyle = rgba('#6b5a44', 0.55);
          ctx.lineWidth = 1.4;
          polygon(ctx, pts);
          ctx.stroke();
        }
      }
      speckle(ctx, rng, 26, ['#8b7558', '#f6ead0'], 0.22, 3);
      if (variant !== 0) crack(ctx, rng, '#5a4a38', 0.4);
      break;
    }
    case 'alley': {
      fillPolygon(ctx, cellPolygon(0, 0, 1, 1), shade(base, -0.05));
      for (let i = 0; i < 9; i++) {
        const [x, y] = uv(rng(), rng());
        const r = 5 + rng() * 9;
        ctx.fillStyle = shade(base, (rng() - 0.3) * 0.25);
        ctx.beginPath();
        ctx.ellipse(x, y, r, r * 0.5, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = rgba('#3e3024', 0.3);
        ctx.lineWidth = 1;
        ctx.stroke();
      }
      speckle(ctx, rng, 40, ['#5a4632', '#d6c2a0'], 0.3, 2);
      break;
    }
    case 'packed': {
      for (let i = 0; i < 6; i++) {
        const [x, y] = uv(rng(), rng());
        const g = ctx.createRadialGradient(x, y, 0, x, y, 30);
        g.addColorStop(0, rgba(rng() < 0.5 ? '#8c6c4c' : '#d2b48e', 0.35));
        g.addColorStop(1, rgba('#8c6c4c', 0));
        ctx.fillStyle = g;
        ctx.fillRect(x - 30, y - 30, 60, 60);
      }
      speckle(ctx, rng, 50, ['#6e5034', '#e0c8a0', '#8a6a4a'], 0.45, 2);
      if (variant === 2) {
        for (let i = 0; i < 4; i++) {
          const [x, y] = uv(rng(), rng());
          ctx.fillStyle = rgba('#d8c070', 0.6);
          ctx.fillRect(x, y, 6, 1);
        }
      }
      break;
    }
    case 'market': {
      // Carreaux de terre cuite en damier avec joints clairs.
      const n = 4;
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          const pts = cellPolygon(i / n + 0.012, j / n + 0.012, (i + 1) / n - 0.012, (j + 1) / n - 0.012);
          const odd = (i + j) % 2 === 1;
          fillPolygon(ctx, pts, shade(odd ? base : mix(base, '#d8a070', 0.4), (rng() - 0.5) * 0.14));
        }
      }
      ctx.strokeStyle = rgba('#e8d6b0', 0.5);
      ctx.lineWidth = 1.5;
      for (let k = 0; k <= n; k++) {
        const a = uv(k / n, 0);
        const b = uv(k / n, 1);
        const c = uv(0, k / n);
        const d = uv(1, k / n);
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.moveTo(c[0], c[1]);
        ctx.lineTo(d[0], d[1]);
        ctx.stroke();
      }
      speckle(ctx, rng, 14, ['#5a3220'], 0.25, 3);
      break;
    }
    case 'rubbleground': {
      fillPolygon(ctx, cellPolygon(0, 0, 1, 1), shade(base, -0.1));
      cobbles(ctx, rng, '#7a6c5c', 4, 0.6);
      for (let i = 0; i < 16; i++) {
        const [x, y] = uv(rng(), rng());
        const s = 2 + rng() * 6;
        fillPolygon(ctx, [[x - s, y], [x - s * 0.2, y - s * 0.7], [x + s, y - s * 0.2], [x + s * 0.4, y + s * 0.4]], mix('#bfae94', '#4e4034', rng()));
      }
      // Pas de taches sombres ici : elles marquaient les bords des tuiles (les brûlures sont des décors).
      speckle(ctx, rng, 30, ['#e6dccb', '#2a1e16'], 0.35, 2);
      break;
    }
    case 'terrace': {
      fillPolygon(ctx, cellPolygon(0.02, 0.02, 0.98, 0.98), shade(base, (rng() - 0.5) * 0.06));
      ctx.strokeStyle = rgba('#8a7458', 0.4);
      ctx.lineWidth = 1;
      polygon(ctx, cellPolygon(0.02, 0.02, 0.98, 0.98));
      ctx.stroke();
      speckle(ctx, rng, 20, ['#a08868', '#fff6e0'], 0.25, 3);
      break;
    }
    case 'wood': {
      const n = 6;
      for (let i = 0; i < n; i++) {
        const pts = cellPolygon(i / n, 0, (i + 1) / n, 1);
        fillPolygon(ctx, pts, shade(base, (rng() - 0.5) * 0.22));
        ctx.strokeStyle = rgba('#2a180c', 0.5);
        ctx.lineWidth = 1.2;
        polygon(ctx, pts);
        ctx.stroke();
        const cut = rng();
        const a = uv(i / n, cut);
        const b = uv((i + 1) / n, cut);
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
      }
      speckle(ctx, rng, 20, ['#3a2414', '#c08a5a'], 0.25, 4);
      break;
    }
    case 'tiles': {
      const n = 2;
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < n; j++) {
          const pts = cellPolygon(i / n + 0.02, j / n + 0.02, (i + 1) / n - 0.02, (j + 1) / n - 0.02);
          fillPolygon(ctx, pts, shade(base, (rng() - 0.5) * 0.08));
          const c = uv((i + 0.5) / n, (j + 0.5) / n);
          ctx.fillStyle = rgba((i + j) % 2 ? '#2f6f73' : '#9a4a2e', 0.55);
          ctx.beginPath();
          ctx.moveTo(c[0], c[1] - 7);
          ctx.lineTo(c[0] + 12, c[1]);
          ctx.lineTo(c[0], c[1] + 7);
          ctx.lineTo(c[0] - 12, c[1]);
          ctx.closePath();
          ctx.fill();
        }
      }
      break;
    }
    case 'roofs': {
      // Toits-terrasses lointains vus d'en haut (ville qui continue hors de la zone praticable).
      fillPolygon(ctx, cellPolygon(0, 0, 1, 1), shade(base, -0.25));
      const inset = 0.08 + rng() * 0.08;
      fillPolygon(ctx, cellPolygon(inset, inset, 1 - inset, 1 - inset), shade(base, (rng() - 0.5) * 0.2));
      fillPolygon(ctx, cellPolygon(inset + 0.06, inset + 0.06, 1 - inset, 1 - inset), shade(base, -0.12));
      for (let i = 0; i < 3; i++) {
        const [x, y] = uv(0.25 + rng() * 0.5, 0.25 + rng() * 0.5);
        ctx.fillStyle = rgba('#a05a36', 0.8);
        ctx.beginPath();
        ctx.ellipse(x, y - 3, 3, 4, 0, 0, Math.PI * 2);
        ctx.fill();
      }
      if (variant === 1) {
        ctx.fillStyle = rgba('#c9a46a', 0.6);
        fillPolygon(ctx, cellPolygon(0.3, 0.3, 0.7, 0.62), rgba('#c96a3a', 0.55));
      }
      break;
    }
    default:
      break;
  }
}
