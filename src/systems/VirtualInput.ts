/**
 * État des commandes tactiles, écrit par la scène d'interface et lu par la scène du monde.
 * Les valeurs sont dans le repère de l'écran : x vers la droite, y vers le bas, longueur ≤ 1.
 */
export class VirtualInput {
  moveX = 0;
  moveY = 0;

  setMove(x: number, y: number): void {
    this.moveX = x;
    this.moveY = y;
  }

  clear(): void {
    this.moveX = 0;
    this.moveY = 0;
  }
}
