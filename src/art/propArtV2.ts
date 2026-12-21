import { TILE_H, TILE_W } from '../core/config';
import type { PropArtV2 } from '../world/types';
import type { PaintedObject } from './buildingArt';
import { createCanvas, createRng, ellipse, fillPolygon, IsoPen, mix, polygon, rgba, shade, softShadow, type Point } from './canvasUtils';

/**
 * Décors de Karthéa ajoutés en V2 : marché, vie quotidienne, guerre, ruines, intérieurs.
 * Graphismes provisoires dessinés en code ; chaque type peut être remplacé par une vraie image
 * chargée sous la clé `obj-<type>`.
 */

const HALF_W = TILE_W / 2;
const HALF_H = TILE_H / 2;
const MARGIN = 28;

const TOP_SPACE: Record<PropArtV2['painter'], number> = {
  jars: 70,
  sacks: 60,
  bundles: 60,
  'crates-stack': 100,
  'spice-stall': 120,
  'cloth-stall': 130,
  'pottery-stall': 110,
  'produce-stall': 120,
  'market-canopy': 170,
  arch: 230,
  passage: 250,
  'cloth-line': 190,
  'lantern-line': 190,
  pennants: 200,
  noticeboard: 110,
  'poster-wall': 90,
  'sandbag-wall': 60,
  'debris-barricade': 90,
  checkpoint: 130,
  watchtower: 260,
  tent: 110,
  'med-tent': 130,
  cots: 40,
  stretcher: 30,
  'supply-stack': 110,
  'crystal-crate': 70,
  'spear-rack': 110,
  handcart: 80,
  wagon: 130,
  well: 120,
  brazier: 90,
  'broken-column': 60,
  'ruin-wall': 160,
  'ruin-corner': 170,
  beams: 40,
  'rubble-pile': 70,
  scorch: 10,
  shards: 10,
  rug: 10,
  puddle: 10,
  bench: 40,
  table: 60,
  loom: 110,
  anvil: 50,
  kiln: 150,
  trough: 40,
  hay: 50,
  'planter-big': 150,
  monument: 320,
  terrace: 60,
  stairs: 60,
  'cypress-young': 170,
  fig: 190,
  'vine-pergola': 150,
  'warning-sign': 100,
  'rope-barrier': 60,
  'fire-ruin': 60,
  'room-shell': 220,
  shelf: 110,
  bedroll: 20,
  curtain: 130
};

type Colors = { top: string; left: string; right: string };

function woodColors(base = '#8a5a34'): Colors {
  return { top: shade(base, 0.15), left: base, right: shade(base, -0.28) };
}

function stoneColors(base = '#cdb894'): Colors {
  return { top: shade(base, 0.1), left: shade(base, -0.05), right: shade(base, -0.3) };
}

/** Dessine un décor V2 dans une texture. */
export function paintPropV2(art: PropArtV2, fw: number, fh: number, seed: number): PaintedObject {
  const extra = art.painter === 'terrace' || art.painter === 'stairs' ? (art.height ?? 40) : 0;
  const top = TOP_SPACE[art.painter] + MARGIN + extra;
  const width = (fw + fh) * HALF_W + MARGIN * 2;
  const height = (fw + fh) * HALF_H + top + MARGIN;
  const anchorX = MARGIN + fh * HALF_W;
  const anchorY = top;
  const { canvas, ctx } = createCanvas(width, height);
  const pen = new IsoPen(ctx, anchorX, anchorY, HALF_W, HALF_H);
  const rng = createRng(seed);
  const d = new Draw(ctx, pen, rng, fw, fh);
  PAINTERS[art.painter](d, art);
  return { canvas, anchorX, anchorY };
}

/** Outils partagés par les peintres de décors. */
class Draw {
  readonly cx: number;
  readonly cy: number;
  readonly alongX: boolean;
  readonly longSide: number;

  constructor(
    readonly ctx: CanvasRenderingContext2D,
    readonly pen: IsoPen,
    readonly rng: () => number,
    readonly fw: number,
    readonly fh: number
  ) {
    [this.cx, this.cy] = pen.p(fw / 2, fh / 2);
    this.alongX = fw >= fh;
    this.longSide = Math.max(fw, fh);
  }

  /** Point le long du grand axe (t de 0 à 1), décalé de `offset` sur l'axe court. */
  along(t: number, offset = 0, z = 0): Point {
    return this.alongX ? this.pen.p(this.fw * t, this.fh / 2 + offset, z) : this.pen.p(this.fw / 2 + offset, this.fh * t, z);
  }

  alongGrid(t: number, offset = 0): [number, number] {
    return this.alongX ? [this.fw * t, this.fh / 2 + offset] : [this.fw / 2 + offset, this.fh * t];
  }

  /** Point de grille au milieu de l'axe court, à la fraction t du grand axe. */
  alignedEnds(t: number): [number, number] {
    return this.alongGrid(t, 0);
  }

  line(a: Point, b: Point, color: string, width: number): void {
    const ctx = this.ctx;
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
  }

  /** Corde qui pend entre deux points. */
  sag(a: Point, b: Point, sagPx: number, color: string, width: number): Point[] {
    const ctx = this.ctx;
    const pts: Point[] = [];
    for (let i = 0; i <= 16; i++) {
      const t = i / 16;
      pts.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t + Math.sin(t * Math.PI) * sagPx]);
    }
    ctx.strokeStyle = color;
    ctx.lineWidth = width;
    ctx.beginPath();
    pts.forEach((p, i) => (i === 0 ? ctx.moveTo(p[0], p[1]) : ctx.lineTo(p[0], p[1])));
    ctx.stroke();
    return pts;
  }

  post(gx: number, gy: number, z0: number, z1: number, color = '#5a3a22', width = 4): void {
    this.line(this.pen.p(gx, gy, z0), this.pen.p(gx, gy, z1), shade(color, -0.3), width + 1.5);
    this.line(this.pen.p(gx, gy, z0), this.pen.p(gx, gy, z1), color, width);
  }

  jar(x: number, y: number, size: number, color = '#b8643a'): void {
    const ctx = this.ctx;
    softShadow(ctx, x + size * 0.4, y, size * 1.3, size * 0.5, 0.35);
    const g = ctx.createRadialGradient(x - size * 0.4, y - size * 1.4, 1, x, y - size, size * 1.3);
    g.addColorStop(0, shade(color, 0.35));
    g.addColorStop(0.6, color);
    g.addColorStop(1, shade(color, -0.45));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - size * 0.35, y);
    ctx.quadraticCurveTo(x - size * 1.1, y - size * 0.8, x - size * 0.4, y - size * 1.8);
    ctx.lineTo(x - size * 0.3, y - size * 2.1);
    ctx.lineTo(x + size * 0.3, y - size * 2.1);
    ctx.lineTo(x + size * 0.4, y - size * 1.8);
    ctx.quadraticCurveTo(x + size * 1.1, y - size * 0.8, x + size * 0.35, y);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rgba('#2a140a', 0.5);
    ctx.lineWidth = 1;
    ctx.stroke();
    ctx.fillStyle = rgba('#f0e0b0', 0.55);
    ctx.fillRect(x - size * 0.75, y - size * 1.25, size * 1.5, 1.5);
    ctx.fillStyle = shade(color, -0.5);
    ctx.beginPath();
    ctx.ellipse(x, y - size * 2.1, size * 0.3, size * 0.12, 0, 0, Math.PI * 2);
    ctx.fill();
  }

  sack(x: number, y: number, size: number, color = '#b59a6a', fill?: string): void {
    const ctx = this.ctx;
    softShadow(ctx, x + 3, y, size * 1.2, size * 0.45, 0.35);
    const g = ctx.createLinearGradient(x - size, 0, x + size, 0);
    g.addColorStop(0, shade(color, 0.12));
    g.addColorStop(1, shade(color, -0.3));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(x - size, y - 2);
    ctx.quadraticCurveTo(x - size * 1.1, y - size * 1.4, x - size * 0.5, y - size * 1.7);
    ctx.lineTo(x + size * 0.5, y - size * 1.7);
    ctx.quadraticCurveTo(x + size * 1.1, y - size * 1.4, x + size, y - 2);
    ctx.quadraticCurveTo(x, y + 3, x - size, y - 2);
    ctx.fill();
    ctx.strokeStyle = rgba('#3a2a14', 0.45);
    ctx.lineWidth = 1;
    ctx.stroke();
    if (fill) {
      ellipse(this.ctx, x, y - size * 1.7, size * 0.55, size * 0.22, fill);
      ellipse(this.ctx, x - 1, y - size * 1.78, size * 0.3, size * 0.1, rgba('#ffffff', 0.25));
    } else {
      ctx.fillStyle = shade(color, -0.2);
      ctx.fillRect(x - 2, y - size * 1.9, 4, 4);
    }
  }

  crate(gx: number, gy: number, z: number, s = 0.22, hgt = 26, color = '#a07444'): void {
    const { pen, ctx } = this;
    pen.box(gx - s, gy - s, gx + s, gy + s, z, z + hgt, woodColors(color));
    for (const [a, b] of [
      [pen.p(gx - s, gy + s, z + 3), pen.p(gx + s, gy + s, z + hgt - 3)],
      [pen.p(gx + s, gy - s, z + 3), pen.p(gx + s, gy + s, z + hgt - 3)]
    ]) {
      this.line(a, b, rgba('#3a200c', 0.55), 2);
    }
    ctx.strokeStyle = rgba('#2a1608', 0.35);
    ctx.lineWidth = 1;
    polygon(ctx, pen.quad(gx - s, gy - s, gx + s, gy + s, z + hgt));
    ctx.stroke();
  }

  barrel(x: number, y: number, r = 12, hgt = 30): void {
    const ctx = this.ctx;
    softShadow(ctx, x + 5, y + 1, r * 1.6, r * 0.6, 0.35);
    const g = ctx.createLinearGradient(x - r, 0, x + r, 0);
    g.addColorStop(0, '#a06a3a');
    g.addColorStop(0.5, '#7d4f28');
    g.addColorStop(1, '#4e3018');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y, r, r * 0.45, 0, 0, Math.PI);
    ctx.lineTo(x - r, y - hgt);
    ctx.ellipse(x, y - hgt, r, r * 0.45, 0, Math.PI, 0, true);
    ctx.closePath();
    ctx.fill();
    ellipse(ctx, x, y - hgt, r, r * 0.45, '#5c3a1f');
    ctx.strokeStyle = '#3b3b40';
    ctx.lineWidth = 2;
    for (const hy of [-6, -hgt + 7]) {
      ctx.beginPath();
      ctx.ellipse(x, y + hy, r + 0.5, r * 0.45, 0, 0, Math.PI);
      ctx.stroke();
    }
  }

  /** Toile tendue au-dessus d'une zone (auvent d'étal). */
  canopy(x0: number, y0: number, x1: number, y1: number, z: number, colors: [string, string], stripes = 6): void {
    const { ctx, pen } = this;
    for (const [x, y] of [
      [x0, y0],
      [x1, y0],
      [x0, y1],
      [x1, y1]
    ]) {
      this.post(x, y, 0, z, '#5a3a22', 3);
    }
    for (let i = 0; i < stripes; i++) {
      const a = x0 + ((x1 - x0) * i) / stripes;
      const b = x0 + ((x1 - x0) * (i + 1)) / stripes;
      const pts = [pen.p(a, y0, z + 10), pen.p(b, y0, z + 10), pen.p(b, y1, z), pen.p(a, y1, z)];
      fillPolygon(ctx, pts, shade(i % 2 ? colors[1] : colors[0], 0.03));
      fillPolygon(ctx, [pen.p(a, y1, z), pen.p(b, y1, z), pen.p(b, y1, z - 7), pen.p((a + b) / 2, y1, z - 11), pen.p(a, y1, z - 7)], shade(i % 2 ? colors[1] : colors[0], -0.2));
    }
    fillPolygon(ctx, [pen.p(x1, y0, z + 10), pen.p(x1, y1, z), pen.p(x1, y1, z - 6), pen.p(x1, y0, z + 4)], shade(colors[0], -0.35));
  }

  table(x0: number, y0: number, x1: number, y1: number, z: number, cloth?: string): void {
    const { pen } = this;
    for (const [x, y] of [
      [x0 + 0.05, y1 - 0.05],
      [x1 - 0.05, y1 - 0.05],
      [x1 - 0.05, y0 + 0.05]
    ]) {
      this.post(x, y, 0, z, '#4a2e18', 3);
    }
    pen.box(x0, y0, x1, y1, z - 4, z, woodColors('#8a5a34'));
    if (cloth) {
      pen.box(x0 - 0.02, y0 - 0.02, x1 + 0.02, y1 + 0.02, z - 14, z + 1, { top: shade(cloth, 0.1), left: cloth, right: shade(cloth, -0.3) });
    }
  }

  rubble(count: number, spreadX: number, spreadY: number, tones: [string, string], lift = 10): void {
    const { ctx, pen, rng, fw, fh } = this;
    for (let i = 0; i < count; i++) {
      const gx = fw / 2 + (rng() - 0.5) * spreadX;
      const gy = fh / 2 + (rng() - 0.5) * spreadY;
      const [x, y] = pen.p(gx, gy);
      const size = 4 + rng() * 9;
      const l = rng() * lift;
      fillPolygon(ctx, [[x - size, y - l], [x - size * 0.2, y - size - l], [x + size, y - size * 0.5 - l], [x + size * 0.7, y + size * 0.3 - l]], mix(tones[0], tones[1], rng()));
    }
  }
}

