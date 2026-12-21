import mapKartheaDistrict from '../data/maps/karthea-district.json';
import objectsJson from '../data/objects.json';
import charactersJson from '../data/characters.json';
import dialoguesKartheaDistrict from '../data/dialogues/karthea-district.json';
import dialoguesKartheaWar from '../data/dialogues/karthea-war.json';
import { CHARACTERS_V2 } from '../data/population';
import { CATALOG_V2 } from './catalogV2';
import { buildKartheaWar, KARTHEA_WAR_ID } from './layouts/kartheaWar';
import { buildInteriors } from './layouts/interiors';
import type { MapDefinition, ObjectTypeDefinition } from './types';
import type { CharacterDefinition } from '../art/TextureFactory';
import type { DialogueDefinition } from '../systems/DialogueSystem';

/**
 * Point d'entrée unique des données du jeu.
 *
 * - V1 : carte, objets, personnages et dialogues en JSON (conservés tels quels).
 * - V2 : catalogue d'objets de Karthéa, habitants et cartes construites en code (`world/layouts/`).
 *
 * Pour ajouter une carte, l'ajouter à `MAPS` ; ses dialogues vont dans `DIALOGUES`.
 */
export const OBJECT_CATALOG: Record<string, ObjectTypeDefinition> = {
  ...(objectsJson as unknown as Record<string, ObjectTypeDefinition>),
  ...CATALOG_V2
};

const kartheaWar = buildKartheaWar(OBJECT_CATALOG);

export const MAPS: Record<string, MapDefinition> = {
  [mapKartheaDistrict.id]: mapKartheaDistrict as unknown as MapDefinition,
  [kartheaWar.id]: kartheaWar
};
for (const interior of buildInteriors(OBJECT_CATALOG)) {
  MAPS[interior.id] = interior;
}

/** V2 : la partie commence dans le quartier en guerre. La carte V1 reste disponible dans `MAPS`. */
export const DEFAULT_MAP_ID = KARTHEA_WAR_ID;

/** Anciennes cartes remplacées : une sauvegarde V1 reprend au point de départ de la V2 (indicateurs conservés). */
export const MAP_MIGRATIONS: Record<string, string> = {
  [mapKartheaDistrict.id]: KARTHEA_WAR_ID
};

export const CHARACTERS: Record<string, CharacterDefinition> = {
  ...(charactersJson as unknown as Record<string, CharacterDefinition>),
  ...CHARACTERS_V2
};

export const DIALOGUES: Record<string, DialogueDefinition> = {
  ...(dialoguesKartheaDistrict as unknown as Record<string, DialogueDefinition>),
  ...(dialoguesKartheaWar as unknown as Record<string, DialogueDefinition>)
};

/** Nom affiché d'un interlocuteur : nom du personnage s'il existe, sinon le texte tel quel. */
export function speakerName(speaker: string): string {
  return CHARACTERS[speaker]?.displayName ?? speaker;
}
