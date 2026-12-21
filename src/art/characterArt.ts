import { CHARACTER_TEXTURE_SCALE } from '../core/config';
import { DIRECTIONS, type Direction } from '../core/directions';
import { createCanvas, ellipse, rgba, shade } from './canvasUtils';

/**
 * Apparence d'un personnage dessiné en code. Pour remplacer un personnage par de vrais sprites, il suffit
 * de charger un atlas qui contient les mêmes noms d'images (voir `characterFrameName`).
 */
export interface CharacterPalette {
  skin: string;
  hair: string;
  hairStyle: 'braid' | 'short' | 'bun' | 'none';
  top: string;
  topAccent: string;
  bottom: string;
  shoes: string;
  headwear?: 'helmet' | 'turban' | 'veil' | 'cap' | 'wrap';
  headwearColor?: string;
  cape?: string;
  satchel?: boolean;
  spear?: boolean;
  /** Échelle de taille (1 = héroïne). */
  scale?: number;
  /** Silhouette plus large (adultes, gardes). */
  broad?: boolean;
  /** Robe longue jusqu'aux chevilles. */
  longRobe?: boolean;
  // ——— V2 ———
  /** Dos voûté (personnes âgées), de 0 à 1. */
  hunch?: number;
  /** Canne. */
  cane?: boolean;
  /** Objet porté. */
  carry?: 'crate' | 'sack' | 'bundle' | 'basket' | 'jar';
  /** Tablier (artisans, marchands). */
  apron?: string;
  /** Bras en écharpe (blessé léger). */
  sling?: boolean;
  /** Bandage autour de la tête (blessé léger). */
  bandage?: boolean;
  /** Protection de torse à écailles (soldats) : couleur. */
  armor?: string;
  /** Bouclier dans le dos ou au bras. */
  shield?: string;
  /** Barbe. */
  beard?: string;
}

/** Taille logique d'une image de personnage, en pixels monde. */
export const CHARACTER_FRAME = { width: 64, height: 96, footX: 32, footY: 88 };
export const IDLE_FRAMES = 4;
export const WALK_FRAMES = 6;

export type CharacterAnimation = 'idle' | 'walk';

export function characterFrameName(direction: Direction, animation: CharacterAnimation, index: number): string {
  return `${direction}-${animation}-${index}`;
}

const OUTLINE = 'rgba(35,18,12,0.65)';

const FACING_ANGLE: Record<Direction, number> = {
  s: 0,
  se: Math.PI / 4,
  e: Math.PI / 2,
  ne: (3 * Math.PI) / 4,
  n: Math.PI,
  nw: (-3 * Math.PI) / 4,
  w: -Math.PI / 2,
  sw: -Math.PI / 4
};

interface Pose {
  /** Composante latérale de l'orientation (-1 = gauche, 1 = droite). */
  side: number;
  /** Composante avant (1 = face à la caméra, -1 = de dos). */
  front: number;
  /** Phase de marche en radians (NaN = immobile). */
  phase: number;
  /** Respiration / rebond vertical. */
  bob: number;
}

function strokeFill(ctx: CanvasRenderingContext2D, fill: string): void {
  ctx.fillStyle = fill;
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1.1;
  ctx.stroke();
}

function drawLimb(ctx: CanvasRenderingContext2D, x0: number, y0: number, x1: number, y1: number, width: number, color: string): void {
  ctx.lineCap = 'round';
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = width + 2;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
  ctx.strokeStyle = color;
  ctx.lineWidth = width;
  ctx.beginPath();
  ctx.moveTo(x0, y0);
  ctx.lineTo(x1, y1);
  ctx.stroke();
}