type PainterFn = (d: Draw, art: PropArtV2) => void;

/** Hauteurs irrégulières d'un mur effondré : marche aléatoire avec paliers. */
function randomWalk(rng: () => number, count: number, min: number, max: number): number[] {
  const out: number[] = [];
  let z = min + (max - min) * (0.4 + rng() * 0.6);
  for (let i = 0; i < count; i++) {
    if (rng() < 0.6) z += (rng() - 0.55) * (max - min) * 0.4;
    z = Math.max(min, Math.min(max, z));
    out.push(Math.round(z / 8) * 8);
  }
  return out;
}

const CLOTHS = ['#9a3a2e', '#2f6f73', '#c9963a', '#6a3a7a', '#e0d2b0', '#3a5a8a', '#b8643a'];
const SPICES = ['#c9452a', '#e0a030', '#8a4a20', '#d8c060', '#6a7a2a', '#b03020', '#e8d8a0'];

const PAINTERS: Record<PropArtV2['painter'], PainterFn> = {
  jars(d, art) {
    const n = 3 + Math.floor(d.rng() * 3);
    const pts: [number, number, number][] = [];
    for (let i = 0; i < n; i++) {
      const [x, y] = d.pen.p(0.2 + d.rng() * (d.fw - 0.4), 0.2 + d.rng() * (d.fh - 0.4));
      pts.push([x, y, 11 + d.rng() * 8]);
    }
    pts.sort((a, b) => a[1] - b[1]);
    for (const [x, y, s] of pts) d.jar(x, y, s, mix(art.color ?? '#b8643a', d.rng() < 0.3 ? '#2f6f73' : '#d89060', d.rng() * 0.5));
  },
  sacks(d, art) {
    const n = 4 + Math.floor(d.rng() * 3);
    const pts: Point[] = [];
    for (let i = 0; i < n; i++) pts.push(d.pen.p(0.2 + d.rng() * (d.fw - 0.4), 0.2 + d.rng() * (d.fh - 0.4)));
    pts.sort((a, b) => a[1] - b[1]);
    pts.forEach(([x, y], i) => d.sack(x, y, 15 + d.rng() * 5, art.color ?? '#b59a6a', i % 2 === 0 && art.accent ? SPICES[Math.floor(d.rng() * SPICES.length)] : undefined));
  },
  bundles(d) {
    const { ctx, pen, rng } = d;
    softShadow(ctx, d.cx + 6, d.cy + 2, 40, 14, 0.35);
    // Rouleau de tapis, ballots noués, une jarre : affaires emportées par des familles déplacées.
    pen.box(0.1, d.fh / 2 - 0.14, d.fw - 0.1, d.fh / 2 + 0.14, 0, 16, { top: '#8a3a2e', left: '#7a2e24', right: '#5a2018' });
    for (let i = 0; i < 3; i++) {
      const [x, y] = pen.p(0.25 + rng() * (d.fw - 0.5), 0.3 + rng() * (d.fh - 0.6));
      const c = CLOTHS[Math.floor(rng() * CLOTHS.length)];
      ellipse(ctx, x + 2, y - 14, 20, 17, shade(c, -0.35));
      ellipse(ctx, x, y - 16, 19, 16, c);
      ellipse(ctx, x - 5, y - 23, 8, 5, rgba('#ffffff', 0.2));
      d.line([x - 3, y - 32], [x + 4, y - 38], shade(c, -0.4), 3);
      d.line([x - 18, y - 16], [x + 18, y - 16], rgba('#3a2a14', 0.5), 2);
    }
    d.jar(d.cx + 22, d.cy + 6, 10, '#9a5a3a');
  },
  'crates-stack'(d, art) {
    const { pen, rng, fw, fh } = d;
    softShadow(d.ctx, d.cx + 10, d.cy + 4, (fw + fh) * 30, 16, 0.35);
    const color = art.color ?? '#a07444';
    const cells: [number, number][] = [];
    for (let x = 0.3; x < fw; x += 0.5) for (let y = 0.3; y < fh; y += 0.5) cells.push([x, y]);
    cells.sort((a, b) => a[0] + a[1] - (b[0] + b[1]));
    for (const [x, y] of cells) {
      const layers = 1 + Math.floor(rng() * 3);
      for (let k = 0; k < layers; k++) d.crate(x, y, k * 26, 0.22, 26, shade(color, (rng() - 0.5) * 0.2));
    }
    void pen;
  },
  'spice-stall'(d, art) {
    const { ctx, pen, rng, fw, fh } = d;
    softShadow(ctx, d.cx + 10, d.cy + 4, (fw + fh) * 30, 18, 0.35);
    d.table(0.2, 0.25, fw - 0.2, fh - 0.25, 26, art.color ?? '#8a3a2e');
    // Coupelles en cône d'épices colorées.
    for (let i = 0; i < 8; i++) {
      const gx = 0.35 + ((i % 4) / 3) * (fw - 0.7);
      const gy = 0.45 + Math.floor(i / 4) * (fh - 0.9);
      const [x, y] = pen.p(gx, gy, 27);
      const c = SPICES[(i + Math.floor(rng() * 3)) % SPICES.length];
      ellipse(ctx, x, y, 11, 5, '#6a4428');
      ctx.fillStyle = c;
      ctx.beginPath();
      ctx.moveTo(x - 10, y - 1);
      ctx.quadraticCurveTo(x, y - 18, x + 10, y - 1);
      ctx.closePath();
      ctx.fill();
      ellipse(ctx, x - 3, y - 9, 3, 2, rgba('#ffffff', 0.25));
    }
    // Sacs ouverts au pied de l'étal.
    d.sack(...(pen.p(fw - 0.1, fh + 0.05) as [number, number]), 9, '#b59a6a', SPICES[2]);
    d.canopy(0.1, 0.1, fw - 0.1, fh - 0.1, 78, [art.accent ?? '#c9963a', '#efe0b9'], 6);
  },
  'cloth-stall'(d, art) {
    const { ctx, pen, rng, fw, fh } = d;
    softShadow(ctx, d.cx + 10, d.cy + 4, (fw + fh) * 30, 18, 0.35);
    d.table(0.25, 0.3, fw - 0.25, fh - 0.3, 24);
    for (let i = 0; i < 6; i++) {
      const gx = 0.4 + (i / 5) * (fw - 0.8);
      const p = pen.p(gx, fh / 2, 25 + (i % 2) * 6);
      const c = CLOTHS[(i + Math.floor(rng() * 2)) % CLOTHS.length];
      fillPolygon(ctx, [[p[0] - 12, p[1]], [p[0] + 10, p[1] - 5], [p[0] + 10, p[1] - 11], [p[0] - 12, p[1] - 6]], c);
      d.line([p[0] - 12, p[1] - 3], [p[0] + 10, p[1] - 8], shade(c, 0.3), 1);
    }
    // Barre à tissus suspendus (ils ondulent : voir `sway`).
    const a = pen.p(0.15, 0.15, 74);
    const b = pen.p(fw - 0.15, 0.15, 74);
    d.post(0.15, 0.15, 0, 74);
    d.post(fw - 0.15, 0.15, 0, 74);
    d.line(a, b, '#4a2e18', 3);
    for (let i = 0; i < 5; i++) {
      const t = (i + 0.5) / 5;
      const x = a[0] + (b[0] - a[0]) * t;
      const y = a[1] + (b[1] - a[1]) * t;
      const c = CLOTHS[(i * 3) % CLOTHS.length];
      fillPolygon(ctx, [[x - 9, y], [x + 9, y], [x + 8, y + 44 + rng() * 10], [x - 9, y + 40 + rng() * 8]], c);
      d.line([x - 6, y + 4], [x - 6, y + 38], rgba('#ffffff', 0.15), 2);
    }
    void art;
  },
  'pottery-stall'(d) {
    const { ctx, pen, fw, fh, rng } = d;
    softShadow(ctx, d.cx + 10, d.cy + 4, (fw + fh) * 30, 18, 0.35);
    pen.box(0.2, 0.2, fw - 0.2, 0.55, 0, 40, woodColors('#7a5030'));
    for (let k = 0; k < 2; k++) {
      for (let i = 0; i < 5; i++) {
        const [x, y] = pen.p(0.35 + (i / 4) * (fw - 0.7), 0.45, 18 + k * 22);
        d.jar(x, y, 4 + rng() * 2, ['#b8643a', '#c98a50', '#2f6f73', '#8a4a2a'][(i + k) % 4]);
      }
    }
    for (let i = 0; i < 4; i++) {
      const [x, y] = pen.p(0.4 + rng() * (fw - 0.8), 0.9 + rng() * (fh - 1.1));
      d.jar(x, y, 8 + rng() * 4, ['#b8643a', '#c98a50', '#a05a30'][i % 3]);
    }
  },
  'produce-stall'(d, art) {
    const { ctx, pen, fw, fh, rng } = d;
    softShadow(ctx, d.cx + 10, d.cy + 4, (fw + fh) * 30, 18, 0.35);
    d.table(0.2, 0.25, fw - 0.2, fh - 0.25, 24);
    // Paniers : certains pleins, beaucoup presque vides (pénurie de guerre).
    for (let i = 0; i < 6; i++) {
      const gx = 0.4 + ((i % 3) / 2) * (fw - 0.8);
      const gy = 0.45 + Math.floor(i / 3) * (fh - 0.9);
      const [x, y] = pen.p(gx, gy, 25);
      ellipse(ctx, x, y, 13, 6, '#8a6a3a');
      ellipse(ctx, x, y - 2, 11, 4.5, '#4a3018');
      const full = i % 3 === 0;
      const fruit = ['#d84a2a', '#e8b030', '#7aa040', '#a04aa0'][i % 4];
      for (let k = 0; k < (full ? 7 : 2); k++) ellipse(ctx, x + (rng() - 0.5) * 14, y - 3 - rng() * (full ? 5 : 1), 3, 3, fruit);
      ctx.strokeStyle = rgba('#3a2410', 0.6);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.ellipse(x, y, 13, 6, 0, 0, Math.PI);
      ctx.stroke();
    }
    d.canopy(0.1, 0.1, fw - 0.1, fh - 0.1, 76, [art.accent ?? '#7a8a4a', '#e8dcc0'], 5);
  },
  'market-canopy'(d, art) {
    const { ctx, pen, fw, fh } = d;
    // Grande halle couverte : piliers de pierre et toiles alternées tendues entre des poutres.
    const z = 120;
    const posts: [number, number][] = [];
    for (let x = 0; x <= fw + 0.01; x += fw / Math.max(1, Math.round(fw / 2.5))) {
      posts.push([x, 0], [x, fh]);
    }
    for (let y = fh / Math.max(1, Math.round(fh / 2.5)); y < fh - 0.01; y += fh / Math.max(1, Math.round(fh / 2.5))) {
      posts.push([0, y], [fw, y]);
    }
    posts.sort((a, b) => a[0] + a[1] - (b[0] + b[1]));
    for (const [x, y] of posts) {
      const s = 0.12;
      pen.box(x - s, y - s, x + s, y + s, 0, z, stoneColors(art.color ?? '#cdb894'));
      pen.box(x - s - 0.05, y - s - 0.05, x + s + 0.05, y + s + 0.05, z - 10, z, stoneColors(shade(art.color ?? '#cdb894', 0.1)));
    }
    // Toiture de toile en bandes, légèrement ondulée.
    const colors = [art.accent ?? '#9a3a2e', '#e8d8b4'];
    const bands = Math.max(4, Math.round(fw * 1.5));
    for (let i = 0; i < bands; i++) {
      const a = (fw * i) / bands;
      const b = (fw * (i + 1)) / bands;
      const c = i % 2 ? colors[1] : colors[0];
      const pts = [pen.p(a, 0, z + 26), pen.p(b, 0, z + 26), pen.p(b, fh, z + 4), pen.p(a, fh, z + 4)];
      const g = ctx.createLinearGradient(pts[0][0], pts[0][1], pts[3][0], pts[3][1]);
      g.addColorStop(0, shade(c, 0.1));
      g.addColorStop(1, shade(c, -0.15));
      fillPolygon(ctx, pts, g);
      fillPolygon(ctx, [pen.p(a, fh, z + 4), pen.p(b, fh, z + 4), pen.p(b, fh, z - 6), pen.p((a + b) / 2, fh, z - 12), pen.p(a, fh, z - 6)], shade(c, -0.25));
    }
    fillPolygon(ctx, [pen.p(fw, 0, z + 26), pen.p(fw, fh, z + 4), pen.p(fw, fh, z - 4), pen.p(fw, 0, z + 18)], shade(colors[0], -0.4));
    // Faîtage de bois.
    d.line(pen.p(0, fh / 2, z + 15), pen.p(fw, fh / 2, z + 15), rgba('#3a2414', 0.5), 2);
  },
  arch(d, art) {
    const { ctx, pen, fw, fh } = d;
    // Arche monumentale à gradins enjambant une rue (piliers aux deux extrémités du grand axe).
    const stone = art.color ?? '#d2b88e';
    const z = 150;
    const pw = 0.45;
    const along = d.alongX;
    const span = d.longSide;
    const pillar = (t0: number, t1: number) => {
      if (along) pen.box(t0, 0, t1, fh, 0, z, stoneColors(stone));
      else pen.box(0, t0, fw, t1, 0, z, stoneColors(stone));
    };
    pillar(0, pw);
    pillar(span - pw, span);
    // Linteau en trois gradins.
    for (let k = 0; k < 3; k++) {
      const inset = k * 0.18;
      const z0 = z + k * 14;
      if (along) pen.box(inset, 0.05, span - inset, fh - 0.05, z0, z0 + 14, stoneColors(shade(stone, k * 0.05)));
      else pen.box(0.05, inset, fw - 0.05, span - inset, z0, z0 + 14, stoneColors(shade(stone, k * 0.05)));
    }
    // Frise peinte sur la face visible du linteau.
    const band: Point[] = along
      ? [pen.p(pw, fh, z - 18), pen.p(span - pw, fh, z - 18), pen.p(span - pw, fh, z), pen.p(pw, fh, z)]
      : [pen.p(fw, pw, z - 18), pen.p(fw, span - pw, z - 18), pen.p(fw, span - pw, z), pen.p(fw, pw, z)];
    fillPolygon(ctx, band, along ? art.accent ?? '#2f6f73' : shade(art.accent ?? '#2f6f73', -0.25));
    ctx.save();
    polygon(ctx, band);
    ctx.clip();
    for (let i = 0; i < span * 6; i++) {
      const t = (i + 0.5) / (span * 6);
      const u = pw + (span - 2 * pw) * t;
      const c = along ? pen.p(u, fh, z - 9) : pen.p(fw, u, z - 9);
      fillPolygon(ctx, [[c[0] - 6, c[1]], [c[0], c[1] - 6], [c[0] + 6, c[1]], [c[0], c[1] + 6]], i % 2 ? '#e8c070' : '#f4e6c4');
    }
    ctx.restore();
    // Tentures de guerre accrochées sous l'arche.
    for (const t of [0.35, 0.65]) {
      const u = span * t;
      const a = along ? pen.p(u, fh / 2, z - 18) : pen.p(fw / 2, u, z - 18);
      fillPolygon(ctx, [[a[0] - 9, a[1]], [a[0] + 9, a[1]], [a[0] + 9, a[1] + 46], [a[0], a[1] + 38], [a[0] - 9, a[1] + 46]], '#6e2a2a');
      d.line([a[0] - 9, a[1] + 4], [a[0] + 9, a[1] + 4], '#c9a24a', 2);
    }
  },
  passage(d, art) {
    const { ctx, pen, fw, fh, rng } = d;
    // Passerelle couverte reliant deux maisons au-dessus d'une ruelle.
    const z0 = 118;
    const z1 = 176;
    const wall = art.color ?? '#e0c79e';
    if (d.alongX) pen.box(0, 0.1, fw, fh - 0.1, z0, z1, { top: shade(wall, 0.05), left: wall, right: shade(wall, -0.28) });
    else pen.box(0.1, 0, fw - 0.1, fh, z0, z1, { top: shade(wall, 0.05), left: wall, right: shade(wall, -0.28) });
    // Consoles sous la passerelle.
    for (let t = 0.1; t < 1; t += 0.2) {
      const a = d.along(t, d.alongX ? 0.4 : 0.4, z0);
      d.line(a, [a[0], a[1] + 12], '#5a3a22', 4);
    }
    // Fenêtres à claustra.
    for (let t = 0.2; t < 0.9; t += 0.3) {
      const c = d.alongX ? pen.p(fw * t, fh - 0.1, (z0 + z1) / 2) : pen.p(fw - 0.1, fh * t, (z0 + z1) / 2);
      fillPolygon(ctx, [[c[0] - 8, c[1] + 10], [c[0] + 8, c[1] + 6], [c[0] + 8, c[1] - 12], [c[0] - 8, c[1] - 8]], rng() < 0.5 ? '#ffc97a' : '#2a1f1d');
      ctx.strokeStyle = rgba('#5a2e14', 0.8);
      ctx.strokeRect(c[0] - 8, c[1] - 10, 16, 18);
    }
    const roof = art.accent ?? '#a0603a';
    if (d.alongX) pen.box(-0.08, 0.02, fw + 0.08, fh - 0.02, z1, z1 + 8, { top: roof, left: shade(roof, -0.1), right: shade(roof, -0.35) });
    else pen.box(0.02, -0.08, fw - 0.02, fh + 0.08, z1, z1 + 8, { top: roof, left: shade(roof, -0.1), right: shade(roof, -0.35) });
  },
  'cloth-line'(d) {
    const { ctx, rng } = d;
    const a = d.along(0, 0, 150);
    const b = d.along(1, 0, 140);
    const pts = d.sag(a, b, 16, rgba('#e8dcc0', 0.8), 1.2);
    for (let i = 2; i < pts.length - 2; i += 2) {
      const [x, y] = pts[i];
      const c = CLOTHS[Math.floor(rng() * CLOTHS.length)];
      const w = 8 + rng() * 6;
      const hgt = 16 + rng() * 16;
      fillPolygon(ctx, [[x - w / 2, y], [x + w / 2, y + 1], [x + w / 2 - 1, y + hgt], [x - w / 2 + 1, y + hgt - 2]], c);
      d.line([x - w / 2 + 2, y + 3], [x - w / 2 + 2, y + hgt - 3], rgba('#ffffff', 0.18), 2);
    }
  },
  'lantern-line'(d) {
    const { ctx } = d;
    const a = d.along(0, 0, 150);
    const b = d.along(1, 0, 146);
    const pts = d.sag(a, b, 20, rgba('#2a1a10', 0.9), 1.4);
    for (let i = 2; i < pts.length - 1; i += 3) {
      const [x, y] = pts[i];
      d.line([x, y], [x, y + 6], '#2a1a10', 1);
      ctx.fillStyle = '#3a2414';
      ctx.fillRect(x - 4, y + 5, 8, 2);
      const g = ctx.createLinearGradient(x - 4, 0, x + 4, 0);
      g.addColorStop(0, '#ffd890');
      g.addColorStop(1, '#e0802a');
      ctx.fillStyle = g;
      ctx.fillRect(x - 3.5, y + 7, 7, 9);
      ctx.fillStyle = '#3a2414';
      ctx.fillRect(x - 4, y + 16, 8, 2);
    }
  },
  pennants(d, art) {
    const { ctx } = d;
    const a = d.along(0, 0, 160);
    const b = d.along(1, 0, 154);
    const pts = d.sag(a, b, 18, rgba('#3a2a1a', 0.9), 1.2);
    const colors = [art.color ?? '#6e2a2a', art.accent ?? '#c9a24a', '#e8dcc0'];
    for (let i = 1; i < pts.length - 1; i++) {
      const [x, y] = pts[i];
      fillPolygon(ctx, [[x - 6, y], [x + 6, y], [x, y + 16]], colors[i % colors.length]);
    }
  },
  noticeboard(d) {
    const { ctx, pen, fw, fh, rng } = d;
    softShadow(ctx, d.cx + 8, d.cy + 2, 30, 10, 0.3);
    const [gx0, gy0] = d.alignedEnds(0.1);
    const [gx1, gy1] = d.alignedEnds(0.9);
    d.post(gx0, gy0, 0, 84, '#5a3a22', 4);
    d.post(gx1, gy1, 0, 84, '#5a3a22', 4);
    const board = [pen.p(gx0, gy0, 30), pen.p(gx1, gy1, 30), pen.p(gx1, gy1, 82), pen.p(gx0, gy0, 82)];
    fillPolygon(ctx, board, '#7a5434');
    // Affiches et avis (aucune écriture canonique : traits abstraits).
    for (let i = 0; i < 4; i++) {
      const t0 = 0.08 + i * 0.22 + rng() * 0.04;
      const t1 = t0 + 0.18;
      const z0 = 38 + rng() * 6;
      const z1 = z0 + 26 + rng() * 10;
      const lerp = (t: number, z: number) => pen.p(gx0 + (gx1 - gx0) * t, gy0 + (gy1 - gy0) * t, z);
      fillPolygon(ctx, [lerp(t0, z0), lerp(t1, z0), lerp(t1, z1), lerp(t0, z1)], ['#efe4c8', '#e8d8b0', '#f4ecd8', '#e0d0a8'][i]);
      fillPolygon(ctx, [lerp(t0 + 0.01, z1 - 7), lerp(t1 - 0.01, z1 - 7), lerp(t1 - 0.01, z1 - 2), lerp(t0 + 0.01, z1 - 2)], i % 2 ? '#8a2a22' : '#2a2a2a');
      for (let k = 0; k < 4; k++) d.line(lerp(t0 + 0.02, z1 - 12 - k * 4), lerp(t1 - 0.04 - rng() * 0.04, z1 - 12 - k * 4), rgba('#3a2a1a', 0.55), 1);
    }
    fillPolygon(ctx, [pen.p(gx0, gy0, 82), pen.p(gx1, gy1, 82), pen.p(gx1, gy1, 90), pen.p(gx0, gy0, 90)], '#5a3a22');
    void fw;
    void fh;
  },
  'poster-wall'(d, art) {
    const { ctx, pen, rng } = d;
    const color = art.color ?? '#d8c4a0';
    if (d.alongX) pen.box(0, d.fh / 2 - 0.12, d.fw, d.fh / 2 + 0.12, 0, 62, stoneColors(color));
    else pen.box(d.fw / 2 - 0.12, 0, d.fw / 2 + 0.12, d.fh, 0, 62, stoneColors(color));
    for (let i = 0; i < 5; i++) {
      const t = 0.1 + i * 0.18;
      const c = d.alongX ? pen.p(d.fw * t, d.fh / 2 + 0.13, 20 + rng() * 14) : pen.p(d.fw / 2 + 0.13, d.fh * t, 20 + rng() * 14);
      const tilt = d.alongX ? 0.5 : -0.5;
      fillPolygon(ctx, [[c[0] - 8, c[1] - 8 * tilt], [c[0] + 8, c[1] + 8 * tilt], [c[0] + 8, c[1] + 8 * tilt - 24], [c[0] - 8, c[1] - 8 * tilt - 24]], ['#efe4c8', '#e8d8b0', '#f4ecd8'][i % 3]);
      fillPolygon(ctx, [[c[0] - 7, c[1] - 7 * tilt - 18], [c[0] + 7, c[1] + 7 * tilt - 18], [c[0] + 7, c[1] + 7 * tilt - 22], [c[0] - 7, c[1] - 7 * tilt - 22]], '#8a2a22');
    }
  },
  'sandbag-wall'(d) {
    const { ctx, rng } = d;
    softShadow(ctx, d.cx + 8, d.cy + 4, (d.fw + d.fh) * 34, 18, 0.3);
    for (let r = 0; r < 4; r++) {
      const count = Math.round(d.longSide * 3.2) - (r === 3 ? 2 : 0);
      for (let i = 0; i < count; i++) {
        if (r === 3 && i % 3 === 1) continue; // créneaux
        const t = (i + 0.5 + (r % 2) * 0.4) / (count + 0.4);
        const [x, y] = d.along(t, 0.05, r * 11);
        const c = mix('#c4ab7a', '#8a7450', rng());
        ellipse(ctx, x + 1, y - 4, 15, 8, shade(c, -0.35));
        ellipse(ctx, x, y - 6, 15, 8, c);
        d.line([x - 9, y - 6], [x + 9, y - 6], rgba('#5a4a30', 0.4), 1);
        ellipse(ctx, x - 3, y - 9, 7, 2.5, rgba('#ffffff', 0.16));
      }
    }
  },
  'debris-barricade'(d) {
    const { ctx, pen, rng } = d;
    softShadow(ctx, d.cx + 10, d.cy + 4, (d.fw + d.fh) * 36, 20, 0.35);
    // Meubles, portes, roue de charrette, poutres et sacs empilés.
    for (let i = 0; i < Math.round(d.longSide * 2.2); i++) {
      const t = (i + 0.5) / Math.round(d.longSide * 2.2);
      const [gx, gy] = d.alongGrid(t, (rng() - 0.5) * 0.3);
      const k = rng();
      if (k < 0.3) {
        d.crate(gx, gy, 0, 0.24, 26, '#7a5434');
        if (rng() < 0.5) d.crate(gx, gy, 26, 0.2, 22, '#6a4a2e');
      }
      else if (k < 0.5) {
        const [x, y] = pen.p(gx, gy);
        fillPolygon(ctx, [[x - 26, y - 2], [x + 22, y - 22], [x + 28, y - 70], [x - 20, y - 52]], '#6a4428');
        d.line([x - 16, y - 12], [x + 16, y - 46], rgba('#2a1608', 0.5), 2);
      } else if (k < 0.7) {
        const [x, y] = pen.p(gx, gy);
        ctx.strokeStyle = '#4a2e18';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(x, y - 22, 18, 20, 0.3, 0, Math.PI * 2);
        ctx.stroke();
        for (let s = 0; s < 6; s++) {
          const a = (s / 6) * Math.PI * 2;
          d.line([x, y - 22], [x + Math.cos(a) * 16, y - 22 + Math.sin(a) * 18], '#4a2e18', 2);
        }
      } else {
        const [x, y] = pen.p(gx, gy);
        d.sack(x, y, 15, '#a08a5a');
      }
    }
    for (let i = 0; i < 3; i++) {
      const a = d.along(rng() * 0.3, (rng() - 0.5) * 0.4, 10 + rng() * 20);
      const b = d.along(0.6 + rng() * 0.4, (rng() - 0.5) * 0.4, 20 + rng() * 30);
      d.line(a, b, '#3a2414', 7);
      d.line(a, b, '#6a4428', 4);
    }
    d.rubble(18, d.fw, d.fh, ['#bfae94', '#4e4034'], 4);
  },
  checkpoint(d) {
    const { ctx, pen, fw, fh } = d;
    // Barrière à bascule avec contrepoids, guérite de bois et sacs de sable.
    const [gx0, gy0] = d.alignedEnds(0.08);
    const [gx1, gy1] = d.alignedEnds(0.92);
    pen.box(gx0 - 0.35, gy0 - 0.35, gx0 + 0.35, gy0 + 0.35, 0, 70, woodColors('#7a5434'));
    fillPolygon(ctx, pen.quad(gx0 - 0.45, gy0 - 0.45, gx0 + 0.45, gy0 + 0.45, 70), '#5a3a22');
    fillPolygon(ctx, [pen.p(gx0 - 0.35, gy0 + 0.35, 40), pen.p(gx0 + 0.35, gy0 + 0.35, 40), pen.p(gx0 + 0.35, gy0 + 0.35, 58), pen.p(gx0 - 0.35, gy0 + 0.35, 58)], '#2a1a10');
    d.post(gx0 + 0.5 * (gx1 - gx0) * 0.1, gy0 + 0.5 * (gy1 - gy0) * 0.1, 0, 44, '#4a2e18', 5);
    const a = pen.p(gx0 + (gx1 - gx0) * 0.05, gy0 + (gy1 - gy0) * 0.05, 40);
    const b = pen.p(gx1, gy1, 34);
    d.line(a, b, '#3a2a1a', 7);
    for (let i = 0; i < 6; i++) {
      const t0 = i / 6;
      const t1 = (i + 0.5) / 6;
      d.line([a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0], [a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1], '#c9452a', 5);
      d.line([a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1], [a[0] + (b[0] - a[0]) * (t1 + 1 / 12), a[1] + (b[1] - a[1]) * (t1 + 1 / 12)], '#efe4c8', 5);
    }
    d.post(gx1, gy1, 0, 34, '#4a2e18', 4);
    void fw;
    void fh;
  },
  watchtower(d) {
    const { ctx, pen, fw, fh } = d;
    softShadow(ctx, d.cx + 30, d.cy + 6, 70, 24, 0.35);
    const z = 170;
    const s = 0.15;
    const legs: [number, number][] = [
      [s, s],
      [fw - s, s],
      [s, fh - s],
      [fw - s, fh - s]
    ];
    for (const [x, y] of legs) d.post(x, y, 0, z, '#6a4428', 6);
    d.line(pen.p(s, fh - s, 20), pen.p(fw - s, fh - s, z - 20), '#5a3a22', 3);
    d.line(pen.p(fw - s, fh - s, 20), pen.p(s, fh - s, z - 20), '#5a3a22', 3);
    d.line(pen.p(fw - s, s, 20), pen.p(fw - s, fh - s, z - 20), '#4a2e18', 3);
    pen.box(0, 0, fw, fh, z, z + 8, woodColors('#7a5434'));
    pen.box(0, fh - 0.08, fw, fh, z + 8, z + 30, woodColors('#6a4428'));
    pen.box(fw - 0.08, 0, fw, fh, z + 8, z + 30, woodColors('#6a4428'));
    for (const [x, y] of legs) d.post(x, y, z + 8, z + 60, '#5a3a22', 3);
    fillPolygon(ctx, [pen.p(-0.15, -0.15, z + 60), pen.p(fw + 0.15, -0.15, z + 60), pen.p(fw + 0.15, fh + 0.15, z + 56), pen.p(-0.15, fh + 0.15, z + 56)], '#8a6a4a');
    fillPolygon(ctx, [pen.p(fw / 2, fh / 2, z + 82), pen.p(-0.15, fh + 0.15, z + 56), pen.p(fw + 0.15, fh + 0.15, z + 56)], '#7a5a3a');
    fillPolygon(ctx, [pen.p(fw / 2, fh / 2, z + 82), pen.p(fw + 0.15, fh + 0.15, z + 56), pen.p(fw + 0.15, -0.15, z + 60)], '#5a4028');
    // Échelle.
    d.line(pen.p(fw * 0.35, fh + 0.3, 0), pen.p(fw * 0.35, fh, z), '#7a5434', 3);
    d.line(pen.p(fw * 0.6, fh + 0.3, 0), pen.p(fw * 0.6, fh, z), '#7a5434', 3);
    for (let k = 1; k < 12; k++) d.line(pen.p(fw * 0.35, fh + 0.3 - (0.3 * k) / 12, (z * k) / 12), pen.p(fw * 0.6, fh + 0.3 - (0.3 * k) / 12, (z * k) / 12), '#7a5434', 2);
  },
  tent(d, art) {
    const { ctx, pen, fw, fh } = d;
    softShadow(ctx, d.cx + 14, d.cy + 4, (fw + fh) * 30, 18, 0.35);
    const canvasColor = art.color ?? '#a89a6a';
    const z = 72;
    const r0 = d.alongX ? [0.15, fh / 2] : [fw / 2, 0.15];
    const r1 = d.alongX ? [fw - 0.15, fh / 2] : [fw / 2, fh - 0.15];
    const R0 = pen.p(r0[0], r0[1], z);
    const R1 = pen.p(r1[0], r1[1], z);
    const c00 = pen.p(0.05, 0.05);
    const c10 = pen.p(fw - 0.05, 0.05);
    const c11 = pen.p(fw - 0.05, fh - 0.05);
    const c01 = pen.p(0.05, fh - 0.05);
    if (d.alongX) {
      fillPolygon(ctx, [c00, c10, R1, R0], shade(canvasColor, 0.1));
      fillPolygon(ctx, [c01, R0, R1, c11], shade(canvasColor, -0.05));
      fillPolygon(ctx, [c10, c11, R1], shade(canvasColor, -0.35));
      // Rabat ouvert sur l'avant.
      fillPolygon(ctx, [c11, R1, pen.p(fw - 0.05, fh / 2 + 0.15)], '#2a1e14');
    } else {
      fillPolygon(ctx, [c00, R0, R1, c01], shade(canvasColor, 0.1));
      fillPolygon(ctx, [c10, c11, R1, R0], shade(canvasColor, -0.32));
      fillPolygon(ctx, [c01, R1, c11], shade(canvasColor, -0.05));
      fillPolygon(ctx, [c01, R1, pen.p(fw / 2 + 0.15, fh - 0.05)], '#2a1e14');
    }
    d.line(R0, R1, shade(canvasColor, -0.4), 2);
    // Cordes et piquets.
    for (const [x, y] of [
      [-0.2, -0.2],
      [fw + 0.2, -0.2],
      [-0.2, fh + 0.2],
      [fw + 0.2, fh + 0.2]
    ]) {
      d.line(pen.p(x, y), d.alongX ? (x < fw / 2 ? R0 : R1) : y < fh / 2 ? R0 : R1, rgba('#d8c8a0', 0.6), 1);
    }
  },
  'med-tent'(d, art) {
    const { ctx, pen, fw, fh } = d;
    // Abri de soins ouvert sur l'avant : toile claire, sans symbole (aucun emblème n'est canonique).
    softShadow(ctx, d.cx + 14, d.cy + 4, (fw + fh) * 32, 20, 0.35);
    const z = 92;
    const cloth = art.color ?? '#e6dcc4';
    fillPolygon(ctx, pen.quad(0, 0, fw, fh, 1), '#8a7a5a');
    pen.box(0, 0, fw, 0.06, 0, z - 10, { top: cloth, left: shade(cloth, -0.05), right: shade(cloth, -0.3) });
    pen.box(0, 0, 0.06, fh, 0, z - 10, { top: cloth, left: shade(cloth, -0.1), right: shade(cloth, -0.3) });
    for (const [x, y] of [
      [fw, fh],
      [fw, 0],
      [0, fh]
    ]) d.post(x, y, 0, z - 10, '#6a4a2a', 3);
    fillPolygon(ctx, [pen.p(0, 0, z), pen.p(fw, 0, z - 10), pen.p(fw, fh, z - 18), pen.p(0, fh, z - 10)], shade(cloth, 0.05));
    fillPolygon(ctx, [pen.p(0, fh, z - 10), pen.p(fw, fh, z - 18), pen.p(fw, fh, z - 26), pen.p(0, fh, z - 18)], shade(cloth, -0.15));
    fillPolygon(ctx, [pen.p(fw, 0, z - 10), pen.p(fw, fh, z - 18), pen.p(fw, fh, z - 26), pen.p(fw, 0, z - 18)], shade(cloth, -0.35));
  },
  cots(d) {
    const { pen, fw, fh, rng } = d;
    const n = Math.max(1, Math.round(d.longSide / 0.8));
    for (let i = 0; i < n; i++) {
      const t0 = i / n + 0.06;
      const t1 = (i + 1) / n - 0.06;
      const [a0, b0] = d.alignedEnds(t0);
      const [a1, b1] = d.alignedEnds(t1);
      const x0 = Math.min(a0, a1) - (d.alongX ? 0 : 0.3);
      const x1 = Math.max(a0, a1) + (d.alongX ? 0 : 0.3);
      const y0 = Math.min(b0, b1) - (d.alongX ? 0.3 : 0);
      const y1 = Math.max(b0, b1) + (d.alongX ? 0.3 : 0);
      pen.box(x0, y0, x1, y1, 8, 14, woodColors('#6a4a2a'));
      const blanket = CLOTHS[Math.floor(rng() * CLOTHS.length)];
      pen.box(x0 + 0.02, y0 + 0.02, x1 - 0.02, y1 - 0.02, 14, 19, { top: blanket, left: shade(blanket, -0.15), right: shade(blanket, -0.35) });
      const p = pen.p(d.alongX ? x0 + 0.1 : (x0 + x1) / 2, d.alongX ? (y0 + y1) / 2 : y0 + 0.1, 19);
      ellipse(d.ctx, p[0], p[1] - 2, 7, 4, '#efe4c8');
    }
    void fw;
    void fh;
  },
  stretcher(d) {
    const { pen, fw, fh } = d;
    softShadow(d.ctx, d.cx + 4, d.cy + 2, 40, 12, 0.3);
    const x0 = d.alongX ? 0.1 : fw / 2 - 0.22;
    const x1 = d.alongX ? fw - 0.1 : fw / 2 + 0.22;
    const y0 = d.alongX ? fh / 2 - 0.22 : 0.1;
    const y1 = d.alongX ? fh / 2 + 0.22 : fh - 0.1;
    pen.box(x0, y0, x1, y1, 2, 6, woodColors('#7a5a3a'));
    pen.box(x0 + 0.08, y0 + 0.04, x1 - 0.08, y1 - 0.04, 6, 9, { top: '#cfc2a2', left: '#b0a282', right: '#8a7c60' });
  },
  'supply-stack'(d, art) {
    const { ctx, pen, fw, fh, rng } = d;
    softShadow(ctx, d.cx + 12, d.cy + 4, (fw + fh) * 32, 18, 0.35);
    const cells: [number, number][] = [];
    for (let x = 0.3; x < fw - 0.1; x += 0.48) for (let y = 0.3; y < fh - 0.1; y += 0.48) cells.push([x, y]);
    cells.sort((a, b) => a[0] + a[1] - (b[0] + b[1]));
    for (const [x, y] of cells) {
      const k = rng();
      if (k < 0.55) {
        d.crate(x, y, 0, 0.22, 24, '#8a6a40');
        if (rng() < 0.6) d.crate(x, y, 24, 0.2, 22, '#7a5a34');
      } else if (k < 0.8) {
        const [px, py] = pen.p(x, y);
        d.barrel(px, py, 11, 28);
      } else {
        const [px, py] = pen.p(x, y);
        d.sack(px, py, 11, '#a8925e');
      }
    }
    // Bâche militaire jetée sur une partie du stock.
    const tarp = art.color ?? '#6a6a44';
    fillPolygon(ctx, [pen.p(0.1, 0.1, 54), pen.p(fw * 0.6, 0.1, 52), pen.p(fw * 0.6, fh - 0.1, 30), pen.p(fw * 0.62, fh + 0.05, 2), pen.p(0.1, fh + 0.05, 4), pen.p(0.1, fh - 0.1, 40)], rgba(tarp, 0.92));
    d.line(pen.p(0.1, 0.1, 54), pen.p(fw * 0.6, fh - 0.1, 30), rgba('#2a2a18', 0.4), 1.5);
  },
  'crystal-crate'(d) {
    const { ctx, pen, fw, fh } = d;
    // Caisse militaire scellée et renforcée ; une faible lueur rouge filtre par les jointures.
    // (Cristaux rouges : associés à Néphar dans le canon. Aucun usage n'est montré.)
    softShadow(ctx, d.cx + 8, d.cy + 2, 40, 14, 0.4);
    const s = Math.min(fw, fh) / 2 - 0.08;
    pen.box(fw / 2 - s, fh / 2 - s, fw / 2 + s, fh / 2 + s, 0, 34, { top: '#5a5048', left: '#4a4038', right: '#342c26' });
    for (const z of [6, 28]) {
      fillPolygon(ctx, [pen.p(fw / 2 - s, fh / 2 + s, z), pen.p(fw / 2 + s, fh / 2 + s, z), pen.p(fw / 2 + s, fh / 2 + s, z + 3), pen.p(fw / 2 - s, fh / 2 + s, z + 3)], '#2a2a30');
      fillPolygon(ctx, [pen.p(fw / 2 + s, fh / 2 - s, z), pen.p(fw / 2 + s, fh / 2 + s, z), pen.p(fw / 2 + s, fh / 2 + s, z + 3), pen.p(fw / 2 + s, fh / 2 - s, z + 3)], '#1e1e24');
    }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const z of [15, 20]) {
      d.line(pen.p(fw / 2 - s + 0.05, fh / 2 + s, z), pen.p(fw / 2 + s - 0.05, fh / 2 + s, z), rgba('#ff4030', 0.55), 1.5);
    }
    const c = pen.p(fw / 2, fh / 2, 34);
    const g = ctx.createRadialGradient(c[0], c[1], 0, c[0], c[1], 30);
    g.addColorStop(0, 'rgba(255,60,40,0.2)');
    g.addColorStop(1, 'rgba(255,60,40,0)');
    ctx.fillStyle = g;
    ctx.fillRect(c[0] - 30, c[1] - 30, 60, 60);
    ctx.restore();
    // Sceau de cire.
    const seal = pen.p(fw / 2, fh / 2 + s, 22);
    ellipse(ctx, seal[0], seal[1], 4, 4, '#8a1a14');
  },
  'spear-rack'(d) {
    const { ctx, pen, rng } = d;
    const [gx0, gy0] = d.alignedEnds(0.1);
    const [gx1, gy1] = d.alignedEnds(0.9);
    d.post(gx0, gy0, 0, 50, '#5a3a22', 4);
    d.post(gx1, gy1, 0, 50, '#5a3a22', 4);
    d.line(pen.p(gx0, gy0, 46), pen.p(gx1, gy1, 46), '#6a4428', 4);
    for (let i = 0; i < 6; i++) {
      const t = 0.12 + i * 0.15;
      const base = pen.p(gx0 + (gx1 - gx0) * t, gy0 + (gy1 - gy0) * t + 0.08, 0);
      const tip: Point = [base[0] + (rng() - 0.5) * 6, base[1] - 96];
      d.line(base, tip, '#5a3d24', 2.2);
      fillPolygon(ctx, [[tip[0], tip[1] - 9], [tip[0] - 3, tip[1]], [tip[0] + 3, tip[1]]], '#d0d4da');
    }
    // Boucliers appuyés au râtelier (forme provisoire).
    for (const t of [0.3, 0.7]) {
      const c = pen.p(gx0 + (gx1 - gx0) * t, gy0 + (gy1 - gy0) * t + 0.2, 18);
      ellipse(ctx, c[0], c[1], 11, 15, '#6e2f2f');
      ellipse(ctx, c[0], c[1], 4, 5, '#c9a24a');
    }
  },
  handcart(d) {
    const { ctx, pen, fw, fh, rng } = d;
    softShadow(ctx, d.cx + 6, d.cy + 2, 40, 14, 0.35);
    const x0 = 0.15;
    const x1 = fw - 0.15;
    const y0 = 0.2;
    const y1 = fh - 0.2;
    pen.box(x0, y0, x1, y1, 16, 22, woodColors('#8a5a34'));
    pen.box(x0, y1 - 0.04, x1, y1, 22, 36, woodColors('#7a4a2a'));
    pen.box(x1 - 0.04, y0, x1, y1, 22, 36, woodColors('#7a4a2a'));
    for (let i = 0; i < 3; i++) {
      const [x, y] = pen.p(x0 + 0.2 + rng() * (x1 - x0 - 0.4), y0 + 0.2 + rng() * (y1 - y0 - 0.4), 22);
      d.sack(x, y, 9, '#b59a6a');
    }
    const w = pen.p((x0 + x1) / 2, y1 + 0.02, 14);
    ctx.strokeStyle = '#3a2414';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(w[0], w[1], 10, 14, 0.5, 0, Math.PI * 2);
    ctx.stroke();
    d.line(pen.p(x0, (y0 + y1) / 2, 20), pen.p(x0 - 0.5, (y0 + y1) / 2, 10), '#5a3a22', 3);
  },
  wagon(d, art) {
    const { ctx, pen, fw, fh } = d;
    softShadow(ctx, d.cx + 10, d.cy + 4, (fw + fh) * 30, 18, 0.35);
    const x0 = 0.1;
    const x1 = fw - 0.1;
    const y0 = 0.15;
    const y1 = fh - 0.15;
    pen.box(x0, y0, x1, y1, 20, 30, woodColors('#7a5030'));
    pen.box(x0, y1 - 0.05, x1, y1, 30, 48, woodColors('#6a4428'));
    pen.box(x1 - 0.05, y0, x1, y1, 30, 48, woodColors('#6a4428'));
    // Bâche tendue sur arceaux.
    const cover = art.color ?? '#c8b890';
    const ribs = 5;
    for (let i = 0; i < ribs; i++) {
      const a = x0 + ((x1 - x0) * i) / ribs;
      const b = x0 + ((x1 - x0) * (i + 1)) / ribs;
      const pts: Point[] = [];
      for (let k = 0; k <= 8; k++) {
        const t = k / 8;
        pts.push(pen.p(a, y0 + (y1 - y0) * t, 48 + Math.sin(t * Math.PI) * 40));
      }
      for (let k = 8; k >= 0; k--) {
        const t = k / 8;
        pts.push(pen.p(b, y0 + (y1 - y0) * t, 48 + Math.sin(t * Math.PI) * 40));
      }
      fillPolygon(ctx, pts, shade(cover, i % 2 ? -0.06 : 0.04));
    }
    const back: Point[] = [];
    for (let k = 0; k <= 8; k++) back.push(pen.p(x1, y0 + (y1 - y0) * (k / 8), 48 + Math.sin((k / 8) * Math.PI) * 40));
    back.push(pen.p(x1, y1, 48), pen.p(x1, y0, 48));
    fillPolygon(ctx, back, shade(cover, -0.3));
    for (const [x, y] of [
      [x0 + 0.3, y1],
      [x1 - 0.3, y1],
      [x1, y1 - 0.25]
    ]) {
      const w = pen.p(x, y + 0.02, 18);
      ctx.strokeStyle = '#3a2414';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.ellipse(w[0], w[1], 14, 18, 0.5, 0, Math.PI * 2);
      ctx.stroke();
    }
    d.line(pen.p(x0, (y0 + y1) / 2, 24), pen.p(x0 - 0.7, (y0 + y1) / 2, 18), '#5a3a22', 4);
  },
  well(d) {
    const { ctx, pen, fw, fh } = d;
    softShadow(ctx, d.cx + 8, d.cy + 4, 50, 18, 0.35);
    const c = [fw / 2, fh / 2];
    const r = Math.min(fw, fh) * 0.36;
    // Margelle à gradins.
    pen.box(c[0] - r, c[1] - r, c[0] + r, c[1] + r, 0, 26, stoneColors('#c8b08a'));
    pen.box(c[0] - r - 0.06, c[1] - r - 0.06, c[0] + r + 0.06, c[1] + r + 0.06, 26, 32, stoneColors('#d8c4a0'));
    fillPolygon(ctx, pen.quad(c[0] - r + 0.1, c[1] - r + 0.1, c[0] + r - 0.1, c[1] + r - 0.1, 32), '#14100c');
    d.post(c[0] - r, c[1], 32, 96, '#5a3a22', 4);
    d.post(c[0] + r, c[1], 32, 96, '#5a3a22', 4);
    d.line(pen.p(c[0] - r, c[1], 92), pen.p(c[0] + r, c[1], 92), '#6a4428', 5);
    d.line(pen.p(c[0], c[1], 92), pen.p(c[0], c[1], 56), rgba('#d8c8a0', 0.8), 1);
    const b = pen.p(c[0], c[1], 56);
    pen.box(c[0] - 0.08, c[1] - 0.08, c[0] + 0.08, c[1] + 0.08, 44, 56, woodColors('#7a5434'));
    void b;
  },
  brazier(d) {
    const { ctx, pen, fw, fh } = d;
    const [x, y] = pen.p(fw / 2, fh / 2);
    softShadow(ctx, x + 4, y, 30, 10, 0.4);
    for (const a of [-1, 0, 1]) d.line([x + a * 15, y + (a === 0 ? 4 : 0)], [x + a * 7, y - 34], '#2a2420', 3.5);
    ctx.fillStyle = '#3a3430';
    ctx.beginPath();
    ctx.ellipse(x, y - 36, 22, 9, 0, 0, Math.PI);
    ctx.lineTo(x - 22, y - 42);
    ctx.lineTo(x + 22, y - 42);
    ctx.fill();
    ellipse(ctx, x, y - 42, 22, 9, '#2a2420');
    ellipse(ctx, x, y - 43, 19, 7, '#ff8a3a');
    ellipse(ctx, x, y - 44, 11, 4, '#ffd080');
  },
  'broken-column'(d) {
    const { ctx, pen, rng } = d;
    softShadow(ctx, d.cx + 10, d.cy + 4, 60, 16, 0.3);
    // Tambours de colonne renversés.
    for (let i = 0; i < 3; i++) {
      const [gx, gy] = d.alignedEnds(0.2 + i * 0.3);
      const [x, y] = pen.p(gx + (rng() - 0.5) * 0.2, gy + (rng() - 0.5) * 0.2);
      const g = ctx.createLinearGradient(x, y - 30, x, y);
      g.addColorStop(0, '#e2d2b0');
      g.addColorStop(1, '#9a8a6a');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.ellipse(x, y - 13, 22, 13, d.alongX ? 0.45 : -0.45, 0, Math.PI * 2);
      ctx.fill();
      ellipse(ctx, x + (d.alongX ? 14 : -14), y - 6, 7, 12, '#c8b894');
      ctx.strokeStyle = rgba('#5a4a38', 0.4);
      ctx.lineWidth = 1;
      for (let k = -2; k <= 2; k++) {
        ctx.beginPath();
        ctx.moveTo(x - 18, y - 13 + k * 4);
        ctx.lineTo(x + 18, y - 13 + k * 4 + (d.alongX ? 8 : -8));
        ctx.stroke();
      }
    }
    d.rubble(10, d.fw, d.fh, ['#d8c8a8', '#7a6a58'], 4);
  },
  'ruin-wall'(d, art) {
    const { ctx, rng } = d;
    const color = art.color ?? '#d8c39c';
    const n = Math.round(d.longSide * 4);
    const hts = randomWalk(rng, n + 1, 30, 140);
    const t = 0.1;
    const poly = (off: number): Point[] => {
      const pts: Point[] = [];
      for (let i = 0; i <= n; i++) pts.push(d.along(i / n, off, hts[i]));
      for (let i = n; i >= 0; i--) pts.push(d.along(i / n, off, 0));
      return pts;
    };
    const front = poly(t);
    fillPolygon(ctx, poly(-t), shade(color, -0.4));
    fillPolygon(ctx, front, d.alongX ? shade(color, -0.02) : shade(color, -0.28));
    ctx.save();
    polygon(ctx, front);
    ctx.clip();
    for (let i = 0; i < 30; i++) {
      const p = d.along(rng(), t, rng() * 120);
      ctx.fillStyle = rgba(rng() < 0.5 ? '#7a6a58' : '#2a1a10', 0.3);
      ctx.fillRect(p[0] - 8, p[1] - 4, 16, 7);
    }
    const g = ctx.createLinearGradient(0, d.cy - 140, 0, d.cy);
    g.addColorStop(0, rgba('#0a0604', 0.5));
    g.addColorStop(1, rgba('#0a0604', 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.restore();
    // Arête supérieure (épaisseur du mur).
    for (let i = 0; i < n; i++) fillPolygon(ctx, [d.along(i / n, -t, hts[i]), d.along((i + 1) / n, -t, hts[i + 1]), d.along((i + 1) / n, t, hts[i + 1]), d.along(i / n, t, hts[i])], shade(color, 0.12));
    d.rubble(14, d.fw + 0.4, d.fh + 0.4, [color, '#4a3b2e'], 6);
  },
  'ruin-corner'(d, art) {
    const { ctx, pen, fw, fh, rng } = d;
    const color = art.color ?? '#d8c39c';
    const wall = (x0: number, y0: number, x1: number, y1: number, face: number) => {
      const n = 12;
      const pts: Point[] = [];
      const hts = randomWalk(rng, n + 1, 40, 150);
      for (let i = 0; i <= n; i++) pts.push(pen.p(x0 + ((x1 - x0) * i) / n, y0 + ((y1 - y0) * i) / n, hts[i]));
      pts.push(pen.p(x1, y1, 0), pen.p(x0, y0, 0));
      fillPolygon(ctx, pts, shade(color, face));
      ctx.strokeStyle = rgba('#140a06', 0.6);
      ctx.lineWidth = 1.2;
      polygon(ctx, pts);
      ctx.stroke();
    };
    wall(0.1, 0.1, fw - 0.1, 0.1, -0.35);
    wall(0.1, 0.1, 0.1, fh - 0.1, -0.15);
    d.rubble(30, fw, fh, [color, '#3a2c20'], 12);
    const g = ctx.createRadialGradient(d.cx, d.cy - 40, 0, d.cx, d.cy - 40, 90);
    g.addColorStop(0, rgba('#0a0604', 0.35));
    g.addColorStop(1, rgba('#0a0604', 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  },
  beams(d) {
    const { rng } = d;
    for (let i = 0; i < 4; i++) {
      const a = d.along(rng() * 0.3, (rng() - 0.5) * 0.5, 2 + rng() * 6);
      const b = d.along(0.7 + rng() * 0.3, (rng() - 0.5) * 0.5, 2 + rng() * 14);
      d.line([a[0] + 2, a[1] + 3], [b[0] + 2, b[1] + 3], rgba('#120a06', 0.4), 9);
      d.line(a, b, '#2a1810', 8);
      d.line([a[0], a[1] - 2], [b[0], b[1] - 2], '#4a3020', 3);
    }
  },
  'rubble-pile'(d, art) {
    const { ctx } = d;
    softShadow(ctx, d.cx + 6, d.cy + 2, (d.fw + d.fh) * 30, 14, 0.35);
    const color = art.color ?? '#a8957a';
    // Monticule de base puis blocs et éclats.
    ctx.fillStyle = shade(color, -0.25);
    ctx.beginPath();
    ctx.ellipse(d.cx, d.cy - 6, (d.fw + d.fh) * 24, (d.fw + d.fh) * 11, 0, Math.PI, Math.PI * 2);
    ctx.fill();
    d.rubble(50, d.fw * 0.9, d.fh * 0.9, [color, '#3a2c20'], 26);
    d.line([d.cx - 30, d.cy - 10], [d.cx + 26, d.cy - 34], '#2a1810', 5);
  },
  scorch(d) {
    const { ctx, rng } = d;
    for (let i = 0; i < 5; i++) {
      const p = d.pen.p(d.fw / 2 + (rng() - 0.5) * d.fw * 0.6, d.fh / 2 + (rng() - 0.5) * d.fh * 0.6);
      const r = 20 + rng() * 40;
      ctx.save();
      ctx.translate(p[0], p[1]);
      ctx.scale(1, 0.5);
      const g = ctx.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, rgba('#0c0806', 0.6));
      g.addColorStop(1, rgba('#0c0806', 0));
      ctx.fillStyle = g;
      ctx.fillRect(-r, -r, r * 2, r * 2);
      ctx.restore();
    }
  },
  shards(d) {
    const { ctx, rng } = d;
    for (let i = 0; i < 18; i++) {
      const p = d.pen.p(0.1 + rng() * (d.fw - 0.2), 0.1 + rng() * (d.fh - 0.2));
      const s = 2 + rng() * 4;
      fillPolygon(ctx, [[p[0] - s, p[1]], [p[0], p[1] - s * 0.6], [p[0] + s, p[1] + s * 0.2]], ['#b8643a', '#c98a50', '#2f6f73'][i % 3]);
    }
  },
  rug(d, art) {
    const { ctx, pen, fw, fh } = d;
    const c = art.color ?? '#8a2e2a';
    const a = art.accent ?? '#d8a040';
    fillPolygon(ctx, pen.quad(0.1, 0.1, fw - 0.1, fh - 0.1, 1), c);
    fillPolygon(ctx, pen.quad(0.2, 0.2, fw - 0.2, fh - 0.2, 1), shade(c, -0.2));
    ctx.strokeStyle = a;
    ctx.lineWidth = 2;
    polygon(ctx, pen.quad(0.16, 0.16, fw - 0.16, fh - 0.16, 1));
    ctx.stroke();
    // Motif central à gradins.
    for (let k = 0; k < 3; k++) {
      const s = 0.35 - k * 0.1;
      fillPolygon(ctx, [pen.p(fw / 2, fh / 2 - s, 1), pen.p(fw / 2 + s, fh / 2, 1), pen.p(fw / 2, fh / 2 + s, 1), pen.p(fw / 2 - s, fh / 2, 1)], k % 2 ? c : a);
    }
  },
  puddle(d) {
    const { ctx } = d;
    ctx.save();
    ctx.translate(d.cx, d.cy);
    ctx.scale(1, 0.5);
    const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 40);
    g.addColorStop(0, 'rgba(90,100,110,0.55)');
    g.addColorStop(0.8, 'rgba(70,80,90,0.4)');
    g.addColorStop(1, 'rgba(70,80,90,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(0, 0, 44, 32, 0.3, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,200,150,0.25)';
    ctx.fillRect(-10, -6, 18, 3);
    ctx.restore();
  },
  bench(d) {
    const { pen, fw, fh } = d;
    softShadow(d.ctx, d.cx + 6, d.cy + 2, 40, 10, 0.3);
    const [x0, y0, x1, y1] = d.alongX ? [0.1, fh / 2 - 0.18, fw - 0.1, fh / 2 + 0.18] : [fw / 2 - 0.18, 0.1, fw / 2 + 0.18, fh - 0.1];
    pen.box(x0 + 0.05, y0 + 0.05, x0 + 0.25, y1 - 0.05, 0, 14, stoneColors('#c8b08a'));
    pen.box(x1 - 0.25, y0 + 0.05, x1 - 0.05, y1 - 0.05, 0, 14, stoneColors('#c8b08a'));
    pen.box(x0, y0, x1, y1, 14, 20, stoneColors('#d8c4a0'));
  },
  table(d) {
    const { ctx, pen, fw, fh, rng } = d;
    softShadow(ctx, d.cx + 8, d.cy + 4, 40, 14, 0.3);
    d.table(0.2, 0.2, fw - 0.2, fh - 0.2, 28);
    for (let i = 0; i < 4; i++) {
      const [x, y] = pen.p(0.35 + rng() * (fw - 0.7), 0.35 + rng() * (fh - 0.7), 28);
      if (i === 0) ellipse(ctx, x, y - 3, 8, 4, '#c9a46a');
      else {
        ctx.fillStyle = ['#b8643a', '#e8dcc0', '#2f6f73'][i % 3];
        ctx.fillRect(x - 3, y - 7, 6, 7);
      }
    }
  },
  loom(d) {
    const { ctx, pen, fw, fh } = d;
    softShadow(ctx, d.cx + 8, d.cy + 2, 40, 12, 0.3);
    const [gx0, gy0] = d.alignedEnds(0.1);
    const [gx1, gy1] = d.alignedEnds(0.9);
    d.post(gx0, gy0, 0, 84, '#6a4428', 5);
    d.post(gx1, gy1, 0, 84, '#6a4428', 5);
    d.line(pen.p(gx0, gy0, 82), pen.p(gx1, gy1, 82), '#6a4428', 5);
    d.line(pen.p(gx0, gy0, 18), pen.p(gx1, gy1, 18), '#6a4428', 5);
    const cloth = [pen.p(gx0, gy0, 78), pen.p(gx1, gy1, 78), pen.p(gx1, gy1, 40), pen.p(gx0, gy0, 40)];
    fillPolygon(ctx, cloth, '#9a3a2e');
    ctx.save();
    polygon(ctx, cloth);
    ctx.clip();
    for (let z = 44; z < 78; z += 6) d.line(pen.p(gx0, gy0, z), pen.p(gx1, gy1, z), z % 12 ? '#d8a040' : '#2f6f73', 2);
    ctx.restore();
    for (let t = 0.05; t < 1; t += 0.05) {
      d.line(pen.p(gx0 + (gx1 - gx0) * t, gy0 + (gy1 - gy0) * t, 40), pen.p(gx0 + (gx1 - gx0) * t, gy0 + (gy1 - gy0) * t, 18), rgba('#e8dcc0', 0.6), 1);
    }
    void fw;
    void fh;
  },
  anvil(d) {
    const { ctx, pen, fw, fh } = d;
    softShadow(ctx, d.cx + 6, d.cy + 2, 26, 10, 0.4);
    pen.box(fw / 2 - 0.15, fh / 2 - 0.15, fw / 2 + 0.15, fh / 2 + 0.15, 0, 20, woodColors('#5a3a22'));
    pen.box(fw / 2 - 0.25, fh / 2 - 0.1, fw / 2 + 0.25, fh / 2 + 0.1, 20, 32, { top: '#6a6e74', left: '#4a4e54', right: '#34383e' });
    const [x, y] = pen.p(fw / 2 + 0.3, fh / 2 + 0.2);
    d.line([x, y - 4], [x + 14, y - 10], '#5a3a22', 3);
    ellipse(ctx, x + 15, y - 11, 4, 3, '#4a4e54');
  },
  kiln(d) {
    const { ctx, pen, fw, fh } = d;
    softShadow(ctx, d.cx + 14, d.cy + 4, 70, 24, 0.4);
    const [x0, y0] = pen.p(fw / 2, fh / 2);
    ctx.save();
    ctx.translate(x0, y0);
    ctx.scale(1.5, 1.5);
    const x = 0;
    const y = 0;
    const g = ctx.createRadialGradient(x - 14, y - 50, 4, x, y - 30, 50);
    g.addColorStop(0, '#d0905a');
    g.addColorStop(1, '#6a3a20');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(x, y - 4, 40, 18, 0, 0, Math.PI);
    ctx.lineTo(x - 40, y - 30);
    ctx.quadraticCurveTo(x - 36, y - 76, x, y - 78);
    ctx.quadraticCurveTo(x + 36, y - 76, x + 40, y - 30);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#2a1208';
    ctx.beginPath();
    ctx.ellipse(x - 6, y - 14, 12, 14, 0, Math.PI, Math.PI * 2);
    ctx.lineTo(x + 6, y - 2);
    ctx.lineTo(x - 18, y - 2);
    ctx.fill();
    ctx.fillStyle = '#ff8a3a';
    ctx.fillRect(x - 14, y - 10, 16, 6);
    ctx.fillStyle = '#4a2a14';
    ctx.fillRect(x - 5, y - 90, 10, 14);
    ctx.restore();
  },
  trough(d) {
    const { pen, fw, fh } = d;
    const [x0, y0, x1, y1] = d.alongX ? [0.1, fh / 2 - 0.2, fw - 0.1, fh / 2 + 0.2] : [fw / 2 - 0.2, 0.1, fw / 2 + 0.2, fh - 0.1];
    pen.box(x0, y0, x1, y1, 0, 18, stoneColors('#b8a080'));
    fillPolygon(d.ctx, pen.quad(x0 + 0.06, y0 + 0.06, x1 - 0.06, y1 - 0.06, 18), '#4a5a62');
    fillPolygon(d.ctx, pen.quad(x0 + 0.1, y0 + 0.08, x0 + 0.5, y0 + 0.14, 18), rgba('#c8d8e0', 0.4));
  },
  hay(d) {
    const { pen, fw, fh, rng, ctx } = d;
    softShadow(ctx, d.cx + 6, d.cy + 2, 40, 12, 0.3);
    pen.box(0.15, 0.2, fw - 0.15, fh - 0.2, 0, 26, { top: '#d8c070', left: '#b89a50', right: '#8a7038' });
    for (let i = 0; i < 40; i++) {
      const p = pen.p(0.15 + rng() * (fw - 0.3), fh - 0.2, rng() * 26);
      d.line(p, [p[0] + (rng() - 0.5) * 8, p[1] - 3], rgba('#f0e0a0', 0.6), 1);
    }
  },
  'planter-big'(d) {
    const { ctx, pen, fw, fh } = d;
    pen.box(0.1, 0.1, fw - 0.1, fh - 0.1, 0, 26, stoneColors('#c8b08a'));
    fillPolygon(ctx, pen.quad(0.18, 0.18, fw - 0.18, fh - 0.18, 26), '#4a3424');
    const [x, y] = pen.p(fw / 2, fh / 2, 26);
    d.line([x, y], [x - 4, y - 60], '#5a4030', 6);
    for (let i = 0; i < 7; i++) {
      ellipse(ctx, x - 4 + (d.rng() - 0.5) * 50, y - 70 - d.rng() * 40, 18, 14, mix('#3f6a34', '#7a9a4a', d.rng()));
    }
  },
  monument(d, art) {
    const { ctx, pen, fw, fh } = d;
    // Stèle monumentale ancienne à gradins (aucune inscription ni attribution : à valider).
    const stone = art.color ?? '#d8c4a0';
    softShadow(ctx, d.cx + 40, d.cy + 10, 110, 40, 0.35);
    const steps = 4;
    for (let k = 0; k < steps; k++) {
      const inset = 0.15 + k * 0.28;
      pen.box(inset, inset, fw - inset, fh - inset, k * 14, (k + 1) * 14, stoneColors(shade(stone, -0.05 + k * 0.03)));
    }
    const s = Math.max(0.3, Math.min(fw, fh) / 2 - 0.15 - steps * 0.28);
    const base = steps * 14;
    pen.box(fw / 2 - s, fh / 2 - s, fw / 2 + s, fh / 2 + s, base, base + 190, stoneColors(stone));
    // Bandeaux sculptés et frise turquoise usée.
    for (const z of [base + 40, base + 120]) {
      pen.box(fw / 2 - s - 0.04, fh / 2 - s - 0.04, fw / 2 + s + 0.04, fh / 2 + s + 0.04, z, z + 8, { top: shade(stone, 0.1), left: art.accent ?? '#2f6f73', right: shade(art.accent ?? '#2f6f73', -0.3) });
    }
    // Pyramidion à gradins.
    for (let k = 0; k < 3; k++) {
      const ss = s * (1 - k * 0.3);
      pen.box(fw / 2 - ss, fh / 2 - ss, fw / 2 + ss, fh / 2 + ss, base + 190 + k * 10, base + 200 + k * 10, stoneColors(shade(stone, 0.08)));
    }
    // Usure, éclats d'impact récents et suie.
    for (let i = 0; i < 8; i++) {
      const p = pen.p(fw / 2 + s, fh / 2 - s + d.rng() * s * 2, base + 10 + d.rng() * 170);
      ellipse(ctx, p[0], p[1], 3, 2, rgba('#2a1a10', 0.6));
    }
    // Offrandes et lampes posées au pied (pratiques non précisées : simple trace de vie).
    for (let i = 0; i < 4; i++) {
      const p = pen.p(fw - 0.35, 0.6 + i * ((fh - 1.2) / 3), 14);
      ellipse(ctx, p[0], p[1] - 3, 4, 3, '#c9a24a');
      ellipse(ctx, p[0], p[1] - 7, 2, 3, '#ffd080');
    }
  },
  terrace(d, art) {
    const { ctx, pen, fw, fh, rng } = d;
    // Plateforme surélevée : dessus dallé, faces en gros appareil, garde-corps bas à l'arrière.
    const z = art.height ?? 40;
    const stone = art.color ?? '#c9b08a';
    const left = shade(stone, -0.08);
    const right = shade(stone, -0.32);
    fillPolygon(ctx, [pen.p(0, fh, 0), pen.p(fw, fh, 0), pen.p(fw, fh, z), pen.p(0, fh, z)], left);
    fillPolygon(ctx, [pen.p(fw, 0, 0), pen.p(fw, fh, 0), pen.p(fw, fh, z), pen.p(fw, 0, z)], right);
    for (let zz = 0; zz < z; zz += 14) {
      d.line(pen.p(0, fh, zz), pen.p(fw, fh, zz), rgba('#2a1c12', 0.35), 1);
      d.line(pen.p(fw, 0, zz), pen.p(fw, fh, zz), rgba('#2a1c12', 0.35), 1);
      for (let u = (zz / 14) % 2 ? 0.3 : 0; u < Math.max(fw, fh); u += 0.6) {
        if (u < fw) d.line(pen.p(u, fh, zz), pen.p(u, fh, Math.min(z, zz + 14)), rgba('#2a1c12', 0.3), 1);
        if (u < fh) d.line(pen.p(fw, u, zz), pen.p(fw, u, Math.min(z, zz + 14)), rgba('#2a1c12', 0.3), 1);
      }
    }
    fillPolygon(ctx, pen.quad(0, 0, fw, fh, z), shade(stone, 0.08));
    for (let x = 0; x < fw; x += 1) {
      for (let y = 0; y < fh; y += 1) {
        const q = pen.quad(x + 0.03, y + 0.03, Math.min(fw, x + 1) - 0.03, Math.min(fh, y + 1) - 0.03, z);
        fillPolygon(ctx, q, shade(stone, 0.04 + (rng() - 0.5) * 0.1));
      }
    }
    // Arête éclairée du rebord.
    d.line(pen.p(0, fh, z), pen.p(fw, fh, z), rgba('#fff2d8', 0.5), 2);
    d.line(pen.p(fw, 0, z), pen.p(fw, fh, z), rgba('#fff2d8', 0.3), 2);
    const ao = ctx.createLinearGradient(0, pen.p(fw, fh, z)[1], 0, pen.p(fw, fh, 0)[1]);
    ao.addColorStop(0, rgba('#000000', 0));
    ao.addColorStop(1, rgba('#000000', 0.22));
    ctx.save();
    polygon(ctx, [pen.p(0, fh, 0), pen.p(fw, fh, 0), pen.p(fw, 0, 0), pen.p(fw, 0, z), pen.p(fw, fh, z), pen.p(0, fh, z)]);
    ctx.clip();
    ctx.fillStyle = ao;
    ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    ctx.restore();
  },
  stairs(d, art) {
    const { ctx, pen, fw, fh } = d;
    const z = art.height ?? 40;
    const dir = art.dir ?? 'x-';
    const stone = art.color ?? '#c9b08a';
    const n = Math.max(4, Math.round(z / 8));
    const slices: { x0: number; y0: number; x1: number; y1: number; h: number }[] = [];
    for (let i = 0; i < n; i++) {
      const t0 = i / n;
      const t1 = (i + 1) / n;
      const hgt = (z * (i + 1)) / n;
      if (dir === 'x-') slices.push({ x0: fw * (1 - t1), y0: 0, x1: fw * (1 - t0), y1: fh, h: hgt });
      else if (dir === 'x+') slices.push({ x0: fw * t0, y0: 0, x1: fw * t1, y1: fh, h: hgt });
      else if (dir === 'y-') slices.push({ x0: 0, y0: fh * (1 - t1), x1: fw, y1: fh * (1 - t0), h: hgt });
      else slices.push({ x0: 0, y0: fh * t0, x1: fw, y1: fh * t1, h: hgt });
    }
    slices.sort((a, b) => a.x0 + a.y0 - (b.x0 + b.y0));
    for (const s of slices) {
      pen.box(s.x0, s.y0, s.x1, s.y1, 0, s.h, { top: shade(stone, 0.12), left: shade(stone, -0.08), right: shade(stone, -0.32) });
      d.line(pen.p(s.x0, s.y1, s.h), pen.p(s.x1, s.y1, s.h), rgba('#fff2d8', 0.35), 1);
    }
    void ctx;
  },
  'cypress-young'(d) {
    const { ctx, pen, fw, fh, rng } = d;
    const [x, y] = pen.p(fw / 2, fh / 2);
    softShadow(ctx, x + 16, y + 2, 30, 12, 0.4);
    ctx.fillStyle = '#4b3221';
    ctx.fillRect(x - 3, y - 18, 6, 18);
    for (let i = 0; i < 7; i++) {
      const t = i / 6;
      const r = 18 * Math.sin((1 - t) * Math.PI * 0.55 + 0.25) + 3;
      ellipse(ctx, x + (rng() - 0.5) * 4, y - 16 - t * 120, r, r * 1.3, mix('#1f4a2c', '#3f7a3e', t * 0.6 + rng() * 0.2));
    }
  },
  fig(d) {
    const { ctx, pen, fw, fh, rng } = d;
    const [x, y] = pen.p(fw / 2, fh / 2);
    softShadow(ctx, x + 26, y + 6, 70, 26, 0.4);
    d.line([x, y], [x - 6, y - 50], '#6a5040', 10);
    d.line([x - 4, y - 40], [x - 30, y - 80], '#6a5040', 6);
    d.line([x - 4, y - 44], [x + 26, y - 86], '#6a5040', 6);
    for (let i = 0; i < 22; i++) {
      const a = rng() * Math.PI * 2;
      const r = rng() * 56;
      ellipse(ctx, x - 2 + Math.cos(a) * r, y - 104 + Math.sin(a) * r * 0.55, 20, 15, mix('#2f5a2a', '#6a9040', rng()));
    }
    for (let i = 0; i < 8; i++) ellipse(ctx, x - 30 + rng() * 60, y - 130 + rng() * 40, 6, 4, rgba('#b8d080', 0.35));
  },
  'vine-pergola'(d) {
    const { ctx, pen, fw, fh, rng } = d;
    const z = 104;
    for (const [x, y] of [
      [0.1, 0.1],
      [fw - 0.1, 0.1],
      [0.1, fh - 0.1],
      [fw - 0.1, fh - 0.1]
    ]) d.post(x, y, 0, z, '#5a3a22', 5);
    for (let x = 0.1; x <= fw; x += 0.5) d.line(pen.p(x, 0, z + 4), pen.p(x, fh, z), '#6a4428', 3);
    for (let i = 0; i < (fw * fh) * 14; i++) {
      const p = pen.p(rng() * fw, rng() * fh, z + 6);
      ellipse(ctx, p[0], p[1], 10 + rng() * 6, 6 + rng() * 4, mix('#2f5a2a', '#7a9a40', rng()));
    }
    for (let i = 0; i < 6; i++) {
      const p = pen.p(rng() * fw, fh - 0.05, z - 4);
      ellipse(ctx, p[0], p[1] + 8, 4, 7, '#5a2a5a');
    }
  },
  'warning-sign'(d) {
    const { ctx, pen, fw, fh } = d;
    const [x, y] = pen.p(fw / 2, fh / 2);
    softShadow(ctx, x + 4, y, 16, 6, 0.3);
    d.line([x, y], [x, y - 70], '#5a3a22', 4);
    // Panneau rayé rouge et clair : signal d'interdiction (sans texte lisible : écriture non définie).
    const pts: Point[] = [[x - 26, y - 82], [x + 26, y - 70], [x + 26, y - 44], [x - 26, y - 56]];
    fillPolygon(ctx, pts, '#efe4c8');
    ctx.save();
    polygon(ctx, pts);
    ctx.clip();
    for (let k = -4; k < 6; k++) d.line([x - 30 + k * 12, y - 40], [x - 14 + k * 12, y - 90], '#a82a20', 5);
    ctx.restore();
    ctx.strokeStyle = '#2a1a10';
    ctx.lineWidth = 1.5;
    polygon(ctx, pts);
    ctx.stroke();
  },
  'rope-barrier'(d) {
    const { ctx, pen, rng } = d;
    const n = Math.max(2, Math.round(d.longSide * 1.2) + 1);
    const posts: Point[] = [];
    for (let i = 0; i < n; i++) {
      const [gx, gy] = d.alignedEnds(i / (n - 1));
      posts.push(pen.p(gx, gy, 40));
      d.post(gx, gy, 0, 40, '#5a3a22', 3);
    }
    for (let i = 0; i < n - 1; i++) {
      const pts = d.sag(posts[i], posts[i + 1], 8, '#b89a60', 1.5);
      const [x, y] = pts[8];
      fillPolygon(ctx, [[x - 4, y], [x + 4, y], [x + 2, y + 14], [x - 3, y + 12]], rng() < 0.5 ? '#a82a20' : '#efe4c8');
    }
  },
  'fire-ruin'(d) {
    const { ctx } = d;
    d.rubble(30, d.fw * 0.8, d.fh * 0.8, ['#5a4030', '#1a100a'], 14);
    for (let i = 0; i < 3; i++) {
      const a = d.along(0.1 + d.rng() * 0.3, (d.rng() - 0.5) * 0.4, 4);
      const b = d.along(0.6 + d.rng() * 0.3, (d.rng() - 0.5) * 0.4, 20);
      d.line(a, b, '#1a0e08', 7);
    }
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const g = ctx.createRadialGradient(d.cx, d.cy - 10, 0, d.cx, d.cy - 10, 50);
    g.addColorStop(0, 'rgba(255,110,30,0.5)');
    g.addColorStop(1, 'rgba(255,110,30,0)');
    ctx.fillStyle = g;
    ctx.fillRect(d.cx - 50, d.cy - 60, 100, 100);
    ctx.restore();
  },
  'room-shell'(d, art) {
    const { ctx, pen, fw, fh, rng } = d;
    // Murs du fond d'une pièce (coupe « maison de poupée ») : deux murs, le long des bords nord-ouest.
    const z = 180;
    const wall = art.color ?? '#d8c4a0';
    const t = 0.25;
    pen.box(0, 0, fw, t, 0, z, { top: shade(wall, -0.3), left: shade(wall, -0.18), right: shade(wall, -0.4) });
    pen.box(0, 0, t, fh, 0, z, { top: shade(wall, -0.3), left: shade(wall, -0.05), right: shade(wall, -0.4) });
    // Face intérieure visible des murs : mur gauche (le long de x, face y = t) et mur droit (face x = t).
    const wallA = [pen.p(t, t, 0), pen.p(fw, t, 0), pen.p(fw, t, z), pen.p(t, t, z)];
    const wallB = [pen.p(t, t, 0), pen.p(t, fh, 0), pen.p(t, fh, z), pen.p(t, t, z)];
    fillPolygon(ctx, wallA, shade(wall, -0.22));
    fillPolygon(ctx, wallB, shade(wall, -0.06));
    // Soubassement peint et frise.
    fillPolygon(ctx, [pen.p(t, t, 0), pen.p(fw, t, 0), pen.p(fw, t, 34), pen.p(t, t, 34)], shade(art.accent ?? '#8a4a2e', -0.25));
    fillPolygon(ctx, [pen.p(t, t, 0), pen.p(t, fh, 0), pen.p(t, fh, 34), pen.p(t, t, 34)], shade(art.accent ?? '#8a4a2e', -0.1));
    for (const [a, b] of [
      [pen.p(t, t, 130), pen.p(fw, t, 130)],
      [pen.p(t, t, 130), pen.p(t, fh, 130)]
    ]) d.line(a, b, '#2f6f73', 6);
    // Hautes fenêtres à claustra laissant passer une lumière orangée.
    for (let i = 1; i < fw - 1; i += 2.5) {
      const c = pen.p(i + 0.5, t, 100);
      fillPolygon(ctx, [[c[0] - 14, c[1] + 26], [c[0] + 14, c[1] + 12], [c[0] + 14, c[1] - 22], [c[0] - 14, c[1] - 8]], '#f0b060');
      ctx.strokeStyle = '#5a2e14';
      ctx.lineWidth = 1;
      for (let k = -3; k <= 3; k++) d.line([c[0] + k * 4, c[1] + 22 - k * 2], [c[0] + k * 4, c[1] - 14 - k * 2], '#5a2e14', 1);
    }
    for (let i = 0; i < 20; i++) {
      const p = rng() < 0.5 ? pen.p(t + rng() * (fw - t), t, 40 + rng() * 120) : pen.p(t, t + rng() * (fh - t), 40 + rng() * 120);
      ctx.fillStyle = rgba('#3a2414', 0.06);
      ctx.fillRect(p[0], p[1], 20, 8);
    }
  },
  shelf(d) {
    const { pen, fw, fh, rng, ctx } = d;
    pen.box(0.05, 0.05, fw - 0.05, fh - 0.05, 0, 90, woodColors('#6a4428'));
    for (let k = 0; k < 3; k++) {
      const z = 20 + k * 26;
      for (let i = 0; i < 5; i++) {
        const [x, y] = d.alongX ? pen.p(0.15 + (i / 4) * (fw - 0.3), fh - 0.02, z) : pen.p(fw - 0.02, 0.15 + (i / 4) * (fh - 0.3), z);
        ctx.fillStyle = ['#b8643a', '#e0b050', '#2f6f73', '#e8dcc0', '#8a3a4a'][Math.floor(rng() * 5)];
        ctx.fillRect(x - 4, y - 12, 8, 12);
      }
    }
  },
  bedroll(d, art) {
    const { pen, fw, fh, rng } = d;
    // Couvertures de laine aux teintes passées (pas de couleurs vives sur un lit de fortune).
    const c = art.color ?? mix(CLOTHS[Math.floor(rng() * CLOTHS.length)], '#8a7a62', 0.55);
    pen.box(0.15, 0.2, fw - 0.15, fh - 0.2, 0, 5, { top: c, left: shade(c, -0.2), right: shade(c, -0.4) });
    const p = pen.p(0.35, fh / 2, 5);
    ellipse(d.ctx, p[0], p[1] - 2, 9, 5, '#efe4c8');
  },
  curtain(d, art) {
    const { ctx } = d;
    const a = d.along(0, 0, 110);
    const b = d.along(1, 0, 110);
    d.line(a, b, '#4a2e18', 3);
    const n = 8;
    for (let i = 0; i < n; i++) {
      const t0 = i / n;
      const t1 = (i + 1) / n;
      const p0: Point = [a[0] + (b[0] - a[0]) * t0, a[1] + (b[1] - a[1]) * t0];
      const p1: Point = [a[0] + (b[0] - a[0]) * t1, a[1] + (b[1] - a[1]) * t1];
      fillPolygon(ctx, [p0, p1, [p1[0], p1[1] + 100], [p0[0], p0[1] + 100]], shade(art.color ?? '#8a3a2e', i % 2 ? -0.12 : 0.05));
    }
  }
};
