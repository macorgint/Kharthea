import { createCanvas, ellipse, shade } from './canvasUtils';

/** Animaux de la ville (V2) : vue de profil tournée vers la droite, la gauche est obtenue par symétrie. */
export type AnimalKind = 'dog' | 'cat' | 'chicken' | 'goat' | 'donkey';

export const ANIMAL_FRAME = { width: 96, height: 80, footX: 48, footY: 72 };
export const ANIMAL_TEXTURE_SCALE = 1.5;
export const ANIMAL_IDLE = 2;
export const ANIMAL_WALK = 4;

interface AnimalLook {
  body: string;
  belly: string;
  /** Longueur et hauteur du corps, hauteur des pattes. */
  len: number;
  hgt: number;
  leg: number;
}

const LOOKS: Record<AnimalKind, AnimalLook> = {
  dog: { body: '#8a6a44', belly: '#c9a87a', len: 26, hgt: 11, leg: 12 },
  cat: { body: '#5a4a40', belly: '#a89080', len: 18, hgt: 8, leg: 7 },
  chicken: { body: '#d8c8b0', belly: '#f0e6d8', len: 10, hgt: 9, leg: 6 },
  goat: { body: '#a89a86', belly: '#e0d6c4', len: 26, hgt: 13, leg: 13 },
  donkey: { body: '#7a6e64', belly: '#c8beb2', len: 38, hgt: 17, leg: 20 }
};

function drawAnimal(ctx: CanvasRenderingContext2D, kind: AnimalKind, phase: number, walking: boolean, bob: number): void {
  const L = LOOKS[kind];
  const fx = ANIMAL_FRAME.footX;
  const fy = ANIMAL_FRAME.footY;
  ctx.save();
  ctx.translate(fx, fy);
  ctx.scale(1, 0.4);
  const sh = ctx.createRadialGradient(0, 0, 0, 0, 0, L.len);
  sh.addColorStop(0, 'rgba(20,10,5,0.4)');
  sh.addColorStop(1, 'rgba(20,10,5,0)');
  ctx.fillStyle = sh;
  ctx.fillRect(-L.len, -L.len, L.len * 2, L.len * 2);
  ctx.restore();

  const bodyY = fy - L.leg - L.hgt * 0.5 + bob;
  const outline = 'rgba(35,18,12,0.6)';
  const leg = (x: number, offset: number, far: boolean) => {
    const swing = walking ? Math.sin(phase + offset) * 5 : 0;
    ctx.strokeStyle = far ? shade(L.body, -0.3) : L.body;
    ctx.lineWidth = kind === 'chicken' ? 1.6 : kind === 'donkey' ? 5 : 3.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(fx + x, bodyY + L.hgt * 0.3);
    ctx.lineTo(fx + x + swing, fy - 1);
    ctx.stroke();
  };
  if (kind === 'chicken') {
    ctx.strokeStyle = '#d8a040';
    for (const [x, o] of [
      [-2, 0],
      [2, Math.PI]
    ]) {
      const swing = walking ? Math.sin(phase + o) * 3 : 0;
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(fx + x, bodyY + 4);
      ctx.lineTo(fx + x + swing, fy);
      ctx.stroke();
    }
    ellipse(ctx, fx, bodyY, 10, 8, L.body);
    ellipse(ctx, fx - 9, bodyY - 5, 5, 6, shade(L.body, -0.1));
    ellipse(ctx, fx + 8, bodyY - 9 + (walking ? Math.sin(phase * 2) * 1.5 : 0), 4.5, 4.5, L.body);
    ctx.fillStyle = '#c9452a';
    ctx.fillRect(fx + 7, bodyY - 15, 4, 3);
    ctx.fillStyle = '#e0a030';
    ctx.beginPath();
    ctx.moveTo(fx + 12, bodyY - 10);
    ctx.lineTo(fx + 16, bodyY - 8);
    ctx.lineTo(fx + 12, bodyY - 7);
    ctx.fill();
    ellipse(ctx, fx + 9, bodyY - 10, 0.9, 0.9, '#1a1010');
    return;
  }
  const half = L.len / 2;
  leg(-half + 4, Math.PI, true);
  leg(half - 4, 0, true);
  // Queue.
  ctx.strokeStyle = shade(L.body, -0.15);
  ctx.lineWidth = kind === 'cat' ? 2.5 : 2;
  ctx.beginPath();
  ctx.moveTo(fx - half, bodyY - 2);
  if (kind === 'cat') ctx.quadraticCurveTo(fx - half - 10, bodyY - 4, fx - half - 6, bodyY - 16 + Math.sin(phase) * 2);
  else if (kind === 'dog') ctx.quadraticCurveTo(fx - half - 6, bodyY - 8, fx - half - 9, bodyY - 12 + (walking ? Math.sin(phase * 2) * 3 : 0));
  else ctx.lineTo(fx - half - 4, bodyY + 4);
  ctx.stroke();
  // Corps.
  ctx.beginPath();
  ctx.ellipse(fx, bodyY, half, L.hgt / 2, 0, 0, Math.PI * 2);
  ctx.fillStyle = L.body;
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.lineWidth = 1;
  ctx.stroke();
  ellipse(ctx, fx, bodyY + L.hgt * 0.2, half * 0.7, L.hgt * 0.22, L.belly);
  if (kind === 'donkey' || kind === 'goat') {
    // Bât / couverture.
    ctx.fillStyle = kind === 'donkey' ? '#8a3a2e' : shade(L.body, -0.1);
    ctx.fillRect(fx - half * 0.45, bodyY - L.hgt * 0.55, half * 0.9, L.hgt * 0.7);
  }
  leg(-half + 6, 0, false);
  leg(half - 6, Math.PI, false);
  // Tête.
  const neckX = fx + half - 2;
  const headUp = kind === 'cat' ? 4 : kind === 'donkey' ? 16 : 10;
  const headX = neckX + (kind === 'donkey' ? 10 : 6);
  const headY = bodyY - headUp + (walking ? Math.sin(phase * 2) : 0);
  ctx.strokeStyle = L.body;
  ctx.lineWidth = kind === 'donkey' ? 9 : 6;
  ctx.beginPath();
  ctx.moveTo(neckX - 2, bodyY - 2);
  ctx.lineTo(headX - 2, headY + 2);
  ctx.stroke();
  const hr = kind === 'donkey' ? 7 : kind === 'cat' ? 5 : 5.5;
  ctx.beginPath();
  ctx.ellipse(headX + 2, headY, hr * 1.3, hr, kind === 'donkey' ? 0.5 : 0.2, 0, Math.PI * 2);
  ctx.fillStyle = L.body;
  ctx.fill();
  ctx.strokeStyle = outline;
  ctx.stroke();
  ctx.fillStyle = shade(L.body, -0.3);
  if (kind === 'cat') {
    ctx.beginPath();
    ctx.moveTo(headX - 2, headY - 3);
    ctx.lineTo(headX, headY - 9);
    ctx.lineTo(headX + 3, headY - 4);
    ctx.moveTo(headX + 3, headY - 4);
    ctx.lineTo(headX + 6, headY - 9);
    ctx.lineTo(headX + 7, headY - 3);
    ctx.fill();
  } else if (kind === 'donkey') {
    ctx.fillRect(headX - 3, headY - 16, 3, 12);
    ctx.fillRect(headX + 1, headY - 15, 3, 11);
  } else if (kind === 'goat') {
    ctx.strokeStyle = '#5a4a3a';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(headX, headY - 4);
    ctx.quadraticCurveTo(headX - 6, headY - 12, headX - 8, headY - 6);
    ctx.stroke();
    ctx.fillStyle = '#e0d6c4';
    ctx.fillRect(headX + 4, headY + 4, 2, 5);
  } else {
    ctx.beginPath();
    ctx.ellipse(headX - 1, headY - 2, 2.5, 5, -0.3, 0, Math.PI * 2);
    ctx.fill();
  }
  ellipse(ctx, headX + 4, headY - 1, 1.1, 1.1, '#1a1010');
}