function drawFigure(ctx: CanvasRenderingContext2D, p: CharacterPalette, pose: Pose): void {
  const { side, front } = pose;
  const walking = !Number.isNaN(pose.phase);
  const absFront = Math.abs(front);
  const cx = CHARACTER_FRAME.footX;
  const footY = CHARACTER_FRAME.footY;
  const widthK = 0.55 + 0.45 * absFront;
  const broad = p.broad ? 1.18 : 1;
  const bob = pose.bob;
  const backView = front < -0.2;

  // Ombre au sol.
  ctx.save();
  ctx.translate(cx, footY);
  ctx.scale(1, 0.4);
  const shadow = ctx.createRadialGradient(0, 0, 0, 0, 0, 16);
  shadow.addColorStop(0, 'rgba(20,10,5,0.45)');
  shadow.addColorStop(1, 'rgba(20,10,5,0)');
  ctx.fillStyle = shadow;
  ctx.beginPath();
  ctx.arc(0, 0, 16, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();

  const hunch = p.hunch ?? 0;
  const hipY = 62 + bob;
  const shoulderY = 44 + bob + hunch * 4;
  const headY = 32 + bob + hunch * 7;
  const lean = hunch * 4 * side;

  // Lance (garde) derrière le corps si de face.
  const drawSpear = () => {
    const sx = cx + 13 * broad * (side >= 0 ? 1 : -1) * (0.6 + 0.4 * absFront);
    ctx.strokeStyle = '#5a3d24';
    ctx.lineWidth = 2.2;
    ctx.beginPath();
    ctx.moveTo(sx, footY + 2);
    ctx.lineTo(sx, 6 + bob);
    ctx.stroke();
    ctx.fillStyle = '#d9dde3';
    ctx.beginPath();
    ctx.moveTo(sx, 0 + bob);
    ctx.lineTo(sx - 3, 9 + bob);
    ctx.lineTo(sx + 3, 9 + bob);
    ctx.closePath();
    ctx.fill();
  };
  if (p.spear && !backView) {
    drawSpear();
  }

  // Cape derrière le corps.
  if (p.cape && !backView) {
    ctx.beginPath();
    ctx.moveTo(cx - 9 * widthK * broad, shoulderY);
    ctx.lineTo(cx + 9 * widthK * broad, shoulderY);
    ctx.lineTo(cx + 12 * widthK * broad - side * 4, footY - 8);
    ctx.lineTo(cx - 12 * widthK * broad - side * 4, footY - 8);
    ctx.closePath();
    strokeFill(ctx, shade(p.cape, -0.25));
  }

  // Ballot ou bouclier dans le dos (vus de face : derrière le corps).
  if (!backView) {
    drawBackItems(ctx, p, cx, shoulderY, hipY, side, widthK * broad, false);
  }

  // Natte derrière la tête (vue de face).
  const braidX = cx - side * 7;
  if (p.hairStyle === 'braid' && !backView) {
    drawLimb(ctx, braidX, headY + 2, braidX - side * 2, headY + 24, 5, shade(p.hair, -0.1));
  }

  // Jambes.
  const stride = walking ? 1 : 0;
  for (const leg of [-1, 1]) {
    const swing = walking ? Math.sin(pose.phase + (leg > 0 ? 0 : Math.PI)) : 0;
    const lift = walking ? Math.max(0, Math.cos(pose.phase + (leg > 0 ? 0 : Math.PI))) * 3 : 0;
    const lateral = leg * 4.5 * widthK * broad;
    const forward = swing * 6 * stride;
    const fx = cx + lateral + forward * side;
    const fy = footY - 2 - lift + forward * front * 0.6;
    drawLimb(ctx, cx + lateral * 0.8, hipY, fx, fy, 5.5 * broad, p.bottom);
    ctx.beginPath();
    ctx.ellipse(fx + side * 1.5, fy + 1, 4 * broad, 2.6, 0, 0, Math.PI * 2);
    strokeFill(ctx, p.shoes);
  }

  // Bras arrière.
  const armSwing = (arm: number) => (walking ? Math.sin(pose.phase + (arm > 0 ? Math.PI : 0)) * 5 : Math.sin(pose.bob) * 0.5);
  const drawArm = (arm: number) => {
    const shoulderX = cx + arm * 9 * widthK * broad;
    const swing = armSwing(arm);
    const handX = shoulderX + arm * 2 + swing * side;
    const handY = hipY + 2 - Math.abs(swing) * 0.2 + swing * front * 0.4;
    drawLimb(ctx, shoulderX, shoulderY + 2, handX, handY, 4.5 * broad, p.top);
    ctx.beginPath();
    ctx.arc(handX, handY + 1, 2.6, 0, Math.PI * 2);
    strokeFill(ctx, p.skin);
  };
  const farArm = side >= 0 ? -1 : 1;
  if (absFront < 0.9) {
    drawArm(farArm);
  }

  // Corps : tunique / robe.
  const hemY = p.longRobe ? footY - 6 : hipY + 12;
  const shoulderHalf = 9.5 * widthK * broad;
  const hemHalf = (p.longRobe ? 13 : 12) * widthK * broad;
  ctx.beginPath();
  ctx.moveTo(cx - shoulderHalf, shoulderY);
  ctx.quadraticCurveTo(cx, shoulderY - 3, cx + shoulderHalf, shoulderY);
  ctx.lineTo(cx + hemHalf, hemY);
  ctx.quadraticCurveTo(cx, hemY + 3, cx - hemHalf, hemY);
  ctx.closePath();
  const bodyGradient = ctx.createLinearGradient(cx - hemHalf, 0, cx + hemHalf, 0);
  bodyGradient.addColorStop(0, shade(p.top, 0.12));
  bodyGradient.addColorStop(1, shade(p.top, -0.2));
  ctx.fillStyle = bodyGradient;
  ctx.fill();
  ctx.strokeStyle = OUTLINE;
  ctx.lineWidth = 1.1;
  ctx.stroke();

  // Ceinture / écharpe.
  ctx.fillStyle = p.topAccent;
  ctx.fillRect(cx - shoulderHalf * 0.95, hipY - 5, shoulderHalf * 1.9, 3.5);
  if (!backView) {
    ctx.fillStyle = shade(p.topAccent, 0.2);
    ctx.beginPath();
    ctx.moveTo(cx - 4 * widthK, shoulderY + 1);
    ctx.lineTo(cx, shoulderY + 7);
    ctx.lineTo(cx + 4 * widthK, shoulderY + 1);
    ctx.closePath();
    ctx.fill();
  }

  // Besace de marchande.
  if (p.satchel) {
    ctx.strokeStyle = '#6b4526';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - shoulderHalf * 0.8, shoulderY + 1);
    ctx.lineTo(cx + shoulderHalf * 0.9, hipY + 2);
    ctx.stroke();
    const bagX = cx + (backView ? -1 : 1) * shoulderHalf * 0.9 + side * 3;
    ctx.beginPath();
    ctx.rect(bagX - 4.5, hipY - 1, 9, 8);
    strokeFill(ctx, '#8a5a32');
  }

  if (p.apron && !backView) {
    ctx.beginPath();
    ctx.moveTo(cx - shoulderHalf * 0.7, hipY - 4);
    ctx.lineTo(cx + shoulderHalf * 0.7, hipY - 4);
    ctx.lineTo(cx + hemHalf * 0.75, Math.min(hemY + 2, footY - 10));
    ctx.lineTo(cx - hemHalf * 0.75, Math.min(hemY + 2, footY - 10));
    ctx.closePath();
    strokeFill(ctx, p.apron);
  }
  if (p.armor) {
    // Plastron à écailles (proposition visuelle provisoire).
    ctx.save();
    ctx.beginPath();
    ctx.moveTo(cx - shoulderHalf * 0.95, shoulderY + 1);
    ctx.lineTo(cx + shoulderHalf * 0.95, shoulderY + 1);
    ctx.lineTo(cx + shoulderHalf * 0.9, hipY - 3);
    ctx.lineTo(cx - shoulderHalf * 0.9, hipY - 3);
    ctx.closePath();
    ctx.fillStyle = p.armor;
    ctx.fill();
    ctx.clip();
    ctx.strokeStyle = shade(p.armor, -0.35);
    ctx.lineWidth = 0.8;
    for (let y = shoulderY + 4; y < hipY; y += 3.5) {
      for (let x = cx - 12; x < cx + 12; x += 4) {
        ctx.beginPath();
        ctx.arc(x + ((y / 3.5) % 2) * 2, y, 2, 0, Math.PI);
        ctx.stroke();
      }
    }
    ctx.restore();
  }
  if (p.sling && !backView) {
    ctx.strokeStyle = '#efe6d2';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(cx - shoulderHalf * 0.8, shoulderY);
    ctx.lineTo(cx + 3, hipY - 6);
    ctx.stroke();
  }

  // Cape vue de dos.
  if (p.cape && backView) {
    ctx.beginPath();
    ctx.moveTo(cx - 10 * widthK * broad, shoulderY - 1);
    ctx.lineTo(cx + 10 * widthK * broad, shoulderY - 1);
    ctx.lineTo(cx + 13 * widthK * broad, footY - 8);
    ctx.lineTo(cx - 13 * widthK * broad, footY - 8);
    ctx.closePath();
    strokeFill(ctx, p.cape);
  }

  if (backView) {
    drawBackItems(ctx, p, cx, shoulderY, hipY, side, widthK * broad, true);
  }

  // Bras avant.
  if (p.sling && !backView) {
    // Bras replié en écharpe devant le torse.
    ctx.beginPath();
    ctx.ellipse(cx + 1, hipY - 9, 7 * widthK, 4, 0, 0, Math.PI * 2);
    strokeFill(ctx, '#efe6d2');
    drawArm(side >= 0 ? -1 : 1);
  } else if (absFront >= 0.9) {
    drawArm(-1);
    drawArm(1);
  } else {
    drawArm(-farArm);
  }
  if (p.carry && p.carry !== 'bundle') {
    drawCarried(ctx, p.carry, cx, shoulderY, hipY, side, front, backView);
  }
  if (p.cane) {
    const caneX = cx + (side >= 0 ? 1 : -1) * 12 + side * 4;
    ctx.strokeStyle = '#6a4a2a';
    ctx.lineWidth = 2.4;
    ctx.beginPath();
    ctx.moveTo(caneX, hipY + 1);
    ctx.lineTo(caneX + side * 3, footY);
    ctx.stroke();
  }

  // Cou et tête.
  ctx.fillStyle = shade(p.skin, -0.12);
  ctx.fillRect(cx - 2.5, shoulderY - 6, 5, 6);
  const headX = cx + side * 1.2 + lean;
  ctx.beginPath();
  ctx.arc(headX, headY, 9, 0, Math.PI * 2);
  strokeFill(ctx, p.skin);

  // Visage.
  if (!backView) {
    const eyeSpread = 3.6 * absFront;
    const eyeX = headX + side * 4;
    ctx.fillStyle = '#2a1a14';
    if (absFront > 0.3) {
      ellipse(ctx, eyeX - eyeSpread, headY + 1, 1.1, 1.5, '#2a1a14');
      ellipse(ctx, eyeX + eyeSpread, headY + 1, 1.1, 1.5, '#2a1a14');
    } else {
      ellipse(ctx, eyeX + side * 1.5, headY + 1, 1.1, 1.5, '#2a1a14');
    }
    ellipse(ctx, eyeX - eyeSpread - 1, headY + 4, 1.6, 1, rgba('#e07a6a', 0.35));
    ellipse(ctx, eyeX + eyeSpread + 1, headY + 4, 1.6, 1, rgba('#e07a6a', 0.35));
    ctx.strokeStyle = shade(p.skin, -0.45);
    ctx.lineWidth = 0.9;
    ctx.beginPath();
    ctx.moveTo(eyeX - 1.2, headY + 5.2);
    ctx.lineTo(eyeX + 1.2, headY + 5.2);
    ctx.stroke();
  }

  if (p.beard && !backView) {
    ctx.beginPath();
    ctx.moveTo(headX - 6 * absFront + side * 2, headY + 3);
    ctx.quadraticCurveTo(headX + side * 3, headY + 14, headX + 6 * absFront + side * 2, headY + 3);
    ctx.closePath();
    strokeFill(ctx, p.beard);
  }

  // Coiffure.
  if (p.hairStyle !== 'none' && !p.headwear) {
    ctx.beginPath();
    if (backView) {
      ctx.arc(headX, headY, 9.6, 0, Math.PI * 2);
    } else {
      ctx.arc(headX, headY, 9.6, Math.PI * 1.02, Math.PI * 1.98);
      ctx.quadraticCurveTo(headX + 6 + side * 3, headY - 2, headX + 2 + side * 4, headY - 4);
      ctx.quadraticCurveTo(headX - 4 + side * 3, headY - 1, headX - 9.6, headY);
    }
    ctx.closePath();
    strokeFill(ctx, p.hair);
    ctx.fillStyle = rgba('#ffffff', 0.18);
    ctx.beginPath();
    ctx.ellipse(headX - 3 + side * 2, headY - 6, 3.5, 1.5, -0.3, 0, Math.PI * 2);
    ctx.fill();
    if (p.hairStyle === 'bun') {
      ctx.beginPath();
      ctx.arc(headX - side * 6, headY - 7, 4.2, 0, Math.PI * 2);
      strokeFill(ctx, p.hair);
    }
    if (p.hairStyle === 'braid' && backView) {
      drawLimb(ctx, headX, headY + 4, headX + side * 1, headY + 26, 5, shade(p.hair, -0.05));
      ctx.fillStyle = p.topAccent;
      ctx.fillRect(headX - 2.5 + side, headY + 22, 5, 3);
    }
  }

  // Couvre-chef.
  if (p.headwear) {
    const color = p.headwearColor ?? '#8a8f99';
    if (p.headwear === 'helmet') {
      ctx.beginPath();
      ctx.arc(headX, headY - 1, 10, Math.PI, Math.PI * 2);
      ctx.lineTo(headX + 10, headY + 1);
      ctx.lineTo(headX - 10, headY + 1);
      ctx.closePath();
      strokeFill(ctx, color);
      ctx.fillStyle = '#b23a2e';
      ctx.fillRect(headX - 1.5, headY - 15, 3, 6);
      ctx.fillStyle = rgba('#ffffff', 0.35);
      ctx.fillRect(headX - 6, headY - 7, 4, 2);
    } else if (p.headwear === 'turban') {
      ctx.beginPath();
      ctx.ellipse(headX, headY - 5, 10.5, 7, 0, 0, Math.PI * 2);
      strokeFill(ctx, color);
      ctx.strokeStyle = shade(color, -0.2);
      ctx.beginPath();
      ctx.moveTo(headX - 9, headY - 3);
      ctx.quadraticCurveTo(headX, headY - 10, headX + 9, headY - 6);
      ctx.stroke();
    } else {
      ctx.beginPath();
      ctx.moveTo(headX - 11, headY + 12);
      ctx.quadraticCurveTo(headX - 13, headY - 12, headX, headY - 12);
      ctx.quadraticCurveTo(headX + 13, headY - 12, headX + 11, headY + 12);
      if (!backView) {
        ctx.lineTo(headX + 7, headY + 10);
        ctx.quadraticCurveTo(headX + 8, headY - 6, headX, headY - 7);
        ctx.quadraticCurveTo(headX - 8, headY - 6, headX - 7, headY + 10);
      }
      ctx.closePath();
      strokeFill(ctx, color);
    }
  }

  if (p.headwear === 'cap' || p.headwear === 'wrap') {
    const color = p.headwearColor ?? '#8a6a4a';
    ctx.beginPath();
    if (p.headwear === 'cap') {
      ctx.arc(headX, headY - 2, 9.8, Math.PI * 1.05, Math.PI * 1.95);
      ctx.closePath();
    } else {
      ctx.arc(headX, headY - 1, 10.4, Math.PI * 0.95, Math.PI * 2.05);
      ctx.lineTo(headX + 9 - side * 2, headY + 10);
      ctx.lineTo(headX - 9 - side * 2, headY + 10);
      ctx.closePath();
    }
    strokeFill(ctx, color);
    if (p.headwear === 'wrap' && !backView) {
      ctx.beginPath();
      ctx.arc(headX + side * 1.5, headY + 1.5, 7.2, Math.PI * 1.1, Math.PI * 1.9, false);
      ctx.lineTo(headX + side * 1.5 + 6, headY + 8);
      ctx.quadraticCurveTo(headX + side * 1.5, headY + 11, headX + side * 1.5 - 6, headY + 8);
      ctx.closePath();
      ctx.fillStyle = p.skin;
      ctx.fill();
      if (absFront > 0.3) {
        const eyeX = headX + side * 4;
        const spread = 3.6 * absFront;
        ellipse(ctx, eyeX - spread, headY + 1, 1.1, 1.5, '#2a1a14');
        ellipse(ctx, eyeX + spread, headY + 1, 1.1, 1.5, '#2a1a14');
      }
    }
  }
  if (p.bandage) {
    ctx.strokeStyle = '#f0e8d8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.ellipse(headX, headY - 3, 9.6, 4, 0, backView ? 0 : Math.PI, backView ? Math.PI : Math.PI * 2);
    ctx.stroke();
    ctx.fillStyle = 'rgba(150,40,30,0.55)';
    ctx.fillRect(headX + side * 5 - 1.5, headY - 6, 3, 2);
  }

  if (p.spear && backView) {
    drawSpear();
  }
}

