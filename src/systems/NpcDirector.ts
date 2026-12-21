import type Phaser from 'phaser';
import { GameplayConfig } from '../core/config';
import { createRng } from '../art/canvasUtils';
import { AmbientNpc, type NpcContext } from '../entities/AmbientNpc';
import { Animal } from '../entities/Animal';
import { Convoy } from '../entities/Convoy';
import { BARKS, BLAST_BARKS } from '../data/barks';
import type { CollisionSystem } from './CollisionSystem';
import type { DepthSystem } from './DepthSystem';
import type { BarkSystem } from './BarkSystem';
import type { ElevationMap } from '../world/ElevationMap';
import type { MapDefinition } from '../world/types';

/** Au-delà de cette distance (tuiles), les habitants ne sont ni mis à jour ni affichés. */
const ACTIVE_RADIUS = 17;

/**
 * Fait vivre le quartier : habitants, animaux et convoi.
 *
 * Seuls les personnages proches de l'héroïne sont mis à jour (le reste est figé et masqué), et la
 * profondeur n'est recalculée que pour ceux qui ont bougé.
 */
export class NpcDirector {
  readonly npcs: AmbientNpc[] = [];
  readonly animals: Animal[] = [];
  readonly convoys: Convoy[] = [];
  private readonly byId = new Map<string, AmbientNpc>();
  private readonly random = createRng(0x9a11);
  private readonly ctx: NpcContext;
  private barkTimer = 3000;
  private visibilityTimer = 0;

  constructor(
    scene: Phaser.Scene,
    map: MapDefinition,
    collisions: CollisionSystem,
    elevation: ElevationMap,
    private readonly depth: DepthSystem,
    private readonly barks: BarkSystem
  ) {
    this.ctx = {
      isBlocked: (x, y) => collisions.isBlocked(x, y, GameplayConfig.characterRadius * 0.9),
      heightAt: (x, y) => elevation.heightAt(x, y),
      find: (id) => this.byId.get(id),
      random: this.random
    };
    for (const definition of map.ambient ?? []) {
      const npc = new AmbientNpc(scene, definition, this.random);
      npc.elevation = elevation.heightAt(definition.x, definition.y);
      npc.syncSprite(depth);
      npc.dirty = false;
      this.npcs.push(npc);
      this.byId.set(definition.id, npc);
      // Les habitants immobiles bloquent le passage comme un petit obstacle.
      if (!npc.isMobile) {
        const r = 0.2;
        collisions.addBox(definition.x - r, definition.y - r, definition.x + r, definition.y + r);
      }
    }
    for (const definition of map.animals ?? []) {
      const animal = new Animal(scene, definition, this.random);
      animal.sync(depth);
      this.animals.push(animal);
    }
    for (const definition of map.convoys ?? []) {
      const convoy = new Convoy(scene, definition);
      convoy.sync(depth);
      this.convoys.push(convoy);
    }
  }

  update(deltaMs: number, now: number, playerX: number, playerY: number): void {
    const r2 = ACTIVE_RADIUS * ACTIVE_RADIUS;
    this.visibilityTimer -= deltaMs;
    const refreshVisibility = this.visibilityTimer <= 0;
    if (refreshVisibility) this.visibilityTimer = 200;

    for (let i = 0; i < this.npcs.length; i++) {
      const npc = this.npcs[i];
      const dx = npc.position.x - playerX;
      const dy = npc.position.y - playerY;
      const near = dx * dx + dy * dy < r2;
      if (refreshVisibility && npc.sprite.visible !== near) {
        npc.sprite.setVisible(near);
        if (near) npc.sprite.anims.resume();
        else npc.sprite.anims.pause();
      }
      if (!near) continue;
      npc.update(deltaMs, now, this.ctx);
      if (npc.dirty) {
        npc.syncSprite(this.depth);
        npc.dirty = false;
      }
    }
    for (let i = 0; i < this.animals.length; i++) {
      const animal = this.animals[i];
      const dx = animal.position.x - playerX;
      const dy = animal.position.y - playerY;
      const near = dx * dx + dy * dy < r2;
      if (refreshVisibility && animal.sprite.visible !== near) animal.sprite.setVisible(near);
      if (!near) continue;
      animal.update(deltaMs);
      if (animal.dirty) animal.sync(this.depth);
    }
    for (const convoy of this.convoys) {
      // Le convoi avance toujours (il traverse le quartier), mais n'est affiché que s'il est proche.
      convoy.update(deltaMs, now);
      const dx = convoy.position.x - playerX;
      const dy = convoy.position.y - playerY;
      const near = dx * dx + dy * dy < r2;
      if (refreshVisibility) convoy.setVisible(near);
      if (near) convoy.sync(this.depth);
    }

    this.barkTimer -= deltaMs;
    if (this.barkTimer <= 0) {
      this.barkTimer = 2600 + this.random() * 3800;
      this.ambientBark(now, playerX, playerY);
    }
  }

  /** Une réplique au hasard d'un habitant visible proche de l'héroïne. */
  private ambientBark(now: number, px: number, py: number): void {
    const candidates: AmbientNpc[] = [];
    for (const npc of this.npcs) {
      if (!npc.sprite.visible || npc.isTalking || this.barks.isSpeaking(npc)) continue;
      const d2 = (npc.position.x - px) ** 2 + (npc.position.y - py) ** 2;
      if (d2 < 64 && d2 > 0.8) candidates.push(npc);
    }
    if (candidates.length === 0) return;
    const npc = candidates[Math.floor(this.random() * candidates.length)];
    const lines = BARKS[npc.definition.role];
    this.barks.say(npc, lines[Math.floor(this.random() * lines.length)], now);
  }

  /** Explosion : les habitants proches réagissent, les animaux détalent, le convoi s'arrête. */
  onBlast(now: number, x: number, y: number, intensity: number, px: number, py: number): void {
    let barked = 0;
    for (const npc of this.npcs) {
      if (!npc.sprite.visible) continue;
      // Les tirs lointains ne font réagir qu'une partie des passants.
      if (intensity < 0.5 && this.random() > 0.35) continue;
      const d = Math.hypot(npc.position.x - x, npc.position.y - y);
      const near = d < 18 && intensity > 0.6;
      npc.alarm(now, x, y, near, this.ctx);
      const dp = (npc.position.x - px) ** 2 + (npc.position.y - py) ** 2;
      if (barked < 2 && dp < 80 && this.random() < 0.6) {
        const lines = BLAST_BARKS[npc.definition.role];
        this.barks.say(npc, lines[Math.floor(this.random() * lines.length)], now + 250 * barked, 2200);
        barked++;
      }
    }
    for (const animal of this.animals) {
      if (animal.sprite.visible && intensity > 0.4) animal.startle();
    }
    for (const convoy of this.convoys) convoy.holdUntil = now + 1500 + intensity * 2000;
  }

  find(id: string): AmbientNpc | undefined {
    return this.byId.get(id);
  }
}