export interface PaintedAnimal {
  canvas: HTMLCanvasElement;
  frames: { name: string; x: number; y: number; width: number; height: number }[];
}

export function animalFrameName(animation: 'idle' | 'walk', index: number): string {
  return `${animation}-${index}`;
}

export function paintAnimal(kind: AnimalKind): PaintedAnimal {
  const s = ANIMAL_TEXTURE_SCALE;
  const fw = Math.ceil(ANIMAL_FRAME.width * s);
  const fh = Math.ceil(ANIMAL_FRAME.height * s);
  const { canvas, ctx } = createCanvas(fw * (ANIMAL_IDLE + ANIMAL_WALK), fh);
  const frames: PaintedAnimal['frames'] = [];
  const paint = (col: number, phase: number, walking: boolean, bob: number, name: string) => {
    ctx.save();
    ctx.translate(col * fw, 0);
    ctx.scale(s, s);
    drawAnimal(ctx, kind, phase, walking, bob);
    ctx.restore();
    frames.push({ name, x: col * fw, y: 0, width: fw, height: fh });
  };
  for (let i = 0; i < ANIMAL_IDLE; i++) paint(i, 0, false, i * 0.6, animalFrameName('idle', i));
  for (let i = 0; i < ANIMAL_WALK; i++) {
    const phase = (i / ANIMAL_WALK) * Math.PI * 2;
    paint(ANIMAL_IDLE + i, phase, true, -Math.abs(Math.sin(phase)), animalFrameName('walk', i));
  }
  return { canvas, frames };
}