/** Ballot porté sur le dos ou bouclier en bandoulière. */
function drawBackItems(ctx: CanvasRenderingContext2D, p: CharacterPalette, cx: number, shoulderY: number, hipY: number, side: number, wk: number, front: boolean): void {
  if (p.carry === 'bundle') {
    ctx.beginPath();
    ctx.ellipse(cx - side * 4, shoulderY + 6, 11 * wk + 3, 12, 0, 0, Math.PI * 2);
    strokeFill(ctx, front ? '#8a5a3a' : shade('#8a5a3a', -0.15));
    ctx.strokeStyle = '#4a2a14';
    ctx.lineWidth = 1.5;
    ctx.beginPath();
    ctx.moveTo(cx - side * 4 - 10, shoulderY + 4);
    ctx.lineTo(cx - side * 4 + 10, shoulderY + 8);
    ctx.stroke();
  }
  if (p.shield) {
    ctx.beginPath();
    ctx.ellipse(cx - side * 6, (shoulderY + hipY) / 2, 9 * wk + 2, 13, 0, 0, Math.PI * 2);
    strokeFill(ctx, p.shield);
    ctx.fillStyle = '#c9a24a';
    ctx.beginPath();
    ctx.arc(cx - side * 6, (shoulderY + hipY) / 2, 3, 0, Math.PI * 2);
    ctx.fill();
  }
}

