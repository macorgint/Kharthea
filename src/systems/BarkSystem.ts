import type Phaser from 'phaser';
import { DepthLayers, Fonts } from '../core/config';

interface Bubble {
  text: Phaser.GameObjects.Text;
  owner: { sprite: Phaser.GameObjects.Sprite } | null;
  until: number;
}

/**
 * Bulles de paroles courtes au-dessus des habitants (« Place, place ! »). Un petit nombre de textes est
 * réutilisé (pas de création d'objets pendant le jeu).
 */
export class BarkSystem {
  private readonly bubbles: Bubble[] = [];

  constructor(scene: Phaser.Scene, size = 4) {
    for (let i = 0; i < size; i++) {
      const text = scene.add
        .text(0, 0, '', {
          fontFamily: Fonts.ui,
          fontSize: '15px',
          color: '#2a1a10',
          backgroundColor: '#f2e6cbee',
          padding: { x: 8, y: 4 },
          align: 'center',
          wordWrap: { width: 190 },
          resolution: 2
        })
        .setOrigin(0.5, 1)
        .setDepth(DepthLayers.Prompt - 1)
        .setVisible(false);
      this.bubbles.push({ text, owner: null, until: 0 });
    }
  }

  isSpeaking(owner: { sprite: Phaser.GameObjects.Sprite }): boolean {
    return this.bubbles.some((bubble) => bubble.owner === owner);
  }

  say(owner: { sprite: Phaser.GameObjects.Sprite }, line: string, now: number, durationMs = 2600): boolean {
    let bubble = this.bubbles.find((b) => b.owner === owner) ?? this.bubbles.find((b) => b.owner === null);
    if (!bubble) {
      // Toutes les bulles sont prises : on recycle la plus ancienne.
      bubble = this.bubbles.reduce((a, b) => (a.until < b.until ? a : b));
    }
    bubble.owner = owner;
    bubble.until = now + durationMs;
    bubble.text.setText(line).setVisible(true).setAlpha(1);
    this.place(bubble);
    return true;
  }

  update(now: number): void {
    for (const bubble of this.bubbles) {
      if (!bubble.owner) continue;
      if (now > bubble.until || !bubble.owner.sprite.visible) {
        bubble.owner = null;
        bubble.text.setVisible(false);
        continue;
      }
      const remaining = bubble.until - now;
      bubble.text.setAlpha(remaining < 300 ? remaining / 300 : 1);
      this.place(bubble);
    }
  }

  clear(): void {
    for (const bubble of this.bubbles) {
      bubble.owner = null;
      bubble.text.setVisible(false);
    }
  }

  private place(bubble: Bubble): void {
    const sprite = bubble.owner!.sprite;
    const head = sprite.y - sprite.displayHeight * sprite.originY;
    bubble.text.setPosition(sprite.x, head - 46);
  }
}
