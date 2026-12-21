import Phaser from 'phaser';
import { DIRECTIONS } from '../core/directions';
import { hashString } from './canvasUtils';
import { ArtRegistry, TextureKeys } from './ArtRegistry';
import { paintBuilding, type PaintedObject } from './buildingArt';
import { paintProp } from './propArt';
import { paintNepharBuilding } from './nepharArchitecture';
import { paintPropV2 } from './propArtV2';
import { paintGroundTileset, type GroundTileset } from './groundArt';
import { IDLE_FRAMES, MIRROR_SOURCE, WALK_FRAMES, characterFrameName, paintCharacter, type CharacterPalette } from './characterArt';
import { CHARACTER_TEXTURE_SCALE } from '../core/config';
import { paintFxTextures, paintLogo, paintMenuPanorama } from './sceneryArt';
import type { ObjectTypeDefinition, PropArt, PropArtV2 } from '../world/types';
import { FLAME_SIZE, FxKeys, paintFxV2 } from './fxArtV2';
import { ANIMAL_IDLE, ANIMAL_WALK, animalFrameName, paintAnimal, type AnimalKind } from './animalArt';

/** Choisit le peintre d'un objet selon son type de dessin. */
export function paintObject(definition: ObjectTypeDefinition, fw: number, fh: number, seed: number): PaintedObject {
  const art = definition.art;
  switch (art.painter) {
    case 'building':
      return paintBuilding(art, fw, fh, seed);
    case 'nephar':
      return paintNepharBuilding(art, fw, fh, seed);
    default:
      return isPropV1(art) ? paintProp(art, fw, fh, seed) : paintPropV2(art as PropArtV2, fw, fh, seed);
  }
}

const V1_PROPS = new Set<string>([
  'cypress', 'olive', 'palm', 'crate', 'barrel', 'sandbags', 'rubble', 'stall', 'fountain', 'lamp', 'cart', 'statue',
  'rampart', 'lowwall', 'barricade', 'planter', 'crater', 'debris', 'banner'
]);

function isPropV1(art: ObjectTypeDefinition['art']): art is PropArt {
  return V1_PROPS.has(art.painter);
}

export interface CharacterDefinition {
  displayName: string;
  walk: boolean;
  palette: CharacterPalette;
  /** V2 : résolution de la texture (par défaut 2). Les habitants utilisent 1,5 pour économiser la mémoire. */
  textureScale?: number;
  /** V2 : directions ouest obtenues par symétrie horizontale. */
  mirror?: boolean;
  /** V2 : nombre d'images de l'animation d'attente (par défaut 4). */
  idleFrames?: number;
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

  /**
   * Génère les textures des objets. `only` limite la génération aux types réellement utilisés par les
   * cartes jouables (économie de mémoire et de temps de démarrage sur mobile).
   */
  buildObjects(catalog: Record<string, ObjectTypeDefinition>, only?: Set<string>): void {
    for (const [type, definition] of Object.entries(catalog)) {
      if (only && !only.has(type)) continue;
      const key = ArtRegistry.objectTextureKey(type);
      const [fw, fh] = definition.footprint;
      if (this.exists(key)) {
        const anchor = definition.anchor ?? [0.5, 1];
        ArtRegistry.setObject(type, { textureKey: key, originX: anchor[0], originY: anchor[1] });
        continue;
      }
      const seed = hashString(type);
      const painted = paintObject(definition, fw, fh, seed);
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
      const options = {
        textureScale: definition.textureScale ?? CHARACTER_TEXTURE_SCALE,
        mirror: definition.mirror === true,
        idleFrames: definition.idleFrames ?? IDLE_FRAMES
      };
      ArtRegistry.setCharacter(id, { textureScale: options.textureScale, mirror: options.mirror });
      if (!this.exists(key)) {
        const painted = paintCharacter(definition.palette, definition.walk, options);
        const texture = this.scene.textures.addCanvas(key, painted.canvas);
        if (texture) {
          for (const frame of painted.frames) {
            texture.add(frame.name, 0, frame.x, frame.y, frame.width, frame.height);
          }
        }
      }
      this.createCharacterAnimations(id, key, definition.walk, options.idleFrames, options.mirror);
    }
  }

  private createCharacterAnimations(id: string, textureKey: string, includeWalk: boolean, idleFrames: number, mirror: boolean): void {
    const anims = this.scene.anims;
    for (const direction of DIRECTIONS) {
      if (mirror && MIRROR_SOURCE[direction]) continue;
      const idleKey = ArtRegistry.characterAnimationKey(id, direction, 'idle');
      if (!anims.exists(idleKey)) {
        anims.create({
          key: idleKey,
          frames: Array.from({ length: idleFrames }, (_, i) => ({ key: textureKey, frame: characterFrameName(direction, 'idle', i) })),
          frameRate: idleFrames <= 2 ? 2 : 3,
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
    const fx = paintFxV2();
    for (const [key, canvas] of Object.entries(fx.canvases)) {
      this.addCanvas(key, canvas);
    }
    if (!this.exists(FxKeys.flame)) {
      const texture = this.scene.textures.addCanvas(FxKeys.flame, fx.flame.canvas);
      if (texture) {
        for (const frame of fx.flame.frames) {
          texture.add(frame.name, 0, frame.x, 0, FLAME_SIZE.width, FLAME_SIZE.height);
        }
      }
    }
    if (!this.scene.anims.exists(FxKeys.flame)) {
      this.scene.anims.create({
        key: FxKeys.flame,
        frames: fx.flame.frames.map((frame) => ({ key: FxKeys.flame, frame: frame.name })),
        frameRate: 12,
        repeat: -1
      });
    }
  }

  /** Animaux (V2) : texture `animal-<espèce>` et animations `animal-<espèce>:idle|walk`. */
  buildAnimals(kinds: Iterable<AnimalKind>): void {
    for (const kind of kinds) {
      const key = `animal-${kind}`;
      if (!this.exists(key)) {
        const painted = paintAnimal(kind);
        const texture = this.scene.textures.addCanvas(key, painted.canvas);
        if (texture) {
          for (const frame of painted.frames) {
            texture.add(frame.name, 0, frame.x, frame.y, frame.width, frame.height);
          }
        }
      }
      const idleKey = `${key}:idle`;
      if (!this.scene.anims.exists(idleKey)) {
        this.scene.anims.create({
          key: idleKey,
          frames: Array.from({ length: ANIMAL_IDLE }, (_, i) => ({ key, frame: animalFrameName('idle', i) })),
          frameRate: 1.5,
          repeat: -1
        });
      }
      const walkKey = `${key}:walk`;
      if (!this.scene.anims.exists(walkKey)) {
        this.scene.anims.create({
          key: walkKey,
          frames: Array.from({ length: ANIMAL_WALK }, (_, i) => ({ key, frame: animalFrameName('walk', i) })),
          frameRate: 9,
          repeat: -1
        });
      }
    }
  }
}
