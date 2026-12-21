import { Fonts } from '../core/config';
import { createCanvas, createRng, ellipse, mix, rgba, shade } from './canvasUtils';

/**
 * Panorama de Karthéa pour le menu principal : ciel de crépuscule assombri par la guerre,
 * silhouettes de dômes, colonnades et tours, flèche technologique au loin, fumées.
 */
export function paintMenuPanorama(width: number, height: number): HTMLCanvasElement {
  const { canvas, ctx } = createCanvas(width, height);
  const rng = createRng(2024);
  const horizon = height * 0.62;

  const sky = ctx.createLinearGradient(0, 0, 0, horizon);
  sky.addColorStop(0, '#1b1230');
  sky.addColorStop(0.45, '#5a2a3a');
  sky.addColorStop(0.8, '#c4643a');
  sky.addColorStop(1, '#f0a65a');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, width, horizon + 2);

  // Étoiles.
  for (let i = 0; i < 140; i++) {
    const y = rng() * horizon * 0.5;
    ctx.fillStyle = rgba('#fff4dc', 0.2 + rng() * 0.6 * (1 - y / (horizon * 0.5)));
    ctx.fillRect(rng() * width, y, 1.5, 1.5);
  }

  // Lune voilée.
  const moonX = width * 0.78;
  const moonY = height * 0.16;
  const moon = ctx.createRadialGradient(moonX, moonY, 0, moonX, moonY, 90);
  moon.addColorStop(0, 'rgba(255,236,200,0.95)');
  moon.addColorStop(0.25, 'rgba(255,220,170,0.6)');
  moon.addColorStop(1, 'rgba(255,200,150,0)');
  ctx.fillStyle = moon;
  ctx.fillRect(moonX - 90, moonY - 90, 180, 180);
  ellipse(ctx, moonX, moonY, 26, 26, '#fff0d4');

  // Lueurs d'incendies à l'horizon.
  for (let i = 0; i < 5; i++) {
    const x = rng() * width;
    const glow = ctx.createRadialGradient(x, horizon, 0, x, horizon, 220);
    glow.addColorStop(0, 'rgba(255,120,50,0.45)');
    glow.addColorStop(1, 'rgba(255,120,50,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(x - 220, horizon - 220, 440, 440);
  }

  // Montagnes lointaines.
  ctx.fillStyle = '#4a2a3c';
  ctx.beginPath();
  ctx.moveTo(0, horizon);
  for (let x = 0; x <= width; x += 40) {
    ctx.lineTo(x, horizon - 70 - Math.sin(x * 0.004) * 50 - rng() * 30);
  }
  ctx.lineTo(width, horizon);
  ctx.closePath();
  ctx.fill();

  const skyline = (baseY: number, color: string, scale: number, lit: number, seed: number) => {
    const r = createRng(seed);
    let x = -20;
    while (x < width + 40) {
      const w = (50 + r() * 110) * scale;
      const h = (60 + r() * 140) * scale;
      const top = baseY - h;
      ctx.fillStyle = color;
      ctx.fillRect(x, top, w, h + height);
      const kind = r();
      if (kind < 0.25) {
        // Dôme.
        ctx.beginPath();
        ctx.ellipse(x + w / 2, top, w * 0.38, w * 0.42, 0, Math.PI, 0);
        ctx.fill();
        ctx.fillRect(x + w / 2 - 1.5 * scale, top - w * 0.42 - 16 * scale, 3 * scale, 18 * scale);
      } else if (kind < 0.45) {
        // Fronton antique et colonnes.
        ctx.beginPath();
        ctx.moveTo(x - 6 * scale, top);
        ctx.lineTo(x + w / 2, top - 30 * scale);
        ctx.lineTo(x + w + 6 * scale, top);
        ctx.closePath();
        ctx.fill();
        ctx.fillStyle = shade(color, 0.12);
        for (let c = 0; c < 5; c++) {
          ctx.fillRect(x + 6 * scale + (c * (w - 12 * scale)) / 4 - 2 * scale, top + 8 * scale, 4 * scale, h * 0.6);
        }
      } else if (kind < 0.6) {
        // Tour crénelée.
        for (let m = 0; m < 4; m++) {
          ctx.fillRect(x + (m * w) / 4, top - 10 * scale, w / 6, 10 * scale);
        }
      }
      // Fenêtres éclairées.
      for (let k = 0; k < (w * h) / (900 * scale); k++) {
        if (r() < lit) {
          ctx.fillStyle = rgba(r() < 0.8 ? '#ffc56e' : '#7ff6ff', 0.5 + r() * 0.5);
          ctx.fillRect(x + 6 + r() * (w - 12), top + 10 + r() * (h - 20), 3 * scale, 5 * scale);
        }
      }
      x += w + r() * 18 * scale;
    }
  };

  skyline(horizon + 10, '#3a2030', 0.7, 0.15, 11);

  // Citadelle centrale et flèche technologique (élément provisoire à valider).
  const cx = width * 0.5;
  ctx.fillStyle = '#2c1825';
  ctx.fillRect(cx - 120, horizon - 220, 240, 300);
  ctx.beginPath();
  ctx.ellipse(cx, horizon - 220, 90, 100, 0, Math.PI, 0);
  ctx.fill();
  ctx.save();
  ctx.shadowColor = '#5ff2ff';
  ctx.shadowBlur = 24;
  ctx.strokeStyle = '#7ff6ff';
  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(cx, horizon - 320);
  ctx.lineTo(cx, horizon - 460);
  ctx.stroke();
  ctx.fillStyle = '#bffaff';
  ctx.beginPath();
  ctx.moveTo(cx, horizon - 490);
  ctx.lineTo(cx - 9, horizon - 462);
  ctx.lineTo(cx, horizon - 448);
  ctx.lineTo(cx + 9, horizon - 462);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.fillStyle = '#2c1825';
  ctx.fillRect(cx - 4, horizon - 330, 8, 20);

  skyline(horizon + 60, '#25131d', 1, 0.22, 23);

  // Colonnes de fumée.
  for (let i = 0; i < 4; i++) {
    const sx = width * (0.15 + rng() * 0.7);
    for (let k = 0; k < 26; k++) {
      const t = k / 26;
      const x = sx + Math.sin(t * 5 + i) * 30 + t * 120;
      const y = horizon + 20 - t * horizon * 0.85;
      const r = 20 + t * 70;
      const color = mix('#2a1d22', '#6b4a4a', t);
      const puff = ctx.createRadialGradient(x, y, 0, x, y, r);
      puff.addColorStop(0, rgba(color, 0.16 + (1 - t) * 0.08));
      puff.addColorStop(1, rgba(color, 0));
      ctx.fillStyle = puff;
      ctx.fillRect(x - r, y - r, r * 2, r * 2);
    }
  }

  // Avant-plan : toits proches.
  skyline(height * 0.95, '#140a10', 1.5, 0.08, 37);
  const ground = ctx.createLinearGradient(0, height * 0.8, 0, height);
  ground.addColorStop(0, 'rgba(10,5,8,0)');
  ground.addColorStop(1, 'rgba(10,5,8,0.9)');
  ctx.fillStyle = ground;
  ctx.fillRect(0, height * 0.8, width, height * 0.2);

  return canvas;
}

