import { TILE_H, TILE_W } from '../core/config';
import type { BuildingArt } from '../world/types';
import { createCanvas, createRng, fillPolygon, IsoPen, mix, polygon, rgba, shade, type Point } from './canvasUtils';

export interface PaintedObject {
  canvas: HTMLCanvasElement;
  /** Position (en pixels du canvas) du coin supérieur de l'emprise au sol. */
  anchorX: number;
  anchorY: number;
}

const HALF_W = TILE_W / 2;
const HALF_H = TILE_H / 2;
const MARGIN = 40;

type Face = 'left' | 'right';

/**
 * Dessine un bâtiment isométrique : murs, fenêtres cintrées, porte, toit (terrasse, dôme ou tuiles),
 * auvent marchand, colonnade antique, liserés technologiques et dégâts de guerre.
 */
export function paintBuilding(art: BuildingArt, w: number, h: number, seed: number): PaintedObject {
  const rng = createRng(seed);
  const H = art.height;
  const roofExtra = art.roof === 'dome' ? Math.min(w, h) * 46 + 40 : art.roof === 'pitched' ? Math.min(w, h) * 30 + 20 : 30;
  const width = (w + h) * HALF_W + MARGIN * 2 + HALF_W;
  const height = (w + h) * HALF_H + H + roofExtra + MARGIN * 2;
  const anchorX = MARGIN + h * HALF_W;
  const anchorY = MARGIN + H + roofExtra;
  const { canvas, ctx } = createCanvas(width, height);
  const pen = new IsoPen(ctx, anchorX, anchorY, HALF_W, HALF_H);

  // Ombre portée vers l'est (lumière venant du nord-ouest).
  const s = Math.min(1.2, H / 130);
  ctx.save();
  ctx.globalAlpha = 0.26;
  fillPolygon(ctx, [pen.p(0, h), pen.p(w, h), pen.p(w + s, h), pen.p(w + s, s * 0.2), pen.p(w, 0)], '#1a0f08');
  ctx.restore();

  const facePoint = (face: Face, u: number, z: number, out = 0): Point =>
    face === 'left' ? pen.p(u, h + out, z) : pen.p(w + out, u, z);
  const faceLength = (face: Face) => (face === 'left' ? w : h);

  // Socle de pierre.
  pen.box(0, 0, w, h, 0, 10, { top: shade(art.trim, -0.1), left: shade(art.trim, -0.15), right: shade(art.trim, -0.35) });

  const drawWall = (face: Face, color: string) => {
    const len = faceLength(face);
    const pts = [facePoint(face, 0, 10), facePoint(face, len, 10), facePoint(face, len, H), facePoint(face, 0, H)];
    const top = Math.min(pts[2][1], pts[3][1]);
    const bottom = Math.max(pts[0][1], pts[1][1]);
    const gradient = ctx.createLinearGradient(0, top, 0, bottom);
    gradient.addColorStop(0, shade(color, 0.08));
    gradient.addColorStop(1, shade(color, -0.12));
    fillPolygon(ctx, pts, gradient);

    ctx.save();
    polygon(ctx, pts);
    ctx.clip();
    for (let i = 0; i < len * 40; i++) {
      const u = rng() * len;
      const z = 12 + rng() * (H - 14);
      const [x, y] = facePoint(face, u, z);
      ctx.fillStyle = rng() < 0.5 ? rgba('#000000', 0.06) : rgba('#ffffff', 0.07);
      ctx.fillRect(x, y, 2 + rng() * 6, 1 + rng() * 2);
    }
    ctx.strokeStyle = rgba('#000000', 0.07);
    ctx.lineWidth = 1;
    for (let z = 28; z < H - 6; z += 18) {
      const a = facePoint(face, 0, z);
      const b = facePoint(face, len, z);
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    }
    ctx.restore();
  };
  drawWall('left', art.wall);
  drawWall('right', shade(art.wall, -0.22));

  // Arête verticale éclairée.
  const edgeA = pen.p(w, h, 10);
  const edgeB = pen.p(w, h, H);
  ctx.strokeStyle = rgba('#ffffff', 0.18);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(edgeA[0], edgeA[1]);
  ctx.lineTo(edgeB[0], edgeB[1]);
  ctx.stroke();

  const arch = (face: Face, u0: number, u1: number, z0: number, z1: number, archH: number, fill: string) => {
    const pts: Point[] = [facePoint(face, u0, z0), facePoint(face, u1, z0)];
    const steps = 10;
    for (let i = 0; i <= steps; i++) {
      const t = 1 - i / steps;
      pts.push(facePoint(face, u0 + (u1 - u0) * t, z1 + Math.sin(Math.PI * t) * archH));
    }
    fillPolygon(ctx, pts, fill);
  };

  const doorFace: Face | null = art.door ?? null;
  const doorCenter = doorFace ? faceLength(doorFace) / 2 : 0;
  const floors = H >= 150 ? 2 : 1;

  for (const face of ['left', 'right'] as Face[]) {
    const len = faceLength(face);
    for (let floor = 0; floor < floors; floor++) {
      const z0 = floor === 0 ? 34 : 34 + ((H - 40) / floors) * floor + 6;
      const winH = Math.min(36, (H - 50) / floors - 12);
      if (winH < 14) {
        continue;
      }
      for (let i = 0; i < len; i++) {
        const u = i + 0.5;
        if (face === doorFace && floor === 0 && Math.abs(u - doorCenter) < 0.8) {
          continue;
        }
        const lit = rng() < 0.35;
        const broken = art.damaged === true && rng() < 0.4;
        const glass = broken ? '#140c08' : lit ? (face === 'left' ? '#ffcf7a' : '#e8a95a') : face === 'left' ? '#2a1f1c' : '#1d1513';
        arch(face, u - 0.2, u + 0.2, z0 - 4, z0 + winH, 9, shade(art.trim, face === 'left' ? 0 : -0.2));
        arch(face, u - 0.15, u + 0.15, z0, z0 + winH - 2, 7, glass);
        fillPolygon(ctx, [facePoint(face, u - 0.22, z0 - 6), facePoint(face, u + 0.22, z0 - 6), facePoint(face, u + 0.22, z0 - 2), facePoint(face, u - 0.22, z0 - 2)], shade(art.trim, 0.1));
        if (lit && !broken) {
          ctx.save();
          ctx.globalCompositeOperation = 'lighter';
          const c = facePoint(face, u, z0 + winH / 2);
          const glow = ctx.createRadialGradient(c[0], c[1], 0, c[0], c[1], 26);
          glow.addColorStop(0, 'rgba(255,190,110,0.28)');
          glow.addColorStop(1, 'rgba(255,190,110,0)');
          ctx.fillStyle = glow;
          ctx.fillRect(c[0] - 26, c[1] - 26, 52, 52);
          ctx.restore();
        }
      }
    }
  }

  // Porte.
  if (doorFace) {
    arch(doorFace, doorCenter - 0.34, doorCenter + 0.34, 10, 58, 16, shade(art.trim, -0.05));
    arch(doorFace, doorCenter - 0.26, doorCenter + 0.26, 10, 52, 12, '#4a2f1b');
    ctx.strokeStyle = rgba('#000000', 0.3);
    ctx.lineWidth = 1;
    for (let k = -2; k <= 2; k++) {
      const u = doorCenter + k * 0.09;
      const a = facePoint(doorFace, u, 12);
      const b = facePoint(doorFace, u, 52 + Math.cos((k / 2.6) * (Math.PI / 2)) * 10);
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    }
    const knob = facePoint(doorFace, doorCenter + 0.16, 32);
    ctx.fillStyle = '#e0b860';
    ctx.beginPath();
    ctx.arc(knob[0], knob[1], 2.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // Colonnade antique sur la face gauche.
  if (art.columns) {
    const count = Math.max(2, Math.round(w * 1.5));
    for (let i = 0; i <= count; i++) {
      const u = 0.15 + ((w - 0.3) * i) / count;
      const base = pen.p(u, h + 0.28, 10);
      const top = pen.p(u, h + 0.28, H - 12);
      const r = 7;
      const gradient = ctx.createLinearGradient(base[0] - r, 0, base[0] + r, 0);
      gradient.addColorStop(0, shade(art.trim, 0.25));
      gradient.addColorStop(0.5, shade(art.trim, 0.05));
      gradient.addColorStop(1, shade(art.trim, -0.3));
      ctx.fillStyle = gradient;
      ctx.fillRect(base[0] - r, top[1], r * 2, base[1] - top[1]);
      ctx.fillStyle = shade(art.trim, 0.15);
      ctx.fillRect(base[0] - r - 3, top[1] - 6, r * 2 + 6, 7);
      ctx.fillRect(base[0] - r - 3, base[1] - 5, r * 2 + 6, 6);
      ctx.strokeStyle = rgba('#000000', 0.12);
      ctx.lineWidth = 1;
      for (let f = -1; f <= 1; f++) {
        ctx.beginPath();
        ctx.moveTo(base[0] + f * 3.5, top[1] + 2);
        ctx.lineTo(base[0] + f * 3.5, base[1] - 6);
        ctx.stroke();
      }
    }
    fillPolygon(ctx, [pen.p(0, h + 0.45, H - 18), pen.p(w, h + 0.45, H - 18), pen.p(w, h + 0.45, H), pen.p(0, h + 0.45, H)], shade(art.trim, 0.1));
    fillPolygon(ctx, [pen.p(w, h, H - 18), pen.p(w, h + 0.45, H - 18), pen.p(w, h + 0.45, H), pen.p(w, h, H)], shade(art.trim, -0.25));
    fillPolygon(ctx, pen.quad(0, h, w, h + 0.45, H), shade(art.trim, 0.2));
  }

  // Liserés technologiques (élément provisoire propre à INFINIA, à valider).
  if (art.tech) {
    ctx.save();
    ctx.shadowColor = '#5ff2ff';
    ctx.shadowBlur = 10;
    ctx.strokeStyle = '#7ff6ff';
    ctx.lineWidth = 2;
    for (const face of ['left', 'right'] as Face[]) {
      const len = faceLength(face);
      const a = facePoint(face, 0.05, H - 14);
      const b = facePoint(face, len - 0.05, H - 14);
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
    }
    const c = facePoint('right', h / 2, H * 0.55);
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const ang = (Math.PI / 3) * i + Math.PI / 6;
      const x = c[0] + Math.cos(ang) * 9;
      const y = c[1] + Math.sin(ang) * 9;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fillStyle = 'rgba(95,242,255,0.35)';
    ctx.fill();
    ctx.stroke();
    ctx.restore();
  }

  // Corniche.
  const cornice = 8;
  fillPolygon(ctx, [pen.p(-0.06, h + 0.06, H - cornice), pen.p(w + 0.06, h + 0.06, H - cornice), pen.p(w + 0.06, h + 0.06, H), pen.p(-0.06, h + 0.06, H)], shade(art.trim, 0.05));
  fillPolygon(ctx, [pen.p(w + 0.06, -0.06, H - cornice), pen.p(w + 0.06, h + 0.06, H - cornice), pen.p(w + 0.06, h + 0.06, H), pen.p(w + 0.06, -0.06, H)], shade(art.trim, -0.25));

  paintRoof(ctx, pen, art, w, h, H, rng);

  // Auvent marchand.
  if (art.awning && doorFace) {
    const [c1, c2] = art.awning;
    const len = faceLength(doorFace);
    const u0 = Math.max(0.1, doorCenter - 1.1);
    const u1 = Math.min(len - 0.1, doorCenter + 1.1);
    const stripes = 8;
    for (let i = 0; i < stripes; i++) {
      const a = u0 + ((u1 - u0) * i) / stripes;
      const b = u0 + ((u1 - u0) * (i + 1)) / stripes;
      fillPolygon(ctx, [facePoint(doorFace, a, 78), facePoint(doorFace, b, 78), facePoint(doorFace, b, 60, 0.55), facePoint(doorFace, a, 60, 0.55)], i % 2 === 0 ? c1 : c2);
    }
    for (let i = 0; i < stripes; i++) {
      const a = u0 + ((u1 - u0) * i) / stripes;
      const b = u0 + ((u1 - u0) * (i + 1)) / stripes;
      fillPolygon(ctx, [facePoint(doorFace, a, 60, 0.55), facePoint(doorFace, b, 60, 0.55), facePoint(doorFace, (a + b) / 2, 52, 0.55)], shade(i % 2 === 0 ? c1 : c2, -0.2));
    }
  }

  // Bannière verticale.
  if (art.banner) {
    const u = h * 0.3;
    const pts: Point[] = [
      facePoint('right', u, H - 14, 0.02),
      facePoint('right', u + 0.28, H - 14, 0.02),
      facePoint('right', u + 0.28, H - 70, 0.02),
      facePoint('right', u + 0.14, H - 60, 0.02),
      facePoint('right', u, H - 70, 0.02)
    ];
    fillPolygon(ctx, pts, art.banner);
    ctx.strokeStyle = rgba('#f4d58d', 0.9);
    ctx.lineWidth = 1.5;
    polygon(ctx, pts);
    ctx.stroke();
  }

  if (art.damaged) {
    paintDamage(ctx, pen, w, h, H, rng);
  }

  return { canvas, anchorX, anchorY };
}

function paintRoof(ctx: CanvasRenderingContext2D, pen: IsoPen, art: BuildingArt, w: number, h: number, H: number, rng: () => number): void {
  const roofColor = art.roofColor;
  if (art.roof === 'pitched') {
    const o = 0.12;
    const x0 = -o;
    const y0 = -o;
    const x1 = w + o;
    const y1 = h + o;
    const rise = Math.min(w, h) * 30 + 10;
    const alongX = w >= h;
    const half = (alongX ? y1 - y0 : x1 - x0) / 2;
    const r0: [number, number] = [x0 + half, y0 + half];
    const r1: [number, number] = alongX ? [x1 - half, y0 + half] : [x0 + half, y1 - half];
    const R0 = pen.p(r0[0], r0[1], H + rise);
    const R1 = pen.p(r1[0], r1[1], H + rise);
    const c00 = pen.p(x0, y0, H);
    const c10 = pen.p(x1, y0, H);
    const c11 = pen.p(x1, y1, H);
    const c01 = pen.p(x0, y1, H);
    const tile = (pts: Point[], tone: number) => {
      fillPolygon(ctx, pts, shade(roofColor, tone));
      ctx.save();
      polygon(ctx, pts);
      ctx.clip();
      ctx.strokeStyle = rgba('#000000', 0.16);
      ctx.lineWidth = 1;
      let minY = Infinity;
      let maxY = -Infinity;
      for (const p of pts) {
        minY = Math.min(minY, p[1]);
        maxY = Math.max(maxY, p[1]);
      }
      for (let y = minY; y < maxY; y += 6) {
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(ctx.canvas.width, y + (rng() - 0.5));
        ctx.stroke();
      }
      ctx.restore();
    };
    if (alongX) {
      tile([c00, c10, R1, R0], 0.12);
      tile([c00, R0, c01], -0.05);
      tile([c01, R0, R1, c11], -0.02);
      tile([c10, c11, R1], -0.3);
    } else {
      tile([c00, R0, R1, c01], 0.12);
      tile([c00, c10, R0], 0.05);
      tile([c10, c11, R1, R0], -0.3);
      tile([c01, R1, c11], -0.02);
    }
    ctx.strokeStyle = shade(roofColor, 0.3);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(R0[0], R0[1]);
    ctx.lineTo(R1[0], R1[1]);
    ctx.stroke();
    return;
  }

  // Toit en terrasse avec parapet.
  fillPolygon(ctx, pen.quad(0, 0, w, h, H), shade(roofColor, 0.05));
  const inset = 0.14;
  fillPolygon(ctx, pen.quad(inset, inset, w - inset, h - inset, H), shade(roofColor, -0.12));
  fillPolygon(ctx, [pen.p(inset, inset, H), pen.p(w - inset, inset, H), pen.p(w - inset, inset, H - 5), pen.p(inset, inset, H - 5)], shade(roofColor, -0.3));
  fillPolygon(ctx, [pen.p(inset, inset, H), pen.p(inset, h - inset, H), pen.p(inset, h - inset, H - 5), pen.p(inset, inset, H - 5)], shade(roofColor, -0.25));

  if (art.roof === 'dome') {
    const center = pen.p(w / 2, h / 2, H);
    const radius = Math.min(w, h) * 36;
    const drumH = 18;
    const drumGradient = ctx.createLinearGradient(center[0] - radius, 0, center[0] + radius, 0);
    drumGradient.addColorStop(0, shade(art.wall, 0.15));
    drumGradient.addColorStop(1, shade(art.wall, -0.3));
    ctx.fillStyle = drumGradient;
    ctx.beginPath();
    ctx.ellipse(center[0], center[1], radius, radius / 2, 0, 0, Math.PI);
    ctx.lineTo(center[0] - radius, center[1] - drumH);
    ctx.ellipse(center[0], center[1] - drumH, radius, radius / 2, 0, Math.PI, 0, true);
    ctx.closePath();
    ctx.fill();
    const domeTop = center[1] - drumH - radius * 0.95;
    const domeGradient = ctx.createRadialGradient(center[0] - radius * 0.35, domeTop + radius * 0.35, radius * 0.1, center[0], center[1] - drumH, radius * 1.2);
    domeGradient.addColorStop(0, shade(roofColor, 0.45));
    domeGradient.addColorStop(0.6, roofColor);
    domeGradient.addColorStop(1, shade(roofColor, -0.4));
    ctx.fillStyle = domeGradient;
    ctx.beginPath();
    ctx.ellipse(center[0], center[1] - drumH, radius, radius / 2, 0, 0, Math.PI);
    ctx.bezierCurveTo(center[0] - radius, domeTop + radius * 0.2, center[0] - radius * 0.4, domeTop, center[0], domeTop);
    ctx.bezierCurveTo(center[0] + radius * 0.4, domeTop, center[0] + radius, domeTop + radius * 0.2, center[0] + radius, center[1] - drumH);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = rgba('#000000', 0.15);
    ctx.lineWidth = 1;
    for (let k = -2; k <= 2; k++) {
      ctx.beginPath();
      ctx.moveTo(center[0] + k * radius * 0.38, center[1] - drumH + radius * 0.4 * Math.cos((k / 3) * (Math.PI / 2)));
      ctx.quadraticCurveTo(center[0] + k * radius * 0.3, domeTop + radius * 0.3, center[0], domeTop);
      ctx.stroke();
    }
    ctx.save();
    ctx.fillStyle = art.tech ? '#7ff6ff' : '#e9c46a';
    if (art.tech) {
      ctx.shadowColor = '#5ff2ff';
      ctx.shadowBlur = 12;
    }
    ctx.fillRect(center[0] - 1.5, domeTop - 18, 3, 20);
    ctx.beginPath();
    ctx.arc(center[0], domeTop - 20, 4, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
    return;
  }

  // Objets sur le toit : jarres et caisses.
  const items = Math.max(1, Math.floor(w * h * 0.3));
  for (let i = 0; i < items; i++) {
    const p = pen.p(0.5 + rng() * (w - 1), 0.5 + rng() * (h - 1), H);
    if (rng() < 0.5) {
      const jar = ctx.createRadialGradient(p[0] - 3, p[1] - 10, 1, p[0], p[1] - 7, 10);
      jar.addColorStop(0, '#d88a55');
      jar.addColorStop(1, '#7a3f20');
      ctx.fillStyle = jar;
      ctx.beginPath();
      ctx.ellipse(p[0], p[1] - 7, 7, 9, 0, 0, Math.PI * 2);
      ctx.fill();
    } else {
      const small = new IsoPen(ctx, p[0], p[1] - 8, 10, 5);
      small.box(-0.5, -0.5, 0.5, 0.5, 0, 10, { top: '#b08850', left: '#8a6538', right: '#6b4c28' });
    }
  }
}

function paintDamage(ctx: CanvasRenderingContext2D, pen: IsoPen, w: number, h: number, H: number, rng: () => number): void {
  // Brèche dans le mur et le toit : intérieur sombre, limité au volume du bâtiment.
  const pts: Point[] = [pen.p(w, h * 0.12, H + 4)];
  const steps = 7;
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    const v = h * 0.12 + t * h * 0.6;
    const z = H - 10 - Math.sin(t * Math.PI) * H * 0.45 - rng() * 14;
    pts.push(pen.p(w, v, z));
  }
  pts.push(pen.p(w * 0.45, h * 0.72, H));
  pts.push(pen.p(w * 0.55, h * 0.2, H));
  ctx.save();
  ctx.beginPath();
  const face = [pen.p(w, 0, 10), pen.p(w, h, 10), pen.p(w, h, H), pen.p(w, 0, H)];
  const roof = pen.quad(0, 0, w, h, H);
  for (const shape of [face, roof]) {
    ctx.moveTo(shape[0][0], shape[0][1]);
    for (let i = 1; i < shape.length; i++) ctx.lineTo(shape[i][0], shape[i][1]);
    ctx.closePath();
  }
  ctx.clip();
  const inside = ctx.createLinearGradient(0, pen.p(w, 0, H)[1], 0, pen.p(w, h, 10)[1]);
  inside.addColorStop(0, '#2a1a12');
  inside.addColorStop(1, '#0f0805');
  fillPolygon(ctx, pts, inside);
  // Poutres brisées visibles dans la brèche.
  ctx.strokeStyle = '#4a2f1d';
  ctx.lineWidth = 4;
  for (let i = 0; i < 3; i++) {
    const a = pen.p(w, h * (0.2 + i * 0.18), H - 20 - i * 12);
    const b = pen.p(w * 0.6, h * (0.3 + i * 0.15), H - 4);
    ctx.beginPath();
    ctx.moveTo(a[0], a[1]);
    ctx.lineTo(b[0], b[1]);
    ctx.stroke();
  }
  ctx.restore();

  ctx.strokeStyle = '#1a0f0a';
  ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 1; i < pts.length - 1; i++) {
    if (i === 1) ctx.moveTo(pts[i][0], pts[i][1]);
    else ctx.lineTo(pts[i][0], pts[i][1]);
  }
  ctx.stroke();

  for (let i = 0; i < 6; i++) {
    const p = rng() < 0.5 ? pen.p(rng() * w, h, 20 + rng() * (H - 30)) : pen.p(w, rng() * h, 20 + rng() * (H - 30));
    const r = 14 + rng() * 22;
    const burn = ctx.createRadialGradient(p[0], p[1], 0, p[0], p[1], r);
    burn.addColorStop(0, 'rgba(15,8,5,0.55)');
    burn.addColorStop(1, 'rgba(15,8,5,0)');
    ctx.fillStyle = burn;
    ctx.fillRect(p[0] - r, p[1] - r, r * 2, r * 2);
  }

  ctx.strokeStyle = 'rgba(20,10,5,0.6)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 4; i++) {
    let p = pen.p(rng() * w, h, H - 10);
    ctx.beginPath();
    ctx.moveTo(p[0], p[1]);
    for (let k = 0; k < 5; k++) {
      p = [p[0] + (rng() - 0.5) * 14, p[1] + 8 + rng() * 10];
      ctx.lineTo(p[0], p[1]);
    }
    ctx.stroke();
  }

  for (let i = 0; i < 26; i++) {
    const onRight = rng() < 0.6;
    const p = pen.p(onRight ? w + rng() * 0.5 : rng() * w, onRight ? rng() * h : h + rng() * 0.45, 0);
    const size = 3 + rng() * 7;
    fillPolygon(ctx, [[p[0] - size, p[1]], [p[0] - size * 0.3, p[1] - size * 0.8], [p[0] + size, p[1] - size * 0.4], [p[0] + size * 0.6, p[1] + size * 0.3]], mix('#8d7a66', '#4a3b2e', rng()));
  }
}
