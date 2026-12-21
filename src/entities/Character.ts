import Phaser from 'phaser';
import { gridToWorld, type Vec2 } from '../core/iso';
import type { Direction } from '../core/directions';
import { ArtRegistry } from '../art/ArtRegistry';
import { CHARACTER_FRAME, MIRROR_SOURCE } from '../art/characterArt';
import type { DepthSystem } from '../systems/DepthSystem';

/**
 * Personnage du monde isométrique (héroïne, PNJ, futurs ennemis).
 *
 * La position logique est dans la grille (gx, gy) ; le sprite est placé sur le point d'appui des pieds.
 * L'apparence est entièrement définie par `characterId` : changer de sprite revient à fournir une autre
 * texture et les animations `<id>:<direction>:idle|walk`.
 */
export class Character {
  readonly sprite: Phaser.GameObjects.Sprite;
  readonly position: Vec2;
  facing: Direction;
  protected moving = false;
  private readonly scratch: Vec2 = { x: 0, y: 0 };
  private readonly canWalk: boolean;
  private readonly mirror: boolean;
  /** Décalage vertical (pixels monde) : hauteur d'une terrasse sous les pieds. */
  elevation = 0;

  constructor(
    protected readonly scene: Phaser.Scene,
    readonly characterId: string,
    gx: number,
    gy: number,
    facing: Direction
  ) {
    this.position = { x: gx, y: gy };
    this.facing = facing;
    const textureKey = ArtRegistry.characterTextureKey(characterId);
    this.sprite = scene.add.sprite(0, 0, textureKey);
    this.sprite.setOrigin(CHARACTER_FRAME.footX / CHARACTER_FRAME.width, CHARACTER_FRAME.footY / CHARACTER_FRAME.height);
    const info = ArtRegistry.getCharacter(characterId);
    this.mirror = info.mirror;
    this.sprite.setScale(1 / info.textureScale);
    this.canWalk = scene.anims.exists(ArtRegistry.characterAnimationKey(characterId, 's', 'walk'));
    this.syncSprite();
    this.playAnimation();
  }

  setGridPosition(gx: number, gy: number): void {
    this.position.x = gx;
    this.position.y = gy;
    this.syncSprite();
  }

  setFacing(direction: Direction): void {
    if (direction !== this.facing) {
      this.facing = direction;
      this.playAnimation();
    }
  }

  setMoving(moving: boolean): void {
    if (moving !== this.moving) {
      this.moving = moving;
      this.playAnimation();
    }
  }

  /** Met à jour la position affichée et la profondeur de tri. */
  syncSprite(depthSystem?: DepthSystem): void {
    const world = gridToWorld(this.position.x, this.position.y, this.scratch);
    world.y -= this.elevation;
    this.sprite.setPosition(world.x, world.y);
    if (depthSystem) {
      const halfWidth = this.sprite.displayWidth * 0.3;
      const top = world.y - this.sprite.displayHeight * this.sprite.originY;
      this.sprite.setDepth(depthSystem.depthFor(this.position.x, this.position.y, world.x - halfWidth, top, world.x + halfWidth, world.y));
    } else {
      this.sprite.setDepth(this.position.x + this.position.y);
    }
  }

  protected playAnimation(): void {
    const animation = this.moving && this.canWalk ? 'walk' : 'idle';
    const source = this.mirror ? MIRROR_SOURCE[this.facing] : undefined;
    this.sprite.setFlipX(source !== undefined);
    const key = ArtRegistry.characterAnimationKey(this.characterId, source ?? this.facing, animation);
    if (this.sprite.anims.currentAnim?.key !== key) {
      // On conserve la progression de l'animation lors d'un simple changement de direction.
      const progress = this.sprite.anims.isPlaying ? this.sprite.anims.getProgress() : 0;
      this.sprite.play(key);
      if (progress > 0 && this.sprite.anims.currentAnim) {
        this.sprite.anims.setProgress(progress);
      }
    }
  }

  destroy(): void {
    this.sprite.destroy();
  }
}