/** Logo INFINIA : lettres dorées gravées et emblème losange. */
export function paintLogo(width: number): HTMLCanvasElement {
  const height = Math.round(width * 0.36);
  const { canvas, ctx } = createCanvas(width, height);
  const cx = width / 2;

  // Emblème.
  ctx.save();
  ctx.translate(cx, height * 0.2);
  const emblem = ctx.createLinearGradient(0, -40, 0, 40);
  emblem.addColorStop(0, '#fff1c2');
  emblem.addColorStop(1, '#c98a2e');
  ctx.strokeStyle = emblem;
  ctx.lineWidth = width * 0.006;
  ctx.beginPath();
  ctx.moveTo(0, -height * 0.16);
  ctx.lineTo(width * 0.045, 0);
  ctx.lineTo(0, height * 0.16);
  ctx.lineTo(-width * 0.045, 0);
  ctx.closePath();
  ctx.stroke();
  ctx.shadowColor = '#5ff2ff';
  ctx.shadowBlur = width * 0.02;
  ctx.fillStyle = '#8ff7ff';
  ctx.beginPath();
  ctx.moveTo(0, -height * 0.09);
  ctx.lineTo(width * 0.022, 0);
  ctx.lineTo(0, height * 0.09);
  ctx.lineTo(-width * 0.022, 0);
  ctx.closePath();
  ctx.fill();
  ctx.restore();

  // Titre.
  const fontSize = Math.round(width * 0.15);
  ctx.font = `bold ${fontSize}px ${Fonts.title}`;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  const text = 'INFINIA';
  const spacing = fontSize * 0.18;
  const letters = text.split('');
  const widths = letters.map((l) => ctx.measureText(l).width);
  const total = widths.reduce((a, b) => a + b, 0) + spacing * (letters.length - 1);
  const ty = height * 0.6;
  const gold = ctx.createLinearGradient(0, ty - fontSize / 2, 0, ty + fontSize / 2);
  gold.addColorStop(0, '#fff6d8');
  gold.addColorStop(0.45, '#f0c46a');
  gold.addColorStop(0.55, '#b9772a');
  gold.addColorStop(1, '#f6d58a');
  let x = cx - total / 2;
  letters.forEach((letter, i) => {
    const lx = x + widths[i] / 2;
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.75)';
    ctx.shadowBlur = fontSize * 0.12;
    ctx.shadowOffsetY = fontSize * 0.04;
    ctx.fillStyle = '#3b210f';
    ctx.fillText(letter, lx, ty + fontSize * 0.03);
    ctx.restore();
    ctx.fillStyle = gold;
    ctx.fillText(letter, lx, ty);
    ctx.strokeStyle = 'rgba(255,240,200,0.5)';
    ctx.lineWidth = Math.max(1, fontSize * 0.012);
    ctx.strokeText(letter, lx, ty);
    x += widths[i] + spacing;
  });

  // Filets décoratifs.
  ctx.strokeStyle = 'rgba(240,196,106,0.8)';
  ctx.lineWidth = Math.max(1, width * 0.003);
  const lineY = height * 0.88;
  ctx.beginPath();
  ctx.moveTo(cx - total * 0.48, lineY);
  ctx.lineTo(cx - fontSize * 0.9, lineY);
  ctx.moveTo(cx + fontSize * 0.9, lineY);
  ctx.lineTo(cx + total * 0.48, lineY);
  ctx.stroke();
  ctx.font = `${Math.round(fontSize * 0.26)}px ${Fonts.title}`;
  ctx.fillStyle = '#f3dca6';
  ctx.fillText('M O B I L E', cx, lineY);

  return canvas;
}

