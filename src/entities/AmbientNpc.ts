import type Phaser from 'phaser';
import { directionFromVector, type Direction } from '../core/directions';
import { gridToWorld, type Vec2 } from '../core/iso';
import type { AmbientNpcPlacement, GridRect } from '../world/types';
import { Character } from './Character';

/** Vitesse de marche de base des habitants, en tuiles par seconde. */
const BASE_SPEED = 1.35;

/** Ce dont un habitant a besoin pour se déplacer (fourni par le directeur des PNJ). */
export interface NpcContext {
  isBlocked(x: number, y: number): boolean;
  heightAt(x: number, y: number): number;
  find(id: string): AmbientNpc | undefined;
  random(): number;
}

type State = 'idle' | 'walk' | 'pause' | 'alarm' | 'talk';

/**
 * Habitant de la ville (V2) : marche le long d'un itinéraire, erre dans une zone, travaille à son étal,
 * bavarde avec un voisin ou suit quelqu'un. Il réagit aux explosions (s'arrête, regarde, court s'abriter).
 */
export class AmbientNpc extends Character {
  readonly definition: AmbientNpcPlacement;
  private state: State = 'idle';
  private timer = 0;
  private target: Vec2 = { x: 0, y: 0 };
  private routeIndex = 0;
  private routeStep = 1;
  private speedFactor = 1;
  private alarmUntil = 0;
  private readonly home: Vec2;
  private readonly scratchA: Vec2 = { x: 0, y: 0 };
  private readonly scratchB: Vec2 = { x: 0, y: 0 };
  /** Le PNJ a changé de position depuis le dernier tri de profondeur. */
  dirty = true;

  constructor(scene: Phaser.Scene, definition: AmbientNpcPlacement, random: () => number) {
    super(scene, definition.character, definition.x, definition.y, definition.facing);
    this.definition = definition;
    this.home = { x: definition.x, y: definition.y };
    this.timer = 500 + random() * 2500;
    const behavior = definition.behavior;
    if (behavior.type === 'route') {
      // On commence au point de l'itinéraire le plus proche de la position initiale.
      let best = 0;
      let bestD = Infinity;
      behavior.points.forEach(([x, y], i) => {
        const d = (x - definition.x) ** 2 + (y - definition.y) ** 2;
        if (d < bestD) {
          bestD = d;
          best = i;
        }
      });
      this.routeIndex = best;
      this.state = 'pause';
    }
  }

  get isMobile(): boolean {
    const type = this.definition.behavior.type;
    return type === 'route' || type === 'wander' || type === 'follow';
  }

  get isTalking(): boolean {
    return this.state === 'talk';
  }

  /** Le joueur engage la conversation : le PNJ s'arrête et se tourne vers lui. */
  beginTalk(gx: number, gy: number): void {
    this.state = 'talk';
    this.setMoving(false);
    this.faceTowards(gx, gy);
  }

  endTalk(): void {
    if (this.state === 'talk') {
      this.state = 'pause';
      this.timer = 1200;
    }
  }

  /** Réaction à une explosion. `near` : assez proche pour fuir vers un abri. */
  alarm(now: number, fromX: number, fromY: number, near: boolean, ctx: NpcContext): void {
    if (this.state === 'talk') return;
    const role = this.definition.role;
    this.faceTowards(fromX, fromY);
    const shelter = this.definition.shelter;
    const flees = near && role !== 'soldier' && role !== 'guard' && role !== 'healer';
    if (flees && shelter) {
      this.target.x = shelter[0];
      this.target.y = shelter[1];
      this.speedFactor = 2.1;
      this.state = 'walk';
      this.alarmUntil = now + 4000;
      return;
    }
    this.setMoving(false);
    this.state = 'alarm';
    this.timer = (near ? 1800 : 900) + ctx.random() * 1200;
  }

  faceTowards(gx: number, gy: number): void {
    const self = gridToWorld(this.position.x, this.position.y, this.scratchA);
    const target = gridToWorld(gx, gy, this.scratchB);
    const dx = target.x - self.x;
    const dy = target.y - self.y;
    if (dx * dx + dy * dy > 1) this.setFacing(directionFromVector(dx, dy));
  }

