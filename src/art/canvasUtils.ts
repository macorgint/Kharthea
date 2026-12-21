/**
 * Outils de dessin Canvas 2D pour les graphismes provisoires générés en code.
 * Tous les dessins sont déterministes (générateur pseudo-aléatoire initialisé par une graine).
 */

export function createCanvas(width: number, height: number): {
  canvas: HTMLCanvasElement;
  ctx: CanvasRenderingContext2D;
} {
  const canvas = document.createElement('canvas');
  canvas.width = Math.max(1, Math.ceil(width));
  canvas.height = Math.max(1, Math.ceil(height));
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    throw new Error('Canvas 2D indisponible');
  }
  return { canvas, ctx };
}

/** Générateur pseudo-aléatoire déterministe (mulberry32). */
export function createRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) >>> 0;
    let t = state;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** Hachage d'une chaîne en entier, pour dériver une graine stable à partir d'un identifiant. */
export function hashString(text: string): number {
  let hash = 2166136261;
  for (let i = 0; i < text.length; i++) {
    hash ^= text.charCodeAt(i);
    hash = Math.imul(hash, 16777619);
  }
  return hash >>> 0;
}

interface Rgb {
  r: number;
  g: number;
  b: number;
}

export function parseColor(hex: string): Rgb {
  const value = hex.replace('#', '');
  const full = value.length === 3 ? value.split('').map((c) => c + c).join('') : value;
  const n = parseInt(full, 16);
  return { r: (n >> 16) & 255, g: (n >> 8) & 255, b: n & 255 };
}

function toHex({ r, g, b }: Rgb): string {
  const c = (v: number) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
  return `#${c(r)}${c(g)}${c(b)}`;
}

/** Éclaircit (amount > 0) ou assombrit (amount < 0) une couleur. amount entre -1 et 1. */
export function shade(hex: string, amount: number): string {
  const rgb = parseColor(hex);
  if (amount >= 0) {
    return toHex({
      r: rgb.r + (255 - rgb.r) * amount,
      g: rgb.g + (255 - rgb.g) * amount,
      b: rgb.b + (255 - rgb.b) * amount
    });
  }
  const k = 1 + amount;
  return toHex({ r: rgb.r * k, g: rgb.g * k, b: rgb.b * k });
}

export function mix(a: string, b: string, t: number): string {
  const ca = parseColor(a);
  const cb = parseColor(b);
  return toHex({ r: ca.r + (cb.r - ca.r) * t, g: ca.g + (cb.g - ca.g) * t, b: ca.b + (cb.b - ca.b) * t });
}

export function rgba(hex: string, alpha: number): string {
  const { r, g, b } = parseColor(hex);
  return `rgba(${r},${g},${b},${alpha})`;
}

export type Point = [number, number];

export function polygon(ctx: CanvasRenderingContext2D, points: Point[]): void {
  ctx.beginPath();
  ctx.moveTo(points[0][0], points[0][1]);
  for (let i = 1; i < points.length; i++) {
    ctx.lineTo(points[i][0], points[i][1]);
  }
  ctx.closePath();
}

export function fillPolygon(ctx: CanvasRenderingContext2D, points: Point[], fill: string | CanvasGradient): void {
  polygon(ctx, points);
  ctx.fillStyle = fill;
  ctx.fill();
}

export function ellipse(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  rx: number,
  ry: number,
  fill: string | CanvasGradient
): void {
  ctx.beginPath();
  ctx.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, Math.PI * 2);
  ctx.fillStyle = fill;
  ctx.fill();
}

/** Ombre douce au sol (ellipse dégradée). */
export function softShadow(ctx: CanvasRenderingContext2D, x: number, y: number, rx: number, ry: number, alpha = 0.35): void {
  ctx.save();
  ctx.translate(x, y);
  ctx.scale(1, ry / rx);
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, rx);
  gradient.addColorStop(0, `rgba(20,10,5,${alpha})`);
  gradient.addColorStop(1, 'rgba(20,10,5,0)');
  ctx.fillStyle = gradient;
  ctx.beginPath();
  ctx.arc(0, 0, rx, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

/**
 * Peintre isométrique local : convertit des coordonnées de grille locales (gx, gy) et une hauteur z
 * (en pixels) en coordonnées du canvas. (0, 0, 0) correspond au coin supérieur de l'emprise au sol.
 */
export class IsoPen {
  constructor(
    readonly ctx: CanvasRenderingContext2D,
    readonly originX: number,
    readonly originY: number,
    readonly halfW = 64,
    readonly halfH = 32
  ) {}

  p(gx: number, gy: number, z = 0): Point {
    return [this.originX + (gx - gy) * this.halfW, this.originY + (gx + gy) * this.halfH - z];
  }

  /** Losange horizontal (sol ou toit) à la hauteur z. */
  quad(x0: number, y0: number, x1: number, y1: number, z: number): Point[] {
    return [this.p(x0, y0, z), this.p(x1, y0, z), this.p(x1, y1, z), this.p(x0, y1, z)];
  }

  /** Boîte isométrique pleine : dessus, face gauche (côté gy = y1) et face droite (côté gx = x1). */
  box(
    x0: number,
    y0: number,
    x1: number,
    y1: number,
    z0: number,
    z1: number,
    colors: { top: string; left: string; right: string }
  ): void {
    const ctx = this.ctx;
    fillPolygon(ctx, [this.p(x0, y1, z0), this.p(x1, y1, z0), this.p(x1, y1, z1), this.p(x0, y1, z1)], colors.left);
    fillPolygon(ctx, [this.p(x1, y0, z0), this.p(x1, y1, z0), this.p(x1, y1, z1), this.p(x1, y0, z1)], colors.right);
    fillPolygon(ctx, this.quad(x0, y0, x1, y1, z1), colors.top);
  }
}
