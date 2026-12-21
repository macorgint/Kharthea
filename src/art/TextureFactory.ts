import Phaser from 'phaser';
import { DIRECTIONS } from '../core/directions';
import { hashString } from './canvasUtils';
import { ArtRegistry, TextureKeys } from './ArtRegistry';
import { paintBuilding, type PaintedObject } from './buildingArt';
import { paintProp } from './propArt';
import { paintGroundTileset, type GroundTileset } from './groundArt';
import { IDLE_FRAMES, WALK_FRAMES, characterFrameName, paintCharacter, type CharacterPalette } from './characterArt';
import { paintFxTextures, paintLogo, paintMenuPanorama } from './sceneryArt';
import type { ObjectTypeDefinition } from '../world/types';

export interface CharacterDefinition {
  displayName: string;
  walk: boolean;
  palette: CharacterPalette;
}

/**
 * Génère toutes les textures provisoires du jeu et les enregistre dans Phaser.
 *
 * Remplacement par de vraies illustrations : si une texture portant la même clé a déjà été chargée
 * (par exemple dans `BootScene.preload`), elle est conservée et rien n'est généré pour elle.
 */
export class TextureFactory {
  groundTileset: GroundTileset | null = null;

  constructor(private readonly scene: Phaser.Scene) {}

  private exists(key: string): boolean {
    return this.scene.textures.exists(key);
  }

  private addCanvas(key: string, canvas: HTMLCanvasElement): Phaser.Textures.CanvasTexture | null {
    if (this.exists(key)) {
      return null;
    }
    return this.scene.textures.addCanvas(key, canvas);
  }

  buildGround(): GroundTileset {
    const tileset = paintGroundTileset();
    this.addCanvas(TextureKeys.ground, tileset.canvas);
    this.groundTileset = tileset;
    return tileset;
  }

  buildObjects(catalog: Record<string, ObjectTypeDefinition>): void {
    for (const [type, definition] of Object.entries(catalog)) {
      const key = ArtRegistry.objectTextureKey(type);
      const [fw, fh] = definition.footprint;
      if (this.exists(key)) {
        const anchor = definition.anchor ?? [0.5, 1];
        ArtRegistry.setObject(type, { textureKey: key, originX: anchor[0], originY: anchor[1] });
        continue;
      }
      const seed = hashString(type);
      const painted: PaintedObject =
        definition.art.painter === 'building' ? paintBuilding(definition.art, fw, fh, seed) : paintProp(definition.art, fw, fh, seed);
      this.addCanvas(key, painted.canvas);
      ArtRegistry.setObject(type, {
        textureKey: key,
        originX: painted.anchorX / painted.canvas.width,
        originY: painted.anchorY / painted.canvas.height
      });
    }
  }

  buildCharacters(characters: Record<string, CharacterDefinition>): void {
    for (const [id, definition] of Object.entries(characters)) {
      const key = ArtRegistry.characterTextureKey(id);
      if (!this.exists(key)) {
        const painted = paintCharacter(definition.palette, definition.walk);
        const texture = this.scene.textures.addCanvas(key, painted.canvas);
        if (texture) {
          for (const frame of painted.frames) {
            texture.add(frame.name, 0, frame.x, frame.y, frame.width, frame.height);
          }
        }
      }
      this.createCharacterAnimations(id, key, definition.walk);
    }
  }

  private createCharacterAnimations(id: string, textureKey: string, includeWalk: boolean): void {
    const anims = this.scene.anims;
    for (const direction of DIRECTIONS) {
      const idleKey = ArtRegistry.characterAnimationKey(id, direction, 'idle');
      if (!anims.exists(idleKey)) {
        anims.create({
          key: idleKey,
          frames: Array.from({ length: IDLE_FRAMES }, (_, i) => ({ key: textureKey, frame: characterFrameName(direction, 'idle', i) })),
          frameRate: 3,
          repeat: -1
        });
      }
      const walkKey = ArtRegistry.characterAnimationKey(id, direction, 'walk');
      if (includeWalk && !anims.exists(walkKey)) {
        anims.create({
          key: walkKey,
          frames: Array.from({ length: WALK_FRAMES }, (_, i) => ({ key: textureKey, frame: characterFrameName(direction, 'walk', i) })),
          frameRate: 11,
          repeat: -1
        });
      }
    }
  }

  buildMenuArt(): void {
    if (!this.exists(TextureKeys.menuPanorama)) {
      this.addCanvas(TextureKeys.menuPanorama, paintMenuPanorama(1920, 1080));
    }
    if (!this.exists(TextureKeys.logo)) {
      this.addCanvas(TextureKeys.logo, paintLogo(1200));
    }
  }

  buildFx(): void {
    for (const [key, canvas] of Object.entries(paintFxTextures())) {
      this.addCanvas(key, canvas);
    }
  }
}