/** Objet tenu (caisse, sac, panier, jarre). */
function drawCarried(ctx: CanvasRenderingContext2D, kind: NonNullable<CharacterPalette['carry']>, cx: number, shoulderY: number, hipY: number, side: number, front: number, backView: boolean): void {
  if (kind === 'crate') {
    // Caisse portée sur l'épaule.
    const x = cx + (side >= 0 ? 1 : -1) * 6;
    const y = shoulderY - 10;
    ctx.beginPath();
    ctx.rect(x - 9, y - 9, 18, 14);
    strokeFill(ctx, '#a07444');
    ctx.strokeStyle = 'rgba(60,35,15,0.6)';
    ctx.beginPath();
    ctx.moveTo(x - 9, y - 9);
    ctx.lineTo(x + 9, y + 5);
    ctx.stroke();
  } else if (kind === 'sack') {
    const x = cx - (side >= 0 ? 1 : -1) * 7;
    ctx.beginPath();
    ctx.ellipse(x, shoulderY - 4, 10, 8, 0.3, 0, Math.PI * 2);
    strokeFill(ctx, '#b59a6a');
  } else if (kind === 'basket') {
    if (backView) return;
    const x = cx + (side >= 0 ? 1 : -1) * 11;
    ctx.beginPath();
    ctx.ellipse(x, hipY + 2, 8, 6, 0, 0, Math.PI * 2);
    strokeFill(ctx, '#a07a44');
    ctx.fillStyle = '#c9452a';
    ctx.beginPath();
    ctx.arc(x - 2, hipY - 2, 2.5, 0, Math.PI * 2);
    ctx.arc(x + 3, hipY - 1, 2.5, 0, Math.PI * 2);
    ctx.fill();
  } else if (kind === 'jar') {
    const x = cx + side * 1;
    const y = shoulderY - 30 - front;
    ctx.beginPath();
    ctx.ellipse(x, y, 7, 8, 0, 0, Math.PI * 2);
    strokeFill(ctx, '#b8643a');
    ctx.fillRect(x - 3, y - 11, 6, 4);
  }
}