/** Petites textures d'effets : fumée, braise, halo, vignette, marqueurs d'interaction. */
export function paintFxTextures(): Record<string, HTMLCanvasElement> {
  const result: Record<string, HTMLCanvasElement> = {};

  {
    const { canvas, ctx } = createCanvas(64, 64);
    const g = ctx.createRadialGradient(32, 32, 0, 32, 32, 32);
    g.addColorStop(0, 'rgba(255,255,255,0.9)');
    g.addColorStop(0.5, 'rgba(255,255,255,0.35)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 64, 64);
    result['fx-puff'] = canvas;
  }
  {
    const { canvas, ctx } = createCanvas(16, 16);
    const g = ctx.createRadialGradient(8, 8, 0, 8, 8, 8);
    g.addColorStop(0, 'rgba(255,255,255,1)');
    g.addColorStop(0.4, 'rgba(255,255,255,0.8)');
    g.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 16, 16);
    result['fx-spark'] = canvas;
  }
  {
    const size = 512;
    const { canvas, ctx } = createCanvas(size, size);
    const g = ctx.createRadialGradient(size / 2, size / 2, size * 0.3, size / 2, size / 2, size * 0.72);
    g.addColorStop(0, 'rgba(10,4,2,0)');
    g.addColorStop(1, 'rgba(10,4,2,0.75)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, size, size);
    result['fx-vignette'] = canvas;
  }
  {
    // Bulle d'interaction au-dessus des PNJ.
    const { canvas, ctx } = createCanvas(72, 80);
    ctx.save();
    ctx.shadowColor = 'rgba(0,0,0,0.5)';
    ctx.shadowBlur = 6;
    ctx.shadowOffsetY = 2;
    ctx.fillStyle = '#fff4dc';
    ctx.beginPath();
    ctx.arc(36, 34, 26, 0, Math.PI * 2);
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(28, 56);
    ctx.lineTo(36, 74);
    ctx.lineTo(44, 56);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
    ctx.strokeStyle = '#c98a2e';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(36, 34, 24, 0, Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = '#7a3f1d';
    for (const dx of [-10, 0, 10]) {
      ctx.beginPath();
      ctx.arc(36 + dx, 34, 3.6, 0, Math.PI * 2);
      ctx.fill();
    }
    result['ui-talk-bubble'] = canvas;
  }
  {
    // Anneau au sol sous le PNJ ciblé.
    const { canvas, ctx } = createCanvas(128, 64);
    ctx.strokeStyle = 'rgba(255,214,130,0.9)';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(64, 32, 40, 18, 0, 0, Math.PI * 2);
    ctx.stroke();
    ctx.strokeStyle = 'rgba(255,214,130,0.35)';
    ctx.lineWidth = 8;
    ctx.stroke();
    result['ui-target-ring'] = canvas;
  }
  return result;
}
