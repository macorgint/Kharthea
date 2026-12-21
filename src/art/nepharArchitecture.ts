import { TILE_H, TILE_W } from '../core/config';
import type { NepharBuildingArt } from '../world/types';
import type { PaintedObject } from './buildingArt';
import { createCanvas, createRng, fillPolygon, IsoPen, mix, polygon, rgba, shade, softShadow, type Point } from './canvasUtils';

/**
 * Architecture de Karthéa (V2) — PROPOSITION DE DIRECTION ARTISTIQUE, non canonique.
 *
 * Intention : une ville ancienne et stratifiée. Les soubassements sont faits de gros blocs anciens (souvent
 * de teintes différentes : réemplois de constructions plus anciennes), les étages sont enduits à la chaux
 * et séparés par des frises peintes. Un motif « à gradins » revient partout (linteaux, merlons des
 * parapets, pinacles) pour donner une signature reconnaissable sans copier une civilisation réelle.
 * Oriels en bois, terrasses, escaliers extérieurs et toiles tendues expriment la densité et la vie.
 *
 * Tout est dessiné en code (Canvas 2D) en attendant de vraies illustrations : remplacer la texture
 * `obj-<type>` suffit (voir README).
 */

const HALF_W = TILE_W / 2;
const HALF_H = TILE_H / 2;
const MARGIN = 48;

type Face = 'left' | 'right';

interface Block {
  x0: number;
  y0: number;
  x1: number;
  y1: number;
  z0: number;
  z1: number;
}

/** Regroupe le contexte de dessin d'un bâtiment et les fonctions de projection sur ses faces. */
class Painter {
  constructor(
    readonly ctx: CanvasRenderingContext2D,
    readonly pen: IsoPen,
    readonly rng: () => number,
    readonly art: NepharBuildingArt
  ) {}

  /** Point d'une face : u le long de la face, z la hauteur, out la saillie vers l'extérieur. */
  fp(b: Block, face: Face, u: number, z: number, out = 0): Point {
    return face === 'left' ? this.pen.p(b.x0 + u, b.y1 + out, z) : this.pen.p(b.x1 + out, b.y0 + u, z);
  }

  len(b: Block, face: Face): number {
    return face === 'left' ? b.x1 - b.x0 : b.y1 - b.y0;
  }

  quad(b: Block, face: Face, u0: number, u1: number, z0: number, z1: number, out = 0): Point[] {
    return [this.fp(b, face, u0, z0, out), this.fp(b, face, u1, z0, out), this.fp(b, face, u1, z1, out), this.fp(b, face, u0, z1, out)];
  }

  /** Teinte d'une face selon l'éclairage (lumière rasante de fin de journée venant de la gauche). */
  lit(color: string, face: Face): string {
    return face === 'left' ? shade(mix(color, '#ffd9a0', 0.08), 0.02) : shade(mix(color, '#5a4a6a', 0.12), -0.26);
  }

  /** Ouverture à linteau à gradins : rectangle surmonté de deux redents. */
  steppedOpening(b: Block, face: Face, uc: number, halfW: number, z0: number, z1: number, step: number, out = 0): Point[] {
    const s1 = halfW * 0.62;
    const s2 = halfW * 0.28;
    return [
      this.fp(b, face, uc - halfW, z0, out),
      this.fp(b, face, uc + halfW, z0, out),
      this.fp(b, face, uc + halfW, z1, out),
      this.fp(b, face, uc + s1, z1, out),
      this.fp(b, face, uc + s1, z1 + step, out),
      this.fp(b, face, uc + s2, z1 + step, out),
      this.fp(b, face, uc + s2, z1 + step * 2, out),
      this.fp(b, face, uc - s2, z1 + step * 2, out),
      this.fp(b, face, uc - s2, z1 + step, out),
      this.fp(b, face, uc - s1, z1 + step, out),
      this.fp(b, face, uc - s1, z1, out),
      this.fp(b, face, uc - halfW, z1, out)
    ];
  }

