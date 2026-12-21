import mapKartheaDistrict from '../data/maps/karthea-district.json';
import objectsJson from '../data/objects.json';
import charactersJson from '../data/characters.json';
import dialoguesKartheaDistrict from '../data/dialogues/karthea-district.json';
import type { MapDefinition, ObjectTypeDefinition } from './types';
import type { CharacterDefinition } from '../art/TextureFactory';
import type { DialogueDefinition } from '../systems/DialogueSystem';

/**
 * Point d'entrée unique des données du jeu (JSON). Pour ajouter une carte, importer son fichier ici et
 * l'ajouter à `MAPS` ; ses dialogues vont dans `DIALOGUES`.
 */
export const MAPS: Record<string, MapDefinition> = {
  [mapKartheaDistrict.id]: mapKartheaDistrict as unknown as MapDefinition
};

export const DEFAULT_MAP_ID = mapKartheaDistrict.id;

export const OBJECT_CATALOG = objectsJson as unknown as Record<string, ObjectTypeDefinition>;

export const CHARACTERS = charactersJson as unknown as Record<string, CharacterDefinition>;

export const DIALOGUES: Record<string, DialogueDefinition> = {
  ...(dialoguesKartheaDistrict as unknown as Record<string, DialogueDefinition>)
};

/** Nom affiché d'un interlocuteur : nom du personnage s'il existe, sinon le texte tel quel. */
export function speakerName(speaker: string): string {
  return CHARACTERS[speaker]?.displayName ?? speaker;
}
