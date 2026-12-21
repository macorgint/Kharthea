/**
 * Registre des textures d'objets : clé de texture et point d'ancrage (coin supérieur de l'emprise au sol,
 * exprimé en proportion de l'image). Rempli au démarrage par la fabrique de textures.
 */
export interface ObjectArtEntry {
  textureKey: string;
  originX: number;
  originY: number;
}

import type { GroundTileset } from './groundArt';

const objectEntries = new Map<string, ObjectArtEntry>();

/** Paramètres de rendu d'un personnage généré. */
export interface CharacterArtInfo {
  textureScale: number;
  mirror: boolean;
}
const characterInfo = new Map<string, CharacterArtInfo>();
let groundTileset: GroundTileset | null = null;

export const ArtRegistry = {
  setGroundTileset(tileset: GroundTileset): void {
    groundTileset = tileset;
  },
  getGroundTileset(): GroundTileset {
    if (!groundTileset) {
      throw new Error('Le jeu de tuiles du sol n\'a pas été généré');
    }
    return groundTileset;
  },
  setObject(type: string, entry: ObjectArtEntry): void {
    objectEntries.set(type, entry);
  },
  getObject(type: string): ObjectArtEntry | undefined {
    return objectEntries.get(type);
  },
  setCharacter(id: string, info: CharacterArtInfo): void {
    characterInfo.set(id, info);
  },
  getCharacter(id: string): CharacterArtInfo {
    return characterInfo.get(id) ?? { textureScale: 2, mirror: false };
  },
  objectTextureKey(type: string): string {
    return `obj-${type}`;
  },
  characterTextureKey(characterId: string): string {
    return `char-${characterId}`;
  },
  characterAnimationKey(characterId: string, direction: string, animation: string): string {
    return `${characterId}:${direction}:${animation}`;
  }
};

export const TextureKeys = {
  ground: 'ground-tiles',
  menuPanorama: 'menu-panorama',
  logo: 'logo-infinia',
  puff: 'fx-puff',
  spark: 'fx-spark',
  vignette: 'fx-vignette',
  talkBubble: 'ui-talk-bubble',
  targetRing: 'ui-target-ring'
} as const;