  fillClip(points: Point[], draw: () => void): void {
    const ctx = this.ctx;
    ctx.save();
    polygon(ctx, points);
    ctx.clip();
    draw();
    ctx.restore();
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
}

export interface NepharLayout {
  floors: number;
  floorH: number;
  stoneTop: number;
  height: number;
  crownExtra: number;
}

export function nepharLayout(art: NepharBuildingArt, w: number, h: number): NepharLayout {
  const floors = Math.max(1, Math.min(5, art.floors));
  const floorH = art.floorHeight ?? (art.monumental ? 70 : 54);
  const stoneTop = art.monumental ? floorH * Math.min(2, floors) : Math.min(floorH, 40 + floors * 4);
  const height = 12 + floors * floorH;
  const crown = art.crown ?? 'stepped';
  const crownExtra = crown === 'dome' ? Math.min(w, h) * 50 + 60 : crown === 'loggia' ? 80 : crown === 'canopy' ? 70 : 40;
  return { floors, floorH, stoneTop, height, crownExtra };
}

/** Dessine un bâtiment de Karthéa dans une texture. */
export function paintNepharBuilding(art: NepharBuildingArt, w: number, h: number, seed: number): PaintedObject {
  const layout = nepharLayout(art, w, h);
  const damage = art.damage ?? 0;
  const width = (w + h) * HALF_W + MARGIN * 2 + HALF_W;
  const top = layout.height + layout.crownExtra + MARGIN;
  const height = (w + h) * HALF_H + top + MARGIN;
  const anchorX = MARGIN + h * HALF_W;
  const anchorY = top;
  const { canvas, ctx } = createCanvas(width, height);
  const pen = new IsoPen(ctx, anchorX, anchorY, HALF_W, HALF_H);
  const rng = createRng(seed);
  const P = new Painter(ctx, pen, rng, art);

  // Ombre portée au sol (vers la droite : soleil bas à l'ouest).
  ctx.save();
  ctx.globalAlpha = 0.3;
  const reach = Math.min(1.4, layout.height / 120);
  fillPolygon(ctx, [pen.p(0, h), pen.p(w, h), pen.p(w + reach, h + reach * 0.15), pen.p(w + reach, reach * 0.2), pen.p(w, 0)], '#1a0f0c');
  ctx.restore();

  if (damage === 3) {
    paintRuin(P, w, h, layout);
    return { canvas, anchorX, anchorY };
  }

  const front: Face = art.front ?? 'left';
  const stairDepth = art.stair ? 0.42 : 0;
  const body: Block = { x0: 0, y0: 0, x1: w, y1: h - stairDepth, z0: 0, z1: layout.height };
  const setback = art.setback && layout.floors >= 2 ? Math.min(art.setback, Math.min(w, h) - 1) : 0;
  const lowerTop = setback > 0 ? 12 + (layout.floors - 1) * layout.floorH : layout.height;
  const lower: Block = { ...body, z1: lowerTop };

  paintPlinth(P, lower);
  const lowerFloors = setback > 0 ? layout.floors - 1 : layout.floors;
  for (const face of ['right', 'left'] as Face[]) {
    paintWall(P, lower, face, layout, 0, lowerFloors, front);
  }
  paintEdge(P, lower);

  if (setback > 0) {
    // Corniche et toit-terrasse du bloc inférieur, puis le dernier étage en retrait.
    paintCornice(P, lower);
    paintRoofSurface(P, lower);
    const upper: Block = { x0: 0, y0: 0, x1: lower.x1 - setback, y1: lower.y1 - setback, z0: lowerTop, z1: layout.height };
    for (const face of ['right', 'left'] as Face[]) {
      paintWall(P, upper, face, layout, layout.floors - 1, layout.floors, front);
    }
    paintEdge(P, upper);
    paintCrown(P, upper, art.crown ?? 'stepped', layout);
    paintTerraceLife(P, lower, upper);
    paintParapet(P, lower, true);
  } else {
    paintCrown(P, lower, art.crown ?? 'stepped', layout);
  }

  if (art.monumental) {
    paintPortico(P, lower, front, layout);
  }
  if (art.stair) {
    paintExteriorStair(P, body, h, lowerTop);
  }
  if (art.awning) {
    paintAwning(P, lower, front, art.awning);
  }
  if (art.posters) {
    paintPosters(P, lower, front === 'left' ? 'right' : 'left', art.posters);
  }
  if (damage >= 1) {
    paintScars(P, lower, layout, damage);
  }
  if (damage >= 2) {
    paintBreach(P, lower, layout);
  }
  return { canvas, anchorX, anchorY };
}

function paintPlinth(P: Painter, b: Block): void {
  const stone = P.art.stone;
  const o = 0.06;
  P.pen.box(b.x0 - o, b.y0 - o, b.x1 + o, b.y1 + o, 0, 9, {
    top: shade(stone, -0.05),
    left: P.lit(shade(stone, -0.18), 'left'),
    right: P.lit(shade(stone, -0.18), 'right')
  });
}

function paintEdge(P: Painter, b: Block): void {
  P.line(P.pen.p(b.x1, b.y1, Math.max(9, b.z0)), P.pen.p(b.x1, b.y1, b.z1), rgba('#fff2d8', 0.22), 2);
}

/** Mur d'une face : pierre en bas, enduit en haut, frises, ouvertures. */
function paintWall(P: Painter, b: Block, face: Face, layout: NepharLayout, floorFrom: number, floorTo: number, front: Face): void {
  const { ctx, rng, art } = P;
  const len = P.len(b, face);
  const z0 = Math.max(b.z0, 9);
  const z1 = b.z1;
  const pts = P.quad(b, face, 0, len, z0, z1);
  const plaster = P.lit(art.plaster, face);
  const stone = P.lit(art.stone, face);
  const stoneTop = Math.min(z1, layout.stoneTop);
  const damage = art.damage ?? 0;

  P.fillClip(pts, () => {
    // Enduit : dégradé vertical (plus clair en haut) et marbrures peintes.
    const yTop = P.fp(b, face, 0, z1)[1];
    const yBottom = P.fp(b, face, len, z0)[1];
    const g = ctx.createLinearGradient(0, yTop - 40, 0, yBottom);
    g.addColorStop(0, shade(plaster, 0.1));
    g.addColorStop(1, shade(plaster, -0.12));
    fillPolygon(ctx, pts, g);
    for (let i = 0; i < len * 60; i++) {
      const [x, y] = P.fp(b, face, rng() * len, z0 + rng() * (z1 - z0));
      ctx.fillStyle = rng() < 0.55 ? rgba('#3a2414', 0.04 + rng() * 0.05) : rgba('#fff6e6', 0.05 + rng() * 0.05);
      ctx.beginPath();
      ctx.ellipse(x, y, 3 + rng() * 9, 1.5 + rng() * 3, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    // Coulures sous la corniche.
    for (let i = 0; i < len * 3; i++) {
      const a = P.fp(b, face, rng() * len, z1 - 4);
      const g2 = ctx.createLinearGradient(0, a[1], 0, a[1] + 30 + rng() * 40);
      g2.addColorStop(0, rgba('#2a1a10', 0.16));
      g2.addColorStop(1, rgba('#2a1a10', 0));
      ctx.fillStyle = g2;
      ctx.fillRect(a[0] - 2, a[1], 3 + rng() * 4, 70);
    }

    // Soubassement en gros blocs anciens (réemplois de teintes différentes).
    if (stoneTop > z0) {
      const course = art.monumental ? 22 : 17;
      let row = 0;
      for (let z = z0; z < stoneTop; z += course) {
        const zt = Math.min(stoneTop, z + course);
        let u = -(row % 2) * 0.27;
        row++;
        while (u < len) {
          const bl = 0.38 + rng() * 0.3;
          const reuse = rng() < 0.12;
          const tone = reuse ? mix(stone, rng() < 0.5 ? '#8a7a68' : '#c79a6a', 0.5) : shade(stone, (rng() - 0.5) * 0.16);
          const q = P.quad(b, face, Math.max(0, u), Math.min(len, u + bl), z, zt);
          fillPolygon(ctx, q, tone);
          ctx.strokeStyle = rgba('#2a1c12', 0.4);
          ctx.lineWidth = 1.2;
          polygon(ctx, q);
          ctx.stroke();
          P.line(q[3], q[2], rgba('#fff0d0', 0.14), 1);
          u += bl;
        }
      }
      P.line(P.fp(b, face, 0, stoneTop + 1), P.fp(b, face, len, stoneTop + 1), rgba('#1a0f08', 0.25), 2);
    }

    // Occlusion au pied du mur.
    if (b.z0 < 10) {
      const foot = P.fp(b, face, len / 2, z0);
      const ao = ctx.createLinearGradient(0, foot[1] - 26, 0, foot[1] + 10);
      ao.addColorStop(0, rgba('#120a06', 0));
      ao.addColorStop(1, rgba('#120a06', 0.32));
      ctx.fillStyle = ao;
      ctx.fillRect(0, foot[1] - 60, ctx.canvas.width, 120);
    }
  });

  // Frises peintes entre les étages.
  for (let f = Math.max(1, floorFrom); f < floorTo; f++) {
    const zf = 12 + f * layout.floorH - 4;
    if (art.frieze) {
      paintFrieze(P, b, face, zf - 7, zf + 3, art.frieze, art.accent ?? '#e8c070');
    } else {
      fillPolygon(ctx, P.quad(b, face, 0, len, zf - 2, zf + 3, 0.02), shade(stone, 0.05));
    }
  }

  // Ouvertures, étage par étage.
  const isFront = face === front;
  for (let f = floorFrom; f < floorTo; f++) {
    const zBase = 12 + f * layout.floorH;
    if (f === 0) {
      paintGroundFloor(P, b, face, zBase, layout, isFront);
      continue;
    }
    const spacing = art.monumental ? 1.2 : 1.05;
    const count = Math.max(1, Math.floor(len / spacing));
    const pad = (len - count * spacing) / 2;
    for (let i = 0; i < count; i++) {
      const u = pad + spacing * (i + 0.5);
      if (art.oriels && isFront && i === Math.floor(count / 2)) {
        paintOriel(P, b, face, u, zBase, layout.floorH);
      } else {
        paintWindow(P, b, face, u, zBase + 10, layout.floorH - 24, damage);
      }
    }
    if (art.balcony && isFront && f === floorTo - 1 && len >= 2) {
      paintBalcony(P, b, face, Math.min(len - 1.6, 0.25), zBase, layout.floorH);
    }
  }

  if (art.lanterns && isFront && floorFrom === 0) {
    for (const u of [0.3, len - 0.3]) {
      paintLantern(P, P.fp(b, face, u, 12 + Math.min(layout.floorH, 54) - 6, 0.12));
    }
  }
}

function paintFrieze(P: Painter, b: Block, face: Face, z0: number, z1: number, color: string, accent: string): void {
  const { ctx } = P;
  const len = P.len(b, face);
  const band = P.quad(b, face, 0, len, z0, z1, 0.03);
  fillPolygon(ctx, band, P.lit(color, face));
  P.fillClip(band, () => {
    const n = Math.max(3, Math.round(len * 6));
    const zm = (z0 + z1) / 2;
    for (let i = 0; i < n; i++) {
      const u0 = (i / n) * len;
      const u1 = ((i + 1) / n) * len;
      const um = (u0 + u1) / 2;
      fillPolygon(
        ctx,
        [P.fp(b, face, u0, zm, 0.03), P.fp(b, face, um, z1, 0.03), P.fp(b, face, u1, zm, 0.03), P.fp(b, face, um, z0, 0.03)],
        P.lit(i % 2 ? accent : shade(accent, -0.3), face)
      );
      fillPolygon(
        ctx,
        [P.fp(b, face, um - 0.03, zm, 0.03), P.fp(b, face, um, zm + 2, 0.03), P.fp(b, face, um + 0.03, zm, 0.03), P.fp(b, face, um, zm - 2, 0.03)],
        '#f6ead0'
      );
    }
  });
  P.line(P.fp(b, face, 0, z1, 0.04), P.fp(b, face, len, z1, 0.04), rgba('#fff2d8', 0.35), 1.5);
  P.line(P.fp(b, face, 0, z0, 0.04), P.fp(b, face, len, z0, 0.04), rgba('#1a0f08', 0.35), 1.5);
}

function paintWindow(P: Painter, b: Block, face: Face, u: number, z: number, hgt: number, damage: number): void {
  const { ctx, rng, art } = P;
  const halfW = 0.16;
  const winH = Math.max(14, Math.min(34, hgt));
  fillPolygon(ctx, P.steppedOpening(b, face, u, halfW + 0.05, z - 4, z + winH, 4), P.lit(shade(art.stone, 0.12), face));
  const opening = P.steppedOpening(b, face, u, halfW, z, z + winH - 2, 3);
  const r = rng();
  const boarded = damage >= 1 && r < 0.35;
  const broken = damage >= 1 && !boarded && r < 0.6;
  const lit = !broken && !boarded && r > 0.68;
  const glass = broken ? '#0c0705' : lit ? (face === 'left' ? '#ffc97a' : '#e89a52') : face === 'left' ? '#2b1f1d' : '#1d1416';
  fillPolygon(ctx, opening, glass);
  P.fillClip(opening, () => {
    fillPolygon(ctx, P.quad(b, face, u - halfW, u + halfW, z + winH - 8, z + winH + 10), rgba('#000000', 0.3));
    if (!broken && !boarded) {
      // Claustra de bois (grille losangée).
      ctx.strokeStyle = rgba(lit ? '#5a2e14' : '#6a4a32', 0.8);
      ctx.lineWidth = 1;
      for (let k = -4; k <= 4; k++) {
        const a = P.fp(b, face, u + k * 0.06, z);
        const c = P.fp(b, face, u + k * 0.06 + 0.2, z + winH);
        const d = P.fp(b, face, u + k * 0.06 - 0.2, z + winH);
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(c[0], c[1]);
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(d[0], d[1]);
        ctx.stroke();
      }
    }
  });
  if (lit) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    const c = P.fp(b, face, u, z + winH / 2);
    const glow = ctx.createRadialGradient(c[0], c[1], 0, c[0], c[1], 30);
    glow.addColorStop(0, 'rgba(255,170,90,0.3)');
    glow.addColorStop(1, 'rgba(255,170,90,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(c[0] - 30, c[1] - 30, 60, 60);
    ctx.restore();
  }
  if (!broken && !boarded && rng() < 0.4) {
    const shutter = P.lit(art.accent ? shade(art.accent, -0.35) : '#6a4a2e', face);
    fillPolygon(ctx, P.quad(b, face, u - halfW - 0.12, u - halfW, z, z + winH - 2, 0.04), shutter);
    fillPolygon(ctx, P.quad(b, face, u + halfW, u + halfW + 0.12, z, z + winH - 2, 0.04), shade(shutter, -0.1));
  }
  fillPolygon(ctx, P.quad(b, face, u - halfW - 0.05, u + halfW + 0.05, z - 5, z - 1, 0.05), P.lit(shade(art.stone, 0.2), face));
  if (boarded) {
    for (let k = 0; k < 2; k++) {
      const a = P.fp(b, face, u - halfW - 0.04, z + 4 + k * 12 + rng() * 4, 0.05);
      const c = P.fp(b, face, u + halfW + 0.04, z + 8 + k * 12 - rng() * 4, 0.05);
      P.line(a, c, '#7a5434', 5);
      P.line(a, c, rgba('#2a1608', 0.4), 1);
    }
  }
  if (!broken && !boarded && rng() < 0.25) {
    // Pot de fleurs ou linge à la fenêtre.
    const p = P.fp(b, face, u, z - 2, 0.1);
    if (rng() < 0.5) {
      ctx.fillStyle = '#a0522d';
      ctx.fillRect(p[0] - 5, p[1] - 6, 10, 6);
      ctx.fillStyle = '#4d7a3a';
      ctx.beginPath();
      ctx.ellipse(p[0], p[1] - 9, 8, 5, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#e8a0b0';
      ctx.fillRect(p[0] - 3, p[1] - 12, 2, 2);
    } else {
      const cloth = ['#c9a46a', '#8a3a3a', '#3a6a7a', '#e8dcc0'][Math.floor(rng() * 4)];
      fillPolygon(ctx, [P.fp(b, face, u - 0.14, z, 0.08), P.fp(b, face, u + 0.14, z, 0.08), P.fp(b, face, u + 0.12, z - 18, 0.08), P.fp(b, face, u - 0.1, z - 16, 0.08)], P.lit(cloth, face));
    }
  }
}

function paintDoor(P: Painter, b: Block, face: Face, u: number, z: number, wide: boolean): void {
  const { ctx, art } = P;
  const halfW = wide ? 0.42 : 0.24;
  const doorH = wide ? 46 : 40;
  fillPolygon(ctx, P.steppedOpening(b, face, u, halfW + 0.07, z - 2, z + doorH + 4, 5), P.lit(shade(art.stone, 0.14), face));
  fillPolygon(ctx, P.steppedOpening(b, face, u, halfW, z, z + doorH, 4), '#1a100a');
  const leaf = P.quad(b, face, u - halfW + 0.04, u + halfW - 0.04, z, z + doorH - 2);
  fillPolygon(ctx, leaf, P.lit(art.accent ? shade(art.accent, -0.45) : '#5a3a22', face));
  const n = wide ? 6 : 4;
  P.fillClip(leaf, () => {
    for (let k = 1; k < n; k++) {
      const uu = u - halfW + (2 * halfW * k) / n;
      P.line(P.fp(b, face, uu, z), P.fp(b, face, uu, z + doorH), rgba('#1a0c04', 0.45), 1);
    }
  });
  ctx.fillStyle = '#d6b060';
  for (let k = 0; k < n; k++) {
    for (const zz of [z + 10, z + doorH - 12]) {
      const p = P.fp(b, face, u - halfW + 0.08 + ((2 * halfW - 0.16) * k) / Math.max(1, n - 1), zz);
      ctx.fillRect(p[0] - 1, p[1] - 1, 2, 2);
    }
  }
  fillPolygon(ctx, P.quad(b, face, u - halfW - 0.08, u + halfW + 0.08, z - 4, z, 0.08), P.lit(shade(art.stone, 0.25), face));
}

function paintGroundFloor(P: Painter, b: Block, face: Face, z: number, layout: NepharLayout, isFront: boolean): void {
  const { ctx, rng, art } = P;
  const len = P.len(b, face);
  const kind = art.ground ?? 'house';
  const fh = Math.min(layout.floorH, 60);
  if (!isFront || kind === 'blank') {
    // Faces secondaires : petits jours hauts.
    const count = Math.max(1, Math.floor(len / 1.4));
    for (let i = 0; i < count; i++) {
      paintWindow(P, b, face, (len / count) * (i + 0.5), z + fh - 34, 14, art.damage ?? 0);
    }
    return;
  }
  if (kind === 'arcade') {
    const n = Math.max(2, Math.round(len / 0.9));
    const span = len / n;
    for (let i = 0; i < n; i++) {
      const u = span * (i + 0.5);
      const opening = P.steppedOpening(b, face, u, span * 0.36, z - 3, z + fh - 22, 5);
      fillPolygon(ctx, opening, '#20140c');
      P.fillClip(opening, () => {
        for (let k = 0; k < 3; k++) {
          const p = P.fp(b, face, u + (rng() - 0.5) * span * 0.5, z + 2);
          ctx.fillStyle = rgba(['#8a5a2a', '#6a3a2a', '#a07a4a'][k], 0.7);
          ctx.beginPath();
          ctx.ellipse(p[0], p[1] - 6, 6, 8, 0, 0, Math.PI * 2);
          ctx.fill();
        }
        const g = ctx.createLinearGradient(0, P.fp(b, face, u, z + 40)[1], 0, P.fp(b, face, u, z)[1]);
        g.addColorStop(0, rgba('#000000', 0.55));
        g.addColorStop(1, rgba('#000000', 0));
        ctx.fillStyle = g;
        ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
      });
    }
    return;
  }
  if (kind === 'shop' || kind === 'workshop') {
    const u = len / 2;
    const halfW = Math.min(0.9, len * 0.34);
    const opening = P.steppedOpening(b, face, u, halfW, z - 3, z + fh - 22, 5);
    fillPolygon(ctx, opening, '#24160c');
    P.fillClip(opening, () => {
      fillPolygon(ctx, P.quad(b, face, u - halfW, u + halfW, z - 3, z + 12, -0.05), P.lit('#6a4428', face));
      for (let shelf = 0; shelf < 2; shelf++) {
        const zz = z + 18 + shelf * 10;
        P.line(P.fp(b, face, u - halfW, zz, -0.2), P.fp(b, face, u + halfW, zz, -0.2), rgba('#8a6038', 0.8), 2);
        for (let k = 0; k < 8; k++) {
          const p = P.fp(b, face, u - halfW + 0.1 + rng() * (halfW * 2 - 0.2), zz + 1, -0.2);
          ctx.fillStyle = ['#c9643a', '#e0b050', '#7a8a4a', '#b0a080', '#8a3a4a'][Math.floor(rng() * 5)];
          ctx.fillRect(p[0] - 2, p[1] - 6, 4, 6);
        }
      }
      const g = ctx.createLinearGradient(0, P.fp(b, face, u, z + 45)[1], 0, P.fp(b, face, u, z)[1]);
      g.addColorStop(0, rgba('#000000', 0.55));
      g.addColorStop(1, rgba('#000000', 0));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    });
    if (kind === 'workshop') {
      fillPolygon(ctx, P.quad(b, face, u - halfW - 0.3, u - halfW, z - 3, z + fh - 24, 0.05), P.lit('#6a4a2e', face));
    } else {
      fillPolygon(ctx, P.quad(b, face, u - halfW, u + halfW, z + fh - 26, z + fh - 20, 0.06), P.lit('#7a5434', face));
    }
    // Enseigne peinte (signes abstraits : aucune écriture canonique n'est définie).
    const sign = P.quad(b, face, u - 0.3, u + 0.3, z + fh - 16, z + fh - 7, 0.05);
    fillPolygon(ctx, sign, P.lit(art.accent ?? '#c9a24a', face));
    for (let k = -2; k <= 2; k++) {
      const p = P.fp(b, face, u + k * 0.09, z + fh - 12, 0.06);
      ctx.fillStyle = rgba('#2a1a10', 0.8);
      ctx.fillRect(p[0] - 2, p[1] - 1, 4, 2);
    }
    return;
  }
  if (kind === 'gate') {
    paintDoor(P, b, face, len / 2, z - 3, true);
    return;
  }
  const doorU = len >= 2 ? Math.min(len - 0.6, 0.7 + rng() * (len - 1.4)) : len / 2;
  paintDoor(P, b, face, doorU, z - 3, false);
  for (let u = 0.45; u < len - 0.3; u += 0.95) {
    if (Math.abs(u - doorU) < 0.6) continue;
    paintWindow(P, b, face, u, z + 16, 18, art.damage ?? 0);
  }
}

function paintOriel(P: Painter, b: Block, face: Face, u: number, z: number, floorH: number): void {
  const { ctx, art } = P;
  const wood = art.accent ? shade(art.accent, -0.4) : '#6a4428';
  const half = 0.32;
  const out = 0.28;
  const z0 = z + 4;
  const z1 = z + floorH - 8;
  for (const k of [-1, 1]) {
    fillPolygon(ctx, [P.fp(b, face, u + k * half * 0.8, z0 - 12), P.fp(b, face, u + k * half * 0.8, z0, out), P.fp(b, face, u + k * half * 0.8 + 0.05, z0, out), P.fp(b, face, u + k * half * 0.8 + 0.05, z0 - 12)], shade(wood, -0.2));
  }
  // Joue latérale visible.
  const sideU = face === 'left' ? u + half : u - half;
  fillPolygon(ctx, [P.fp(b, face, sideU, z0), P.fp(b, face, sideU, z0, out), P.fp(b, face, sideU, z1, out), P.fp(b, face, sideU, z1)], face === 'left' ? P.lit(wood, 'right') : shade(wood, 0.05));
  const front = P.quad(b, face, u - half, u + half, z0, z1, out);
  fillPolygon(ctx, front, P.lit(wood, face));
  P.fillClip(front, () => {
    ctx.strokeStyle = rgba('#f0d8a8', 0.35);
    ctx.lineWidth = 1;
    for (let k = -6; k <= 6; k++) {
      const a = P.fp(b, face, u + k * 0.06, z0 + 6, out);
      const c = P.fp(b, face, u + k * 0.06 + 0.3, z1 - 4, out);
      const d = P.fp(b, face, u + k * 0.06 - 0.3, z1 - 4, out);
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(c[0], c[1]);
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(d[0], d[1]);
      ctx.stroke();
    }
    const warm = P.fp(b, face, u, (z0 + z1) / 2, out);
    const g = ctx.createRadialGradient(warm[0], warm[1], 0, warm[0], warm[1], 26);
    g.addColorStop(0, rgba('#ffb060', 0.25));
    g.addColorStop(1, rgba('#ffb060', 0));
    ctx.fillStyle = g;
    ctx.fillRect(warm[0] - 26, warm[1] - 26, 52, 52);
  });
  fillPolygon(ctx, [P.fp(b, face, u - half - 0.05, z1 + 4), P.fp(b, face, u + half + 0.05, z1 + 4), P.fp(b, face, u + half + 0.05, z1 - 2, out + 0.08), P.fp(b, face, u - half - 0.05, z1 - 2, out + 0.08)], shade(wood, 0.15));
}

function paintBalcony(P: Painter, b: Block, face: Face, u0: number, z: number, floorH: number): void {
  const { ctx, rng, art } = P;
  const u1 = Math.min(P.len(b, face) - 0.2, u0 + 1.4);
  const out = 0.34;
  const wood = art.accent ? shade(art.accent, -0.45) : '#5e3e24';
  fillPolygon(ctx, P.steppedOpening(b, face, (u0 + u1) / 2, 0.2, z, z + floorH - 18, 3), '#1e1410');
  fillPolygon(ctx, [P.fp(b, face, u0, z), P.fp(b, face, u1, z), P.fp(b, face, u1, z, out), P.fp(b, face, u0, z, out)], shade(wood, 0.1));
  fillPolygon(ctx, P.quad(b, face, u0, u1, z - 5, z, out), shade(wood, -0.15));
  const cloth = ['#9a3a2e', '#2f6f73', '#c9963a', '#6a3a7a'][Math.floor(rng() * 4)];
  fillPolygon(ctx, [P.fp(b, face, u0 + 0.15, z + 14, out), P.fp(b, face, u0 + 0.75, z + 14, out), P.fp(b, face, u0 + 0.7, z - 22, out), P.fp(b, face, u0 + 0.45, z - 16, out), P.fp(b, face, u0 + 0.2, z - 24, out)], P.lit(cloth, face));
  for (let u = u0; u <= u1 + 0.001; u += 0.12) {
    P.line(P.fp(b, face, u, z, out), P.fp(b, face, u, z + 14, out), wood, 2);
  }
  P.line(P.fp(b, face, u0, z + 14, out), P.fp(b, face, u1, z + 14, out), shade(wood, 0.2), 3);
}

function paintLantern(P: Painter, p: Point): void {
  const { ctx } = P;
  P.line([p[0], p[1] - 16], [p[0] + 8, p[1] - 16], '#2a1a10', 2);
  P.line([p[0] + 8, p[1] - 16], [p[0] + 8, p[1] - 10], '#2a1a10', 1);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  const g = ctx.createRadialGradient(p[0] + 8, p[1] - 4, 0, p[0] + 8, p[1] - 4, 26);
  g.addColorStop(0, 'rgba(255,170,80,0.45)');
  g.addColorStop(1, 'rgba(255,170,80,0)');
  ctx.fillStyle = g;
  ctx.fillRect(p[0] - 20, p[1] - 30, 56, 56);
  ctx.restore();
  ctx.fillStyle = '#3a2414';
  ctx.fillRect(p[0] + 4, p[1] - 10, 8, 2);
  ctx.fillStyle = '#ffc070';
  ctx.fillRect(p[0] + 5, p[1] - 8, 6, 8);
  ctx.fillStyle = '#3a2414';
  ctx.fillRect(p[0] + 4, p[1], 8, 2);
}

function paintCornice(P: Painter, b: Block): void {
  const { ctx, art } = P;
  for (const face of ['left', 'right'] as Face[]) {
    const len = P.len(b, face);
    fillPolygon(ctx, P.quad(b, face, -0.06, len + 0.06, b.z1 - 7, b.z1, 0.06), P.lit(shade(art.stone, 0.15), face));
    P.line(P.fp(b, face, -0.06, b.z1 - 7, 0.06), P.fp(b, face, len + 0.06, b.z1 - 7, 0.06), rgba('#1a0f08', 0.3), 1.5);
  }
}

function paintRoofSurface(P: Painter, b: Block): void {
  const { ctx, pen, rng, art } = P;
  // Terrasse en terre battue enduite : plus sombre que les murs, rapiéçages et traces d'eau.
  const roof = mix(art.plaster, '#9a7a58', 0.55);
  const top = pen.quad(b.x0, b.y0, b.x1, b.y1, b.z1);
  fillPolygon(ctx, top, shade(roof, -0.1));
  P.fillClip(top, () => {
    const area = (b.x1 - b.x0) * (b.y1 - b.y0);
    for (let i = 0; i < area * 4; i++) {
      const p = pen.p(b.x0 + rng() * (b.x1 - b.x0), b.y0 + rng() * (b.y1 - b.y0), b.z1);
      ctx.fillStyle = rgba(rng() < 0.5 ? '#4a3624' : '#f0dcb8', 0.12);
      ctx.beginPath();
      ctx.ellipse(p[0], p[1], 12 + rng() * 26, 6 + rng() * 12, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    for (let i = 0; i < area * 22; i++) {
      const p = pen.p(b.x0 + rng() * (b.x1 - b.x0), b.y0 + rng() * (b.y1 - b.y0), b.z1);
      ctx.fillStyle = rgba(rng() < 0.5 ? '#3a2a1a' : '#fff4dc', 0.1);
      ctx.fillRect(p[0], p[1], 3 + rng() * 6, 1 + rng() * 2);
    }
    // Ombre du parapet arrière sur la terrasse.
    const back = pen.p(b.x0, b.y0, b.z1);
    const g = ctx.createLinearGradient(0, back[1], 0, back[1] + 34);
    g.addColorStop(0, rgba('#1a0f08', 0.3));
    g.addColorStop(1, rgba('#1a0f08', 0));
    ctx.fillStyle = g;
    ctx.fillRect(0, back[1], ctx.canvas.width, 34);
  });
}

function paintRoofItems(P: Painter, b: Block): void {
  const { ctx, pen, rng, art } = P;
  const area = (b.x1 - b.x0) * (b.y1 - b.y0);
  if (area >= 6 && art.crown !== 'canopy') {
    // Édicule d'accès au toit (silhouette plus variée).
    const hut: Block = { x0: b.x0 + 0.2, y0: b.y0 + 0.2, x1: b.x0 + 1.2, y1: b.y0 + 1.1, z0: b.z1, z1: b.z1 + 40 };
    const c = { top: shade(art.plaster, 0.05), left: P.lit(art.plaster, 'left'), right: P.lit(art.plaster, 'right') };
    pen.box(hut.x0, hut.y0, hut.x1, hut.y1, hut.z0, hut.z1, c);
    fillPolygon(ctx, P.steppedOpening(hut, 'left', 0.5, 0.18, hut.z0, hut.z0 + 26, 3), '#24160e');
    pen.box(hut.x0 - 0.05, hut.y0 - 0.05, hut.x1 + 0.05, hut.y1 + 0.05, hut.z1, hut.z1 + 5, { top: shade(art.stone, 0.15), left: P.lit(art.stone, 'left'), right: P.lit(art.stone, 'right') });
  }
  const items = Math.max(1, Math.floor(area * 0.35));
  for (let i = 0; i < items; i++) {
    const gx = b.x0 + 0.5 + rng() * Math.max(0.01, b.x1 - b.x0 - 1);
    const gy = b.y0 + 0.5 + rng() * Math.max(0.01, b.y1 - b.y0 - 1);
    const p = pen.p(gx, gy, b.z1);
    const r = rng();
    if (r < 0.4) {
      softShadow(ctx, p[0] + 4, p[1], 10, 4, 0.4);
      const jar = ctx.createRadialGradient(p[0] - 3, p[1] - 12, 1, p[0], p[1] - 8, 11);
      jar.addColorStop(0, '#e09a60');
      jar.addColorStop(1, '#7a3f20');
      ctx.fillStyle = jar;
      ctx.beginPath();
      ctx.ellipse(p[0], p[1] - 8, 7, 9, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#5a2a14';
      ctx.fillRect(p[0] - 3, p[1] - 18, 6, 3);
    } else if (r < 0.7) {
      ctx.fillStyle = '#9a4a2a';
      ctx.fillRect(p[0] - 6, p[1] - 8, 12, 8);
      ctx.fillStyle = '#4a7a3a';
      ctx.beginPath();
      ctx.ellipse(p[0], p[1] - 14, 11, 8, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#6a9a4a';
      ctx.beginPath();
      ctx.ellipse(p[0] - 3, p[1] - 17, 5, 3, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const a = pen.p(gx - 0.5, gy, b.z1 + 26);
      const c = pen.p(gx + 0.5, gy, b.z1 + 26);
      P.line(pen.p(gx - 0.5, gy, b.z1), a, '#4a3020', 2);
      P.line(pen.p(gx + 0.5, gy, b.z1), c, '#4a3020', 2);
      P.line(a, c, rgba('#e8dcc0', 0.6), 1);
      for (let k = 0; k < 3; k++) {
        const t = 0.2 + k * 0.28;
        const x = a[0] + (c[0] - a[0]) * t;
        const y = a[1] + (c[1] - a[1]) * t + 2;
        ctx.fillStyle = ['#e8dcc0', '#9a3a2e', '#3a6a8a', '#c9a24a'][Math.floor(rng() * 4)];
        ctx.fillRect(x - 5, y, 10, 12 + rng() * 6);
      }
    }
  }
  if (art.roofCloth && art.crown !== 'canopy') {
    paintClothCanopy(P, { ...b, x0: b.x0 + 0.3, y0: b.y0 + 0.3, x1: b.x1 - 0.3, y1: b.y1 - 0.3 }, art.roofCloth, 30);
  }
}

function paintClothCanopy(P: Painter, b: Block, color: string, rise: number): void {
  const { ctx, pen } = P;
  const z = b.z1 + rise;
  for (const [x, y] of [
    [b.x0, b.y0],
    [b.x1, b.y0],
    [b.x0, b.y1],
    [b.x1, b.y1]
  ]) {
    P.line(pen.p(x, y, b.z1), pen.p(x, y, z), '#4a3020', 3);
  }
  const pts = [pen.p(b.x0, b.y0, z), pen.p(b.x1, b.y0, z - 4), pen.p(b.x1, b.y1, z - 8), pen.p(b.x0, b.y1, z - 4)];
  const g = ctx.createLinearGradient(pts[0][0], pts[0][1], pts[2][0], pts[2][1]);
  g.addColorStop(0, shade(color, 0.15));
  g.addColorStop(1, shade(color, -0.2));
  fillPolygon(ctx, pts, g);
  for (let k = 1; k < 4; k++) {
    const t = k / 4;
    P.line(pen.p(b.x0 + (b.x1 - b.x0) * t, b.y0, z - 4 * t), pen.p(b.x0 + (b.x1 - b.x0) * t, b.y1, z - 4 - 4 * t), rgba('#000000', 0.12), 1);
  }
  fillPolygon(ctx, [pts[3], pts[2], [pts[2][0], pts[2][1] + 8], [pts[3][0], pts[3][1] + 6]], shade(color, -0.1));
  fillPolygon(ctx, [pts[1], pts[2], [pts[2][0], pts[2][1] + 8], [pts[1][0], pts[1][1] + 6]], shade(color, -0.3));
}

function paintParapet(P: Painter, b: Block, frontOnly: boolean): void {
  const { pen, art } = P;
  const z = b.z1;
  const hgt = 9;
  const t = 0.1;
  const color = art.plaster;
  const colors = { top: shade(color, 0.12), left: P.lit(color, 'left'), right: P.lit(color, 'right') };
  if (!frontOnly) {
    pen.box(b.x0, b.y0, b.x1, b.y0 + t, z, z + hgt, colors);
    pen.box(b.x0, b.y0, b.x0 + t, b.y1, z, z + hgt, colors);
  }
  pen.box(b.x1 - t, b.y0, b.x1, b.y1, z, z + hgt, colors);
  pen.box(b.x0, b.y1 - t, b.x1, b.y1, z, z + hgt, colors);
}

/** Couronnement : parapet à merlons à gradins, dôme, loggia ou toile tendue. */
function paintCrown(P: Painter, b: Block, crown: NonNullable<NepharBuildingArt['crown']>, layout: NepharLayout): void {
  const { ctx, pen, art } = P;
  void layout;
  paintCornice(P, b);
  paintRoofSurface(P, b);
  if (crown !== 'dome' && crown !== 'loggia') {
    paintRoofItems(P, b);
  }
  paintParapet(P, b, false);

  if (crown === 'stepped' || crown === 'canopy' || crown === 'loggia') {
    // Merlons à gradins sur les deux faces avant (signature de la proposition).
    for (const face of ['left', 'right'] as Face[]) {
      const len = P.len(b, face);
      const n = Math.max(2, Math.round(len * 2.4));
      for (let i = 0; i < n; i++) {
        const u = ((i + 0.5) / n) * len;
        const s = 0.09;
        const z = b.z1 + 9;
        const merlon: Point[] = [
          P.fp(b, face, u - s * 1.5, z),
          P.fp(b, face, u + s * 1.5, z),
          P.fp(b, face, u + s * 1.5, z + 5),
          P.fp(b, face, u + s * 0.8, z + 5),
          P.fp(b, face, u + s * 0.8, z + 10),
          P.fp(b, face, u - s * 0.8, z + 10),
          P.fp(b, face, u - s * 0.8, z + 5),
          P.fp(b, face, u - s * 1.5, z + 5)
        ];
        fillPolygon(ctx, merlon, P.lit(shade(art.plaster, 0.05), face));
        P.line(merlon[5], merlon[4], rgba('#fff4dc', 0.35), 1);
      }
    }
  }

  if (crown === 'canopy') {
    paintClothCanopy(P, { ...b, x0: b.x0 + 0.25, y0: b.y0 + 0.25, x1: b.x1 - 0.25, y1: b.y1 - 0.25 }, art.roofCloth ?? '#b0603a', 40);
  }

  if (crown === 'loggia') {
    // Belvédère ouvert : piliers et dalle débordante.
    const inset = Math.max(0.2, Math.min(b.x1 - b.x0, b.y1 - b.y0) * 0.18);
    const lb: Block = { x0: b.x0 + inset, y0: b.y0 + inset, x1: b.x1 - inset, y1: b.y1 - inset, z0: b.z1, z1: b.z1 + 50 };
    fillPolygon(ctx, pen.quad(lb.x0, lb.y0, lb.x1, lb.y1, lb.z0 + 1), shade(art.plaster, -0.35));
    const pillar = { top: art.plaster, left: P.lit(art.plaster, 'left'), right: P.lit(art.plaster, 'right') };
    for (const [x, y] of [
      [lb.x0, lb.y0],
      [lb.x1, lb.y0],
      [lb.x0, lb.y1],
      [(lb.x0 + lb.x1) / 2, lb.y1],
      [lb.x1, (lb.y0 + lb.y1) / 2],
      [lb.x1, lb.y1]
    ]) {
      pen.box(x - 0.07, y - 0.07, x + 0.07, y + 0.07, lb.z0, lb.z1, pillar);
    }
    const slab = art.frieze ?? art.stone;
    pen.box(lb.x0 - 0.15, lb.y0 - 0.15, lb.x1 + 0.15, lb.y1 + 0.15, lb.z1, lb.z1 + 8, { top: shade(slab, 0.05), left: P.lit(slab, 'left'), right: P.lit(slab, 'right') });
    const c = pen.p((lb.x0 + lb.x1) / 2, (lb.y0 + lb.y1) / 2, lb.z1 + 8);
    fillPolygon(ctx, [[c[0] - 12, c[1]], [c[0] + 12, c[1]], [c[0] + 12, c[1] - 6], [c[0] + 6, c[1] - 6], [c[0] + 6, c[1] - 12], [c[0] - 6, c[1] - 12], [c[0] - 6, c[1] - 6], [c[0] - 12, c[1] - 6]], shade(art.stone, 0.1));
  }

  if (crown === 'dome') {
    const center = pen.p((b.x0 + b.x1) / 2, (b.y0 + b.y1) / 2, b.z1);
    const radius = Math.min(b.x1 - b.x0, b.y1 - b.y0) * 34;
    const drumH = 22;
    const domeColor = art.frieze ?? '#3f7a7a';
    const drum = ctx.createLinearGradient(center[0] - radius, 0, center[0] + radius, 0);
    drum.addColorStop(0, shade(art.plaster, 0.12));
    drum.addColorStop(1, shade(art.plaster, -0.3));
    ctx.fillStyle = drum;
    ctx.beginPath();
    ctx.ellipse(center[0], center[1], radius, radius / 2, 0, 0, Math.PI);
    ctx.lineTo(center[0] - radius, center[1] - drumH);
    ctx.ellipse(center[0], center[1] - drumH, radius, radius / 2, 0, Math.PI, 0, true);
    ctx.closePath();
    ctx.fill();
    for (let k = -3; k <= 3; k++) {
      const x = center[0] + (k / 3.6) * radius;
      const y = center[1] - drumH * 0.5 + Math.sqrt(Math.max(0, 1 - (k / 3.6) ** 2)) * radius * 0.5;
      ctx.fillStyle = '#2a1a14';
      ctx.fillRect(x - 2, y - 7, 4, 9);
    }
    const domeTop = center[1] - drumH - radius * 1.05;
    const dome = ctx.createRadialGradient(center[0] - radius * 0.4, domeTop + radius * 0.4, radius * 0.1, center[0], center[1] - drumH, radius * 1.25);
    dome.addColorStop(0, shade(domeColor, 0.5));
    dome.addColorStop(0.55, domeColor);
    dome.addColorStop(1, shade(domeColor, -0.5));
    ctx.fillStyle = dome;
    ctx.beginPath();
    ctx.ellipse(center[0], center[1] - drumH, radius, radius / 2, 0, 0, Math.PI);
    ctx.bezierCurveTo(center[0] - radius, domeTop + radius * 0.25, center[0] - radius * 0.45, domeTop, center[0], domeTop);
    ctx.bezierCurveTo(center[0] + radius * 0.45, domeTop, center[0] + radius, domeTop + radius * 0.25, center[0] + radius, center[1] - drumH);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rgba('#000000', 0.18);
    ctx.lineWidth = 1.2;
    for (let k = -3; k <= 3; k++) {
      ctx.beginPath();
      ctx.moveTo(center[0] + k * radius * 0.28, center[1] - drumH + radius * 0.45 * Math.cos((k / 4) * (Math.PI / 2)));
      ctx.quadraticCurveTo(center[0] + k * radius * 0.24, domeTop + radius * 0.3, center[0], domeTop);
      ctx.stroke();
    }
    const gold = art.accent ?? '#e9c46a';
    ctx.fillStyle = shade(gold, -0.1);
    ctx.fillRect(center[0] - 2, domeTop - 20, 4, 22);
    fillPolygon(ctx, [[center[0] - 8, domeTop - 18], [center[0] + 8, domeTop - 18], [center[0] + 8, domeTop - 22], [center[0] + 4, domeTop - 22], [center[0] + 4, domeTop - 26], [center[0] - 4, domeTop - 26], [center[0] - 4, domeTop - 22], [center[0] - 8, domeTop - 22]], gold);
  }
}

function paintPortico(P: Painter, b: Block, face: Face, layout: NepharLayout): void {
  const { ctx, art } = P;
  const len = P.len(b, face);
  const out = 0.42;
  const zTop = 12 + layout.floorH * Math.min(2, layout.floors) - 10;
  const count = Math.max(3, Math.round(len * 1.2));
  fillPolygon(ctx, P.quad(b, face, 0, len, 10, zTop), rgba('#140a06', 0.22));
  // Marches devant le portique.
  fillPolygon(ctx, P.quad(b, face, -0.05, len + 0.05, 0, 5, out + 0.15), P.lit(shade(art.stone, 0.1), face));
  for (let i = 0; i <= count; i++) {
    const u = 0.2 + ((len - 0.4) * i) / count;
    const base = P.fp(b, face, u, 10, out);
    const top = P.fp(b, face, u, zTop - 14, out);
    const r = 8;
    const g = ctx.createLinearGradient(base[0] - r, 0, base[0] + r, 0);
    g.addColorStop(0, shade(art.stone, 0.3));
    g.addColorStop(0.45, shade(art.stone, 0.08));
    g.addColorStop(1, shade(art.stone, -0.35));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.moveTo(base[0] - r, base[1]);
    ctx.lineTo(base[0] + r, base[1]);
    ctx.lineTo(top[0] + r + 2, top[1]);
    ctx.lineTo(top[0] - r - 2, top[1]);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = shade(art.stone, 0.18);
    ctx.fillRect(top[0] - r - 5, top[1] - 5, (r + 5) * 2, 5);
    ctx.fillRect(top[0] - r - 8, top[1] - 10, (r + 8) * 2, 5);
    ctx.fillStyle = shade(art.stone, 0.1);
    ctx.fillRect(base[0] - r - 4, base[1] - 6, (r + 4) * 2, 6);
    ctx.fillStyle = art.frieze ?? '#2f6f73';
    ctx.fillRect(top[0] - r - 2, top[1] + 4, (r + 2) * 2, 3);
  }
  const ent = P.quad(b, face, -0.05, len + 0.05, zTop - 14, zTop + 6, out);
  fillPolygon(ctx, ent, P.lit(shade(art.stone, 0.1), face));
  const extended: Block = face === 'left' ? { ...b, y1: b.y1 + out } : { ...b, x1: b.x1 + out };
  paintFrieze(P, extended, face, zTop - 10, zTop + 2, art.frieze ?? '#2f6f73', art.accent ?? '#e8c070');
  fillPolygon(ctx, [P.fp(b, face, -0.05, zTop + 6, 0), P.fp(b, face, len + 0.05, zTop + 6, 0), P.fp(b, face, len + 0.05, zTop + 6, out), P.fp(b, face, -0.05, zTop + 6, out)], shade(art.stone, 0.2));
  if (face === 'left') {
    fillPolygon(ctx, [P.fp(b, face, len + 0.05, zTop - 14, 0), P.fp(b, face, len + 0.05, zTop - 14, out), P.fp(b, face, len + 0.05, zTop + 6, out), P.fp(b, face, len + 0.05, zTop + 6, 0)], P.lit(art.stone, 'right'));
  }
}

function paintTerraceLife(P: Painter, lower: Block, upper: Block): void {
  const { ctx, pen, rng, art } = P;
  // Pergola de bois couverte de toile sur la terrasse avant.
  const x1 = lower.x1 - 0.2;
  const y0 = lower.y0 + 0.3;
  const y1 = lower.y1 - 0.2;
  const z = lower.z1;
  if (x1 - upper.x1 > 0.4) {
    const zTop = z + 34;
    for (const y of [y0, y1]) {
      P.line(pen.p(x1, y, z), pen.p(x1, y, zTop), '#5a3a22', 3);
    }
    const cloth = art.roofCloth ?? ['#b0603a', '#2f6f73', '#c9a24a'][Math.floor(rng() * 3)];
    fillPolygon(ctx, [pen.p(upper.x1, y0, zTop + 6), pen.p(x1, y0, zTop), pen.p(x1, y1, zTop), pen.p(upper.x1, y1, zTop + 6)], shade(cloth, 0.05));
    fillPolygon(ctx, [pen.p(x1, y0, zTop), pen.p(x1, y1, zTop), pen.p(x1, y1, zTop - 7), pen.p(x1, y0, zTop - 5)], shade(cloth, -0.25));
  }
  for (let i = 0; i < 3; i++) {
    const p = pen.p(lower.x0 + 0.3 + rng() * (lower.x1 - lower.x0 - 0.6), upper.y1 + 0.25 + rng() * Math.max(0.05, lower.y1 - upper.y1 - 0.5), z);
    ctx.fillStyle = '#9a4a2a';
    ctx.fillRect(p[0] - 5, p[1] - 7, 10, 7);
    ctx.fillStyle = rng() < 0.5 ? '#4a7a3a' : '#6a8a3a';
    ctx.beginPath();
    ctx.ellipse(p[0], p[1] - 13, 9, 7, 0, 0, Math.PI * 2);
    ctx.fill();
  }
}

function paintExteriorStair(P: Painter, body: Block, h: number, topZ: number): void {
  const { pen, art } = P;
  const steps = Math.max(6, Math.round(topZ / 9));
  const run = Math.max(1, body.x1 - body.x0 - 0.4);
  const color = mix(art.plaster, art.stone, 0.45);
  const colors = { top: shade(color, 0.1), left: shade(P.lit(color, 'left'), -0.08), right: P.lit(color, 'right') };
  // Volée qui monte de la droite (au sol) vers la gauche (au toit).
  for (let i = steps - 1; i >= 0; i--) {
    const x = body.x1 - 0.2 - run * ((i + 1) / steps);
    pen.box(x, body.y1, x + run / steps, h, 0, (topZ * (i + 1)) / steps, colors);
  }
  P.line(pen.p(body.x1 - 0.2, h, 12), pen.p(body.x1 - 0.2 - run, h, topZ + 12), shade(art.stone, 0.15), 4);
}

function paintAwning(P: Painter, b: Block, face: Face, colors: [string, string]): void {
  const { ctx } = P;
  const len = P.len(b, face);
  const u0 = 0.15;
  const u1 = len - 0.15;
  const stripes = Math.max(6, Math.round(len * 4));
  const zA = 62;
  const zB = 46;
  const out = 0.6;
  for (let i = 0; i < stripes; i++) {
    const a = u0 + ((u1 - u0) * i) / stripes;
    const c = u0 + ((u1 - u0) * (i + 1)) / stripes;
    const color = P.lit(i % 2 === 0 ? colors[0] : colors[1], face);
    fillPolygon(ctx, [P.fp(b, face, a, zA), P.fp(b, face, c, zA), P.fp(b, face, c, zB, out), P.fp(b, face, a, zB, out)], color);
    fillPolygon(ctx, [P.fp(b, face, a, zB, out), P.fp(b, face, c, zB, out), P.fp(b, face, c, zB - 6, out), P.fp(b, face, (a + c) / 2, zB - 10, out), P.fp(b, face, a, zB - 6, out)], shade(color, -0.15));
  }
  for (const u of [u0, u1]) {
    P.line(P.fp(b, face, u, 0, out), P.fp(b, face, u, zB, out), '#4a3020', 2.5);
  }
}

function paintPosters(P: Painter, b: Block, face: Face, count: number): void {
  const { ctx, rng } = P;
  const len = P.len(b, face);
  for (let i = 0; i < count; i++) {
    const u = 0.3 + rng() * Math.max(0.1, len - 0.6);
    const z = 18 + rng() * 14;
    const paper = ['#efe4c8', '#e8d8b0', '#f4ecd8'][i % 3];
    fillPolygon(ctx, P.quad(b, face, u - 0.13, u + 0.13, z, z + 26, 0.03), P.lit(paper, face));
    fillPolygon(ctx, P.quad(b, face, u - 0.12, u + 0.12, z + 19, z + 24, 0.035), P.lit('#8a2a22', face));
    for (let k = 0; k < 4; k++) {
      P.line(P.fp(b, face, u - 0.1, z + 15 - k * 3.5, 0.035), P.fp(b, face, u + 0.06 - rng() * 0.05, z + 15 - k * 3.5, 0.035), rgba('#3a2a1a', 0.55), 1);
    }
    if (rng() < 0.5) {
      fillPolygon(ctx, [P.fp(b, face, u + 0.13, z, 0.035), P.fp(b, face, u + 0.05, z, 0.035), P.fp(b, face, u + 0.13, z + 8, 0.035)], P.lit(P.art.plaster, face));
    }
  }
}

/** Dégâts : impacts, suie, fissures, gravats. */
function paintScars(P: Painter, b: Block, layout: NepharLayout, damage: number): void {
  const { ctx, rng } = P;
  const impacts = damage >= 2 ? 10 : 6;
  for (let i = 0; i < impacts; i++) {
    const face: Face = rng() < 0.5 ? 'left' : 'right';
    const len = P.len(b, face);
    const u = 0.2 + rng() * (len - 0.4);
    const z = 20 + rng() * Math.max(10, b.z1 - 36);
    const c = P.fp(b, face, u, z, 0.01);
    const r = 5 + rng() * 9;
    ctx.fillStyle = P.lit(shade(P.art.stone, -0.1), face);
    ctx.beginPath();
    for (let k = 0; k < 9; k++) {
      const a = (k / 9) * Math.PI * 2;
      const rr = r * (0.7 + rng() * 0.6);
      const x = c[0] + Math.cos(a) * rr;
      const y = c[1] + Math.sin(a) * rr * 0.8;
      if (k === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = rgba('#120806', 0.85);
    ctx.beginPath();
    ctx.ellipse(c[0], c[1], r * 0.35, r * 0.3, 0, 0, Math.PI * 2);
    ctx.fill();
    for (let k = 0; k < 4; k++) {
      const a = rng() * Math.PI * 2;
      P.line([c[0] + Math.cos(a) * r * 0.4, c[1] + Math.sin(a) * r * 0.3], [c[0] + Math.cos(a) * r * 1.6, c[1] + Math.sin(a) * r * 1.2], rgba('#1a0f08', 0.5), 1);
    }
  }
  for (let i = 0; i < 5; i++) {
    const face: Face = rng() < 0.4 ? 'left' : 'right';
    const len = P.len(b, face);
    const c = P.fp(b, face, 0.3 + rng() * (len - 0.6), 30 + rng() * Math.max(10, layout.height - 50));
    const g = ctx.createRadialGradient(c[0], c[1] - 20, 2, c[0], c[1] - 10, 40);
    g.addColorStop(0, rgba('#0c0604', 0.5));
    g.addColorStop(1, rgba('#0c0604', 0));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.ellipse(c[0], c[1] - 18, 18, 38, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  const face: Face = rng() < 0.5 ? 'left' : 'right';
  const len = P.len(b, face);
  let u = 0.3 + rng() * (len - 0.6);
  let z = b.z1 - 6;
  ctx.strokeStyle = rgba('#140a06', 0.75);
  ctx.lineWidth = 1.6;
  ctx.beginPath();
  let p = P.fp(b, face, u, z);
  ctx.moveTo(p[0], p[1]);
  while (z > 20) {
    z -= 6 + rng() * 10;
    u += (rng() - 0.5) * 0.25;
    p = P.fp(b, face, Math.max(0.05, Math.min(len - 0.05, u)), z);
    ctx.lineTo(p[0], p[1]);
  }
  ctx.stroke();
  for (let i = 0; i < 18; i++) {
    const onRight = rng() < 0.5;
    const pp = onRight ? P.pen.p(b.x1 + rng() * 0.35, b.y0 + rng() * (b.y1 - b.y0), 0) : P.pen.p(b.x0 + rng() * (b.x1 - b.x0), b.y1 + rng() * 0.35, 0);
    const s = 2 + rng() * 6;
    fillPolygon(ctx, [[pp[0] - s, pp[1]], [pp[0] - s * 0.3, pp[1] - s * 0.8], [pp[0] + s, pp[1] - s * 0.3], [pp[0] + s * 0.5, pp[1] + s * 0.3]], mix(P.art.plaster, '#4a3b2e', rng()));
  }
}

/** Dégâts lourds : angle supérieur éventré, plancher et poutres apparents. */
function paintBreach(P: Painter, b: Block, layout: NepharLayout): void {
  const { ctx, pen, rng } = P;
  const w = b.x1 - b.x0;
  const h = b.y1 - b.y0;
  const depthZ = Math.min(b.z1 - 24, layout.floorH * 1.6);
  const pts: Point[] = [];
  const n = 8;
  pts.push(pen.p(b.x1, b.y0 + h * 0.25, b.z1 + 12));
  for (let i = 1; i < n; i++) {
    const t = i / n;
    pts.push(pen.p(b.x1, b.y0 + h * (0.25 + 0.75 * t), b.z1 - Math.sin(t * Math.PI * 0.6) * depthZ - rng() * 14));
  }
  pts.push(pen.p(b.x1, b.y1, b.z1 - depthZ * 0.7));
  for (let i = 1; i < n; i++) {
    const t = i / n;
    pts.push(pen.p(b.x1 - w * 0.6 * t, b.y1, b.z1 - depthZ * 0.7 * (1 - t) - rng() * 14));
  }
  pts.push(pen.p(b.x1 - w * 0.6, b.y1, b.z1 + 12));
  pts.push(pen.p(b.x1 - w * 0.5, b.y0 + h * 0.5, b.z1 + 12));
  ctx.save();
  polygon(ctx, pts);
  ctx.clip();
  const g = ctx.createLinearGradient(0, pen.p(b.x1, b.y1, b.z1)[1], 0, pen.p(b.x1, b.y1, b.z1 - depthZ)[1]);
  g.addColorStop(0, '#2a1810');
  g.addColorStop(1, '#0c0604');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
  const zf = b.z1 - layout.floorH;
  fillPolygon(ctx, [pen.p(b.x1 - w * 0.6, b.y0 + h * 0.3, zf), pen.p(b.x1 - 0.2, b.y0 + h * 0.3, zf), pen.p(b.x1 - 0.3, b.y1 - 0.2, zf - 10), pen.p(b.x1 - w * 0.6, b.y1 - 0.1, zf)], '#4a3020');
  for (let i = 0; i < 4; i++) {
    const a = pen.p(b.x1 - w * 0.55, b.y0 + h * (0.3 + i * 0.17), zf + 4);
    const c = pen.p(b.x1 + 0.05, b.y0 + h * (0.35 + i * 0.15), zf + 10 - i * 12 - rng() * 10);
    P.line(a, c, '#3a2214', 5);
  }
  ctx.globalCompositeOperation = 'lighter';
  const e = pen.p(b.x1 - w * 0.3, b.y1 - h * 0.3, zf + 4);
  const glow = ctx.createRadialGradient(e[0], e[1], 0, e[0], e[1], 50);
  glow.addColorStop(0, 'rgba(255,120,40,0.35)');
  glow.addColorStop(1, 'rgba(255,120,40,0)');
  ctx.fillStyle = glow;
  ctx.fillRect(e[0] - 50, e[1] - 50, 100, 100);
  ctx.restore();
  ctx.strokeStyle = rgba('#0c0604', 0.8);
  ctx.lineWidth = 3;
  polygon(ctx, pts);
  ctx.stroke();
}

/** Ruine : murs effondrés à hauteur variable, intérieur à ciel ouvert encombré de gravats. */
function paintRuin(P: Painter, w: number, h: number, layout: NepharLayout): void {
  const { ctx, pen, rng, art } = P;
  const maxZ = Math.min(layout.height, layout.floorH * 1.8);
  // Arête supérieure irrégulière : marche aléatoire avec quelques paliers (assises restées en place).
  const jag = (n: number, base: number) => {
    const out: number[] = [];
    let z = base * (0.5 + rng() * 0.5);
    for (let i = 0; i <= n; i++) {
      if (rng() < 0.65) z += (rng() - 0.55) * base * 0.45;
      z = Math.max(16, Math.min(base, z));
      out.push(Math.round(z / 8) * 8);
    }
    return out;
  };
  const t = 0.18;
  const stone = art.stone;
  const plaster = art.plaster;
  const wallPoly = (along: 'x' | 'y', heights: number[], fixed: number, len: number): Point[] => {
    const pts: Point[] = [];
    for (let i = 0; i < heights.length; i++) {
      const u = (i / (heights.length - 1)) * len;
      pts.push(along === 'x' ? pen.p(u, fixed, heights[i]) : pen.p(fixed, u, heights[i]));
    }
    for (let i = heights.length - 1; i >= 0; i--) {
      const u = (i / (heights.length - 1)) * len;
      pts.push(along === 'x' ? pen.p(u, fixed, 0) : pen.p(fixed, u, 0));
    }
    return pts;
  };

  fillPolygon(ctx, pen.quad(0, 0, w, h, 2), '#5a4a3c');
  fillPolygon(ctx, wallPoly('x', jag(Math.round(w * 5), maxZ), t, w), shade(plaster, -0.3));
  fillPolygon(ctx, wallPoly('y', jag(Math.round(h * 5), maxZ), t, h), shade(plaster, -0.15));
  P.line(pen.p(0, t, layout.floorH), pen.p(w, t, layout.floorH), rgba('#1a0f08', 0.4), 3);
  for (let i = 0; i < 4; i++) {
    const c = pen.p(rng() * w, t, 20 + rng() * 40);
    const g = ctx.createRadialGradient(c[0], c[1], 0, c[0], c[1], 40);
    g.addColorStop(0, rgba('#0a0604', 0.55));
    g.addColorStop(1, rgba('#0a0604', 0));
    ctx.fillStyle = g;
    ctx.fillRect(c[0] - 40, c[1] - 40, 80, 80);
  }
  for (let i = 0; i < 40; i++) {
    const p = pen.p(0.3 + rng() * (w - 0.6), 0.3 + rng() * (h - 0.6), 2);
    const s = 4 + rng() * 10;
    fillPolygon(ctx, [[p[0] - s, p[1]], [p[0] - s * 0.4, p[1] - s * 0.9], [p[0] + s, p[1] - s * 0.4], [p[0] + s * 0.6, p[1] + s * 0.3]], mix(rng() < 0.5 ? stone : plaster, '#3a2c20', rng() * 0.6));
  }
  for (let i = 0; i < 4; i++) {
    const a = pen.p(0.3 + rng() * (w - 0.6), 0.3 + rng() * (h - 0.6), 4);
    P.line(a, [a[0] + (rng() - 0.5) * 120, a[1] - 20 - rng() * 30], '#2a1810', 6);
  }
  const leftWall = wallPoly('x', jag(Math.round(w * 5), maxZ * 0.65), h, w);
  const rightWall = wallPoly('y', jag(Math.round(h * 5), maxZ * 0.8), w, h);
  for (const [poly, face] of [
    [leftWall, 'left'],
    [rightWall, 'right']
  ] as [Point[], Face][]) {
    fillPolygon(ctx, poly, P.lit(plaster, face));
    P.fillClip(poly, () => {
      for (let i = 0; i < 26; i++) {
        const p = face === 'left' ? pen.p(rng() * w, h, rng() * maxZ) : pen.p(w, rng() * h, rng() * maxZ);
        ctx.fillStyle = P.lit(shade(stone, (rng() - 0.5) * 0.2), face);
        ctx.fillRect(p[0] - 10, p[1] - 6, 20 + rng() * 10, 9);
        ctx.strokeStyle = rgba('#2a1c12', 0.4);
        ctx.lineWidth = 1;
        ctx.strokeRect(p[0] - 10, p[1] - 6, 20, 9);
      }
      const g = ctx.createLinearGradient(0, pen.p(w, h, maxZ)[1], 0, pen.p(w, h, 0)[1]);
      g.addColorStop(0, rgba('#0a0604', 0.45));
      g.addColorStop(1, rgba('#0a0604', 0));
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, ctx.canvas.width, ctx.canvas.height);
    });
    ctx.strokeStyle = rgba('#140a06', 0.7);
    ctx.lineWidth = 1.5;
    polygon(ctx, poly);
    ctx.stroke();
  }
  const hole = [pen.p(w * 0.4, h, 6), pen.p(w * 0.4 + 0.45, h, 6), pen.p(w * 0.4 + 0.45, h, 38), pen.p(w * 0.4, h, 34)];
  fillPolygon(ctx, hole, '#140c08');
  for (let i = 0; i < 24; i++) {
    const onRight = rng() < 0.5;
    const p = onRight ? pen.p(w + rng() * 0.4, rng() * h, 0) : pen.p(rng() * w, h + rng() * 0.4, 0);
    const s = 3 + rng() * 8;
    fillPolygon(ctx, [[p[0] - s, p[1]], [p[0] - s * 0.3, p[1] - s * 0.8], [p[0] + s, p[1] - s * 0.4], [p[0] + s * 0.6, p[1] + s * 0.3]], mix(plaster, '#4a3b2e', rng()));
  }
}
