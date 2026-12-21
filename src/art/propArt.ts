import { TILE_H, TILE_W } from '../core/config';
import type { PropArt } from '../world/types';
import type { PaintedObject } from './buildingArt';
import { createCanvas, createRng, ellipse, fillPolygon, IsoPen, mix, rgba, shade, softShadow } from './canvasUtils';

const HALF_W = TILE_W / 2;
const HALF_H = TILE_H / 2;
const MARGIN = 24;

/** Hauteur réservée au-dessus de l'emprise pour chaque type de décor. */
const TOP_SPACE: Record<PropArt['painter'], number> = {
  cypress: 240,
  olive: 180,
  palm: 230,
  crate: 70,
  barrel: 70,
  sandbags: 60,
  rubble: 60,
  stall: 130,
  fountain: 130,
  lamp: 170,
  cart: 80,
  statue: 150,
  rampart: 150,
  lowwall: 60,
  barricade: 70,
  planter: 80,
  crater: 20,
  debris: 20,
  banner: 170
};

/** Dessine un élément de décor (arbre, caisse, fontaine, barricade…) dans une texture. */
export function paintProp(art: PropArt, fw: number, fh: number, seed: number): PaintedObject {
  const top = TOP_SPACE[art.painter] + MARGIN;
  const width = (fw + fh) * HALF_W + MARGIN * 2;
  const height = (fw + fh) * HALF_H + top + MARGIN;
  const anchorX = MARGIN + fh * HALF_W;
  const anchorY = top;
  const { canvas, ctx } = createCanvas(width, height);
  const pen = new IsoPen(ctx, anchorX, anchorY, HALF_W, HALF_H);
  const rng = createRng(seed);
  const [cx, cy] = pen.p(fw / 2, fh / 2);
  const alongX = fw >= fh;
  /** Point le long du grand axe de l'emprise (t de 0 à 1), décalé de `offset` tuiles sur l'axe court. */
  const along = (t: number, offset = 0): [number, number] =>
    alongX ? [fw * t, fh / 2 + offset] : [fw / 2 + offset, fh * t];
  const longSide = Math.max(fw, fh);

  switch (art.painter) {
    case 'cypress': {
      softShadow(ctx, cx + 18, cy + 2, 40, 16, 0.4);
      ctx.fillStyle = '#4b3221';
      ctx.fillRect(cx - 4, cy - 26, 8, 26);
      const heightPx = 200 + rng() * 30;
      const layers = 9;
      for (let i = 0; i < layers; i++) {
        const t = i / (layers - 1);
        const y = cy - 20 - t * (heightPx - 40);
        const r = 26 * Math.sin((1 - t) * Math.PI * 0.55 + 0.25) + 4;
        const tone = mix('#1f4a2c', '#3f7a3e', t * 0.6 + rng() * 0.2);
        ellipse(ctx, cx + (rng() - 0.5) * 6, y, r, r * 1.25, tone);
        ellipse(ctx, cx - r * 0.35, y - r * 0.3, r * 0.45, r * 0.6, rgba('#8fc276', 0.35));
      }
      ellipse(ctx, cx, cy - heightPx + 18, 6, 14, '#3f7a3e');
      break;
    }
    case 'olive': {
      softShadow(ctx, cx + 22, cy + 4, 56, 22, 0.4);
      ctx.strokeStyle = '#5a4030';
      ctx.lineWidth = 9;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.quadraticCurveTo(cx - 10, cy - 40, cx + 4, cy - 70);
      ctx.stroke();
      ctx.lineWidth = 5;
      ctx.beginPath();
      ctx.moveTo(cx + 2, cy - 50);
      ctx.lineTo(cx + 24, cy - 80);
      ctx.moveTo(cx - 2, cy - 55);
      ctx.lineTo(cx - 26, cy - 78);
      ctx.stroke();
      for (let i = 0; i < 26; i++) {
        const a = rng() * Math.PI * 2;
        const d = rng() * 46;
        const x = cx + Math.cos(a) * d;
        const y = cy - 100 + Math.sin(a) * d * 0.55;
        const r = 14 + rng() * 12;
        ellipse(ctx, x, y, r, r * 0.8, mix('#55704a', '#8ea37a', rng()));
      }
      for (let i = 0; i < 12; i++) {
        ellipse(ctx, cx - 20 + rng() * 30, cy - 125 + rng() * 30, 8, 6, rgba('#c9d9a8', 0.45));
      }
      break;
    }
    case 'palm': {
      softShadow(ctx, cx + 30, cy + 4, 60, 22, 0.35);
      const trunkTopX = cx + 18;
      const trunkTopY = cy - 170;
      for (let i = 0; i < 16; i++) {
        const t = i / 16;
        const x = cx + (trunkTopX - cx) * t * t;
        const y = cy - 170 * t;
        ellipse(ctx, x, y, 8 - t * 2, 6, i % 2 === 0 ? '#7b5a3a' : '#6a4b2f');
      }
      for (let i = 0; i < 8; i++) {
        const a = (Math.PI * 2 * i) / 8 + rng() * 0.3;
        const len = 70 + rng() * 20;
        ctx.strokeStyle = mix('#2f6b34', '#5d9a45', rng());
        ctx.lineWidth = 10;
        ctx.lineCap = 'round';
        ctx.beginPath();
        ctx.moveTo(trunkTopX, trunkTopY);
        const ex = trunkTopX + Math.cos(a) * len;
        const ey = trunkTopY + Math.sin(a) * len * 0.45 + 30;
        ctx.quadraticCurveTo(trunkTopX + Math.cos(a) * len * 0.5, trunkTopY + Math.sin(a) * len * 0.3 - 26, ex, ey);
        ctx.stroke();
      }
      ellipse(ctx, trunkTopX, trunkTopY + 6, 10, 8, '#6b4a2a');
      break;
    }
    case 'crate': {
      softShadow(ctx, cx + 6, cy + 2, 34, 14, 0.35);
      const s = 0.22;
      const crate = (x: number, y: number, z: number) => {
        pen.box(x - s, y - s, x + s, y + s, z, z + 28, { top: '#c79a5c', left: '#9c7240', right: '#7a5630' });
        const a = pen.p(x - s, y + s, z + 4);
        const b = pen.p(x + s, y + s, z + 24);
        ctx.strokeStyle = 'rgba(60,35,15,0.6)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
      };
      crate(fw / 2 - 0.12, fh / 2 + 0.1, 0);
      crate(fw / 2 + 0.22, fh / 2 - 0.2, 0);
      crate(fw / 2 + 0.02, fh / 2 - 0.02, 28);
      break;
    }
    case 'barrel': {
      softShadow(ctx, cx + 6, cy + 2, 28, 12, 0.35);
      const barrel = (x: number, y: number) => {
        const g = ctx.createLinearGradient(x - 13, 0, x + 13, 0);
        g.addColorStop(0, '#a06a3a');
        g.addColorStop(0.5, '#7d4f28');
        g.addColorStop(1, '#4e3018');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(x, y, 13, 6, 0, 0, Math.PI);
        ctx.lineTo(x - 13, y - 34);
        ctx.ellipse(x, y - 34, 13, 6, 0, Math.PI, 0, true);
        ctx.closePath();
        ctx.fill();
        ellipse(ctx, x, y - 34, 13, 6, '#5c3a1f');
        ctx.strokeStyle = '#3b3b40';
        ctx.lineWidth = 2;
        for (const hy of [-8, -26]) {
          ctx.beginPath();
          ctx.ellipse(x, y + hy, 13.5, 6, 0, 0, Math.PI);
          ctx.stroke();
        }
      };
      barrel(cx - 10, cy - 2);
      barrel(cx + 12, cy + 4);
      break;
    }
    case 'sandbags': {
      softShadow(ctx, cx + 8, cy + 4, (fw + fh) * 34, 18, 0.3);
      const rows = 3;
      for (let r = 0; r < rows; r++) {
        const count = Math.round(longSide * 3) - r;
        for (let i = 0; i < count; i++) {
          const t = (i + 0.5 + r * 0.5) / (count + r);
          const [gx, gy] = along(t, 0.05);
          const [x, y] = pen.p(gx, gy, r * 12);
          ellipse(ctx, x, y - 6, 15, 8, mix('#bfa676', '#8f7a52', rng()));
          ellipse(ctx, x - 3, y - 9, 8, 3, rgba('#ffffff', 0.18));
        }
      }
      break;
    }
    case 'rubble':
    case 'debris': {
      const count = art.painter === 'rubble' ? 30 : 16;
      for (let i = 0; i < count; i++) {
        const [x, y] = pen.p(0.1 + rng() * (fw - 0.2), 0.1 + rng() * (fh - 0.2));
        const size = art.painter === 'rubble' ? 5 + rng() * 10 : 3 + rng() * 5;
        const lift = art.painter === 'rubble' ? rng() * 14 : 0;
        const tone = mix(art.color ?? '#9a8770', '#4a3b2e', rng() * 0.7);
        fillPolygon(ctx, [[x - size, y - lift], [x - size * 0.2, y - size - lift], [x + size, y - size * 0.5 - lift], [x + size * 0.7, y + size * 0.3 - lift]], tone);
      }
      if (art.painter === 'rubble') {
        ctx.strokeStyle = '#4a3020';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(cx - 30, cy - 6);
        ctx.lineTo(cx + 24, cy - 22);
        ctx.stroke();
      }
      break;
    }
    case 'crater': {
      ctx.save();
      ctx.translate(cx, cy);
      ctx.scale(1, 0.5);
      const r = Math.min(fw, fh) * 58;
      const g = ctx.createRadialGradient(0, 0, r * 0.1, 0, 0, r);
      g.addColorStop(0, 'rgba(25,15,10,0.85)');
      g.addColorStop(0.6, 'rgba(50,32,22,0.7)');
      g.addColorStop(0.85, 'rgba(110,85,60,0.55)');
      g.addColorStop(1, 'rgba(110,85,60,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
      for (let i = 0; i < 22; i++) {
        const a = rng() * Math.PI * 2;
        const d = Math.min(fw, fh) * (40 + rng() * 26);
        ellipse(ctx, cx + Math.cos(a) * d, cy + Math.sin(a) * d * 0.5, 3 + rng() * 4, 2 + rng() * 2, mix('#7a6550', '#3a2c20', rng()));
      }
      break;
    }
    case 'stall': {
      const color = art.color ?? '#b8432f';
      const accent = art.accent ?? '#f0d9a8';
      softShadow(ctx, cx + 10, cy + 4, (fw + fh) * 36, 20, 0.35);
      pen.box(0.15, 0.2, fw - 0.15, fh - 0.2, 0, 30, { top: '#a77d4c', left: '#835c33', right: '#694723' });
      for (let i = 0; i < 7; i++) {
        const [x, y] = pen.p(0.3 + rng() * (fw - 0.6), 0.35 + rng() * (fh - 0.7), 30);
        ellipse(ctx, x, y - 5, 7, 5, ['#e3a33b', '#c2452e', '#7aa33f', '#e8d17a', '#a35dbd'][i % 5]);
      }
      const poleTop = 96;
      for (const [px, py] of [[0.15, 0.2], [fw - 0.15, 0.2], [fw - 0.15, fh - 0.2], [0.15, fh - 0.2]] as [number, number][]) {
        const a = pen.p(px, py, 0);
        const b = pen.p(px, py, poleTop);
        ctx.strokeStyle = '#4b3220';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.moveTo(a[0], a[1]);
        ctx.lineTo(b[0], b[1]);
        ctx.stroke();
      }
      const stripes = 6;
      for (let i = 0; i < stripes; i++) {
        const x0 = -0.05 + ((fw + 0.1) * i) / stripes;
        const x1 = -0.05 + ((fw + 0.1) * (i + 1)) / stripes;
        fillPolygon(ctx, [pen.p(x0, 0.05, poleTop + 14), pen.p(x1, 0.05, poleTop + 14), pen.p(x1, fh - 0.05, poleTop - 6), pen.p(x0, fh - 0.05, poleTop - 6)], i % 2 === 0 ? color : accent);
      }
      for (let i = 0; i < stripes; i++) {
        const x0 = -0.05 + ((fw + 0.1) * i) / stripes;
        const x1 = -0.05 + ((fw + 0.1) * (i + 1)) / stripes;
        fillPolygon(ctx, [pen.p(x0, fh - 0.05, poleTop - 6), pen.p(x1, fh - 0.05, poleTop - 6), pen.p((x0 + x1) / 2, fh - 0.05, poleTop - 16)], shade(i % 2 === 0 ? color : accent, -0.2));
      }
      break;
    }
    case 'fountain': {
      softShadow(ctx, cx + 10, cy + 6, fw * 70, fh * 30, 0.3);
      const rOuter = 0.95;
      const ring = (r: number, z: number, color: string) => {
        ctx.save();
        ctx.translate(cx, cy - z);
        ctx.scale(1, 0.5);
        ctx.beginPath();
        ctx.arc(0, 0, r * HALF_W * Math.min(fw, fh) * 0.95, 0, Math.PI * 2);
        ctx.fillStyle = color;
        ctx.fill();
        ctx.restore();
      };
      ring(rOuter, 0, '#8f7a62');
      ring(rOuter, 16, '#d8c7a6');
      ring(rOuter * 0.86, 16, '#3a7f95');
      ring(rOuter * 0.7, 18, rgba('#7fd4e8', 0.5));
      ctx.fillStyle = '#cbb894';
      ctx.fillRect(cx - 8, cy - 70, 16, 54);
      ellipse(ctx, cx, cy - 70, 26, 11, '#d8c7a6');
      ellipse(ctx, cx, cy - 72, 20, 8, '#3a7f95');
      ctx.fillStyle = '#e6d6b2';
      ctx.fillRect(cx - 4, cy - 100, 8, 30);
      ellipse(ctx, cx, cy - 102, 8, 8, '#e6d6b2');
      ctx.strokeStyle = rgba('#bff3ff', 0.7);
      ctx.lineWidth = 2;
      for (let i = 0; i < 6; i++) {
        const a = (Math.PI * 2 * i) / 6;
        ctx.beginPath();
        ctx.moveTo(cx, cy - 104);
        ctx.quadraticCurveTo(cx + Math.cos(a) * 18, cy - 118, cx + Math.cos(a) * 24, cy - 72 + Math.sin(a) * 8);
        ctx.stroke();
      }
      break;
    }
    case 'lamp': {
      softShadow(ctx, cx + 6, cy + 2, 18, 8, 0.35);
      ctx.fillStyle = '#2f2a2e';
      ctx.fillRect(cx - 3, cy - 120, 6, 120);
      ctx.fillRect(cx - 8, cy - 8, 16, 8);
      ctx.fillStyle = '#4a4148';
      ctx.fillRect(cx - 10, cy - 134, 20, 16);
      ctx.save();
      ctx.shadowColor = art.color ?? '#5ff2ff';
      ctx.shadowBlur = 18;
      ctx.fillStyle = art.color ?? '#9ff8ff';
      ctx.fillRect(cx - 6, cy - 131, 12, 10);
      ctx.restore();
      const glow = ctx.createRadialGradient(cx, cy - 126, 0, cx, cy - 126, 40);
      glow.addColorStop(0, rgba(art.color ?? '#5ff2ff', 0.45));
      glow.addColorStop(1, rgba(art.color ?? '#5ff2ff', 0));
      ctx.fillStyle = glow;
      ctx.fillRect(cx - 40, cy - 166, 80, 80);
      fillPolygon(ctx, [[cx - 12, cy - 134], [cx + 12, cy - 134], [cx, cy - 146]], '#2f2a2e');
      break;
    }
    case 'cart': {
      softShadow(ctx, cx + 10, cy + 4, 60, 20, 0.35);
      pen.box(0.2, 0.25, fw - 0.2, fh - 0.25, 18, 40, { top: '#3a2a20', left: '#2b1d15', right: '#22160f' });
      for (const gx of [0.55, fw - 0.55]) {
        const [x, y] = pen.p(gx, fh - 0.2, 18);
        ctx.strokeStyle = '#1f150f';
        ctx.lineWidth = 4;
        ctx.beginPath();
        ctx.ellipse(x, y, 10, 18, -0.5, 0, Math.PI * 2);
        ctx.stroke();
      }
      for (let i = 0; i < 6; i++) {
        const [x, y] = pen.p(0.4 + rng() * (fw - 0.8), 0.4 + rng() * (fh - 0.8), 40);
        const r = 10 + rng() * 10;
        const burn = ctx.createRadialGradient(x, y, 0, x, y, r);
        burn.addColorStop(0, 'rgba(255,120,40,0.35)');
        burn.addColorStop(1, 'rgba(255,120,40,0)');
        ctx.fillStyle = burn;
        ctx.fillRect(x - r, y - r, r * 2, r * 2);
      }
      break;
    }
    case 'statue': {
      softShadow(ctx, cx + 12, cy + 4, 40, 16, 0.35);
      pen.box(0.15, 0.15, fw - 0.15, fh - 0.15, 0, 40, { top: '#d9cbb0', left: '#b9a888', right: '#8f8066' });
      const color = art.color ?? '#c8bfae';
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(cx - 14, cy - 40);
      ctx.lineTo(cx - 10, cy - 100);
      ctx.lineTo(cx + 12, cy - 104);
      ctx.lineTo(cx + 15, cy - 40);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = shade(color, -0.25);
      ctx.fillRect(cx + 4, cy - 100, 9, 60);
      // Statue brisée : tête absente, éclats.
      fillPolygon(ctx, [[cx - 10, cy - 100], [cx - 2, cy - 112], [cx + 6, cy - 103], [cx + 12, cy - 110], [cx + 12, cy - 104]], shade(color, 0.1));
      for (let i = 0; i < 6; i++) {
        const [x, y] = pen.p(rng() * fw, fh + rng() * 0.2);
        ellipse(ctx, x, y - 2, 4, 2.5, shade(color, -0.2));
      }
      break;
    }
    case 'rampart': {
      const color = art.color ?? '#b49a74';
      const H = 104;
      pen.box(0, 0, fw, fh, 0, H, { top: shade(color, 0.12), left: color, right: shade(color, -0.25) });
      const merlons = Math.round(longSide * 2);
      const merlonColors = { top: shade(color, 0.12), left: color, right: shade(color, -0.25) };
      for (let i = 0; i < merlons; i++) {
        const a0 = (longSide * i) / merlons + 0.05;
        const a1 = (longSide * (i + 1)) / merlons - 0.12;
        if (alongX) {
          pen.box(a0, fh - 0.35, a1, fh, H, H + 18, merlonColors);
        } else {
          pen.box(fw - 0.35, a0, fw, a1, H, H + 18, merlonColors);
        }
      }
      ctx.strokeStyle = rgba('#000000', 0.1);
      ctx.lineWidth = 1;
      for (let z = 14; z < H; z += 16) {
        for (const [a, b] of [[pen.p(0, fh, z), pen.p(fw, fh, z)], [pen.p(fw, 0, z), pen.p(fw, fh, z)]]) {
          ctx.beginPath();
          ctx.moveTo(a[0], a[1]);
          ctx.lineTo(b[0], b[1]);
          ctx.stroke();
        }
      }
      break;
    }
    case 'lowwall': {
      const color = art.color ?? '#a8916e';
      const colors = { top: shade(color, 0.15), left: color, right: shade(color, -0.25) };
      if (alongX) {
        pen.box(0.02, 0.3, fw - 0.02, fh - 0.3, 0, 26, colors);
      } else {
        pen.box(0.3, 0.02, fw - 0.3, fh - 0.02, 0, 26, colors);
      }
      break;
    }
    case 'barricade': {
      softShadow(ctx, cx + 8, cy + 4, (fw + fh) * 34, 16, 0.3);
      ctx.lineCap = 'round';
      const count = Math.round((fw + fh) * 1.5);
      for (let i = 0; i < count; i++) {
        const t = (i + 0.5) / count;
        const [x, y] = pen.p(...along(t));
        ctx.strokeStyle = '#5b3f28';
        ctx.lineWidth = 5;
        ctx.beginPath();
        ctx.moveTo(x - 18, y);
        ctx.lineTo(x + 14, y - 42);
        ctx.moveTo(x + 18, y);
        ctx.lineTo(x - 14, y - 42);
        ctx.stroke();
      }
      const a = pen.p(...along(0), 22);
      const b = pen.p(...along(1), 22);
      ctx.strokeStyle = '#6e4d31';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.moveTo(a[0], a[1]);
      ctx.lineTo(b[0], b[1]);
      ctx.stroke();
      ctx.strokeStyle = rgba('#c8c8c8', 0.6);
      ctx.lineWidth = 1;
      ctx.beginPath();
      for (let i = 0; i <= 30; i++) {
        const t = i / 30;
        const [x, y] = pen.p(...along(t), 30 + Math.sin(t * 40) * 6);
        if (i === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
      break;
    }
    case 'planter': {
      softShadow(ctx, cx + 6, cy + 2, 24, 10, 0.35);
      pen.box(0.25, 0.25, fw - 0.25, fh - 0.25, 0, 22, { top: '#5a3b26', left: '#b5673f', right: '#8d4b2c' });
      for (let i = 0; i < 9; i++) {
        ellipse(ctx, cx + (rng() - 0.5) * 30, cy - 30 - rng() * 22, 10, 8, mix('#3f7a3e', '#79a85a', rng()));
      }
      for (let i = 0; i < 4; i++) {
        ellipse(ctx, cx + (rng() - 0.5) * 26, cy - 34 - rng() * 18, 3, 3, art.color ?? '#e8607a');
      }
      break;
    }
    case 'banner': {
      softShadow(ctx, cx + 6, cy + 2, 18, 8, 0.35);
      ctx.fillStyle = '#3a2c24';
      ctx.fillRect(cx - 3, cy - 150, 6, 150);
      ellipse(ctx, cx, cy - 152, 5, 5, '#e2b65a');
      const color = art.color ?? '#7a1f2b';
      fillPolygon(ctx, [[cx + 3, cy - 146], [cx + 42, cy - 140], [cx + 40, cy - 82], [cx + 22, cy - 92], [cx + 3, cy - 84]], color);
      ctx.strokeStyle = '#e2b65a';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.moveTo(cx + 22, cy - 130);
      ctx.lineTo(cx + 30, cy - 116);
      ctx.lineTo(cx + 22, cy - 102);
      ctx.lineTo(cx + 14, cy - 116);
      ctx.closePath();
      ctx.stroke();
      break;
    }
  }

  return { canvas, anchorX, anchorY };
}