export interface PaintedCharacter {
  canvas: HTMLCanvasElement;
  frames: { name: string; x: number; y: number; width: number; height: number }[];
}

/** Options de génération (V2) : résolution, directions miroir, nombre d'images d'attente. */
export interface CharacterPaintOptions {
  /** Résolution de la texture (2 = héroïne, 1.5 = habitants). */
  textureScale: number;
  /** Ne dessine que s, se, e, ne, n : les directions ouest sont obtenues par symétrie (mémoire ÷ 1,6). */
  mirror: boolean;
  idleFrames: number;
}

/** Directions dessinées quand les directions ouest sont obtenues par symétrie. */
export const MIRROR_SOURCE: Partial<Record<Direction, Direction>> = { sw: 'se', w: 'e', nw: 'ne' };

/**
 * Génère toutes les images d'un personnage : 8 directions (ou 5 avec symétrie) × (attente + marche).
 * Les images sont dessinées à une résolution plus élevée pour rester nettes à fort zoom.
 */
export function paintCharacter(
  palette: CharacterPalette,
  includeWalk: boolean,
  options: CharacterPaintOptions = { textureScale: CHARACTER_TEXTURE_SCALE, mirror: false, idleFrames: IDLE_FRAMES }
): PaintedCharacter {
  const texScale = options.textureScale;
  const scale = texScale * (palette.scale ?? 1);
  const fw = Math.ceil(CHARACTER_FRAME.width * texScale);
  const fh = Math.ceil(CHARACTER_FRAME.height * texScale);
  const directions = options.mirror ? DIRECTIONS.filter((d) => !MIRROR_SOURCE[d]) : [...DIRECTIONS];
  const columns = options.idleFrames + (includeWalk ? WALK_FRAMES : 0);
  const { canvas, ctx } = createCanvas(fw * columns, fh * directions.length);
  const frames: PaintedCharacter['frames'] = [];

  directions.forEach((direction, row) => {
    const angle = FACING_ANGLE[direction];
    const side = Math.sin(angle);
    const front = Math.cos(angle);
    const paint = (col: number, pose: Pose, name: string) => {
      ctx.save();
      ctx.translate(col * fw, row * fh);
      ctx.beginPath();
      ctx.rect(0, 0, fw, fh);
      ctx.clip();
      // Mise à l'échelle autour du point d'appui (les pieds).
      ctx.translate(CHARACTER_FRAME.footX * texScale, CHARACTER_FRAME.footY * texScale);
      ctx.scale(scale, scale);
      ctx.translate(-CHARACTER_FRAME.footX, -CHARACTER_FRAME.footY);
      drawFigure(ctx, palette, pose);
      ctx.restore();
      frames.push({ name, x: col * fw, y: row * fh, width: fw, height: fh });
    };
    for (let i = 0; i < options.idleFrames; i++) {
      const breath = Math.sin((i / options.idleFrames) * Math.PI * 2) * 0.7;
      paint(i, { side, front, phase: Number.NaN, bob: breath }, characterFrameName(direction, 'idle', i));
    }
    if (includeWalk) {
      for (let i = 0; i < WALK_FRAMES; i++) {
        const phase = (i / WALK_FRAMES) * Math.PI * 2;
        const bob = -Math.abs(Math.sin(phase)) * 1.6;
        paint(options.idleFrames + i, { side, front, phase, bob }, characterFrameName(direction, 'walk', i));
      }
    }
  });

  return { canvas, frames };
}