  update(deltaMs: number, now: number, ctx: NpcContext): void {
    const behavior = this.definition.behavior;
    if (this.state === 'talk') return;

    if (behavior.type === 'follow') {
      this.updateFollow(deltaMs, ctx, behavior.leader, behavior.offset);
      return;
    }

    if (this.state === 'walk') {
      this.stepTowards(deltaMs, ctx);
      return;
    }

    this.timer -= deltaMs;
    if (this.timer > 0) return;

    if (this.state === 'alarm' && now < this.alarmUntil) {
      this.timer = 400;
      return;
    }

    switch (behavior.type) {
      case 'route': {
        const points = behavior.points;
        if (this.state === 'pause' || this.state === 'alarm' || this.state === 'idle') {
          let next = this.routeIndex + this.routeStep;
          if (next >= points.length || next < 0) {
            if (behavior.loop) {
              next = (next + points.length) % points.length;
            } else {
              this.routeStep = -this.routeStep;
              next = this.routeIndex + this.routeStep;
            }
          }
          this.routeIndex = Math.max(0, Math.min(points.length - 1, next));
          this.target.x = points[this.routeIndex][0];
          this.target.y = points[this.routeIndex][1];
          this.speedFactor = behavior.speed ?? 1;
          this.state = 'walk';
        }
        break;
      }
      case 'wander': {
        if (this.pickWanderTarget(behavior.rect, ctx)) {
          this.speedFactor = (behavior.speed ?? 1) * (0.8 + ctx.random() * 0.3);
          this.state = 'walk';
        } else {
          this.timer = 600;
        }
        break;
      }
      case 'work':
      case 'idle': {
        const looks: Direction[] = behavior.look ?? [this.definition.facing];
        this.setFacing(looks[Math.floor(ctx.random() * looks.length)]);
        this.state = 'idle';
        const period = behavior.type === 'work' ? behavior.period ?? 2600 : 4200;
        this.timer = period * (0.6 + ctx.random() * 0.9);
        break;
      }
      case 'chat': {
        const other = ctx.find(behavior.with);
        if (other) this.faceTowards(other.position.x, other.position.y);
        this.state = 'idle';
        this.timer = 3000 + ctx.random() * 3000;
        break;
      }
    }
  }

  /** Pause après une étape de trajet. */
  private arrive(ctx: NpcContext): void {
    this.setMoving(false);
    this.state = 'pause';
    this.speedFactor = 1;
    const behavior = this.definition.behavior;
    const pause = 'pause' in behavior && behavior.pause !== undefined ? behavior.pause : 1500;
    this.timer = pause * (0.35 + ctx.random() * 0.9);
  }

  private stepTowards(deltaMs: number, ctx: NpcContext): void {
    const dx = this.target.x - this.position.x;
    const dy = this.target.y - this.position.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    const step = (BASE_SPEED * this.speedFactor * Math.min(deltaMs, 60)) / 1000;
    if (dist <= step) {
      this.position.x = this.target.x;
      this.position.y = this.target.y;
      this.dirty = true;
      this.elevation = ctx.heightAt(this.position.x, this.position.y);
      this.arrive(ctx);
      return;
    }
    this.position.x += (dx / dist) * step;
    this.position.y += (dy / dist) * step;
    this.elevation = ctx.heightAt(this.position.x, this.position.y);
    this.dirty = true;
    // Direction à l'écran : (dx - dy, (dx + dy) / 2).
    this.setFacing(directionFromVector(dx - dy, (dx + dy) * 0.5));
    this.setMoving(true);
  }

  private updateFollow(deltaMs: number, ctx: NpcContext, leaderId: string, offset: [number, number]): void {
    const leader = ctx.find(leaderId);
    if (!leader) return;
    const tx = leader.position.x + offset[0];
    const ty = leader.position.y + offset[1];
    const dx = tx - this.position.x;
    const dy = ty - this.position.y;
    const dist = Math.sqrt(dx * dx + dy * dy);
    if (dist < 0.18) {
      if (this.moving) {
        this.setMoving(false);
        this.setFacing(leader.facing);
      }
      return;
    }
    const speed = BASE_SPEED * Math.min(2.2, 0.75 + dist * 0.8);
    const step = Math.min(dist, (speed * Math.min(deltaMs, 60)) / 1000);
    this.position.x += (dx / dist) * step;
    this.position.y += (dy / dist) * step;
    this.elevation = ctx.heightAt(this.position.x, this.position.y);
    this.dirty = true;
    if (dist > 0.3) {
      this.setFacing(directionFromVector(dx - dy, (dx + dy) * 0.5));
      this.setMoving(true);
    }
  }

  private pickWanderTarget(rect: GridRect, ctx: NpcContext): boolean {
    for (let attempt = 0; attempt < 6; attempt++) {
      const x = rect[0] + ctx.random() * rect[2];
      const y = rect[1] + ctx.random() * rect[3];
      if (ctx.isBlocked(x, y)) continue;
      // Ligne droite libre (échantillonnage grossier).
      let clear = true;
      for (let t = 0.25; t < 1; t += 0.25) {
        if (ctx.isBlocked(this.position.x + (x - this.position.x) * t, this.position.y + (y - this.position.y) * t)) {
          clear = false;
          break;
        }
      }
      if (!clear) continue;
      this.target.x = x;
      this.target.y = y;
      return true;
    }
    // Rien de libre : retour au point de départ.
    this.target.x = this.home.x;
    this.target.y = this.home.y;
    return false;
  }
}
