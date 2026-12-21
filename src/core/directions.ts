/**
 * Huit directions, exprimées dans le repère de l'écran (« s » = vers le bas de l'écran, face à la caméra).
 */
export const DIRECTIONS = ['s', 'se', 'e', 'ne', 'n', 'nw', 'w', 'sw'] as const;

export type Direction = (typeof DIRECTIONS)[number];

/** Angle à l'écran (radians, 0 = vers la droite, sens horaire car l'axe Y descend) de chaque direction. */
const DIRECTION_ANGLES: Record<Direction, number> = {
  e: 0,
  se: Math.PI / 4,
  s: Math.PI / 2,
  sw: (3 * Math.PI) / 4,
  w: Math.PI,
  nw: (-3 * Math.PI) / 4,
  n: -Math.PI / 2,
  ne: -Math.PI / 4
};

const BY_OCTANT: Direction[] = ['e', 'se', 's', 'sw', 'w', 'nw', 'n', 'ne'];

/** Convertit un vecteur écran (non nul) en l'une des huit directions. */
export function directionFromVector(dx: number, dy: number): Direction {
  const angle = Math.atan2(dy, dx);
  const octant = Math.round(angle / (Math.PI / 4));
  return BY_OCTANT[(octant + 8) % 8];
}

export function directionAngle(direction: Direction): number {
  return DIRECTION_ANGLES[direction];
}

export function isDirection(value: unknown): value is Direction {
  return typeof value === 'string' && (DIRECTIONS as readonly string[]).includes(value);
}
