import type { MapDefinition, ObjectTypeDefinition } from '../types';
import { MapBuilder } from '../MapBuilder';
import { KARTHEA_WAR_ID, POTTERY_DOOR, POTTERY_ID, SHELTER_DOOR, SHELTER_ID } from './kartheaWar';

/**
 * Intérieurs accessibles depuis le quartier (V2) : un entrepôt devenu abri pour les réfugiés et la
 * boutique d'un potier. Les murs du fond sont dessinés ; le mur de façade est laissé ouvert (convention
 * habituelle de la vue isométrique) et une limite invisible ferme la pièce.
 */
export function buildInteriors(catalog: Record<string, ObjectTypeDefinition>): MapDefinition[] {
  return [buildShelter(catalog), buildPottery(catalog)];
}

function buildShelter(catalog: Record<string, ObjectTypeDefinition>): MapDefinition {
  const b = new MapBuilder(12, 11, catalog, 'O', 0x5e17);
  b.ground([2, 2, 8, 7], 'w');
  b.put('room_shell_8x7', 2, 2);
  b.put('bedroll', 2.4, 2.6).put('bedroll', 3.5, 2.5).put('bedroll_x', 6.6, 2.4).put('bedroll', 2.4, 5.4).put('bedroll_x', 6.8, 7.4);
  b.put('crates_stack', 5.2, 2.3).put('sacks', 8.8, 2.4).put('bundles', 8.8, 3.6).put('jars', 2.4, 7.6).put('shelf_y', 2.3, 4);
  b.put('brazier', 6, 5).put('rug_red', 4, 5.6);
  b.npc({ id: 's_refugee_a', character: 'refugee_c', x: 3.6, y: 4.6, facing: 'se', role: 'refugee', behavior: { type: 'idle', look: ['se', 'e'] } });
  b.npc({ id: 's_child', character: 'child_b', x: 5, y: 7.2, facing: 'ne', role: 'child', behavior: { type: 'wander', rect: [4.6, 6.6, 3, 1.4], pause: 1200 } });
  b.npc({ id: 's_elder', character: 'elder_b', x: 3.4, y: 6.7, facing: 'e', role: 'elder', behavior: { type: 'idle', look: ['e', 'ne'] } });
  b.npc({ id: 's_healer', character: 'healer_a', x: 8.6, y: 6.4, facing: 'w', role: 'healer', behavior: { type: 'route', points: [[8.6, 6.4], [8.6, 4.8], [7.2, 3.9], [4.6, 3.9]], loop: false, pause: 3500, speed: 0.7 } });
  b.npc({ id: 's_refugee_b', character: 'refugee_b', x: 7.4, y: 6.4, facing: 'nw', role: 'refugee', behavior: { type: 'idle', look: ['nw', 'n'] } });
  b.door({ id: 'exit_shelter', x: 6, y: 8.75, label: 'Sortir', target: { map: KARTHEA_WAR_ID, x: SHELTER_DOOR.x + 0.5, y: SHELTER_DOOR.y, facing: 'se' } });
  b.zone('shelter', 'Entrepôt — abri des réfugiés', [2, 2, 8, 7]);
  return b.build({
    id: SHELTER_ID,
    name: 'Entrepôt — abri des réfugiés',
    walkable: [2.3, 2.3, 7.7, 6.75],
    spawn: { x: 6, y: 8.3, facing: 'n' },
    objectives: [{ text: 'Explorer le quartier' }],
    ambience: 'interior',
    backdrop: '#0e0a08'
  });
}

function buildPottery(catalog: Record<string, ObjectTypeDefinition>): MapDefinition {
  const b = new MapBuilder(11, 10, catalog, 'O', 0x9077);
  b.ground([2, 2, 7, 6], 'i');
  b.put('room_shell_7x6', 2, 2);
  b.put('shelf_x', 3, 2.3).put('shelf_x', 5.4, 2.3).put('shelf_y', 2.3, 4.2);
  b.put('pottery_stall', 4, 5).put('jars', 7.6, 2.4).put('jars_blue', 7.6, 3.6).put('kiln', 7, 5.4);
  b.put('rug_blue', 3, 6.2).put('shards', 2.4, 3.2);
  b.npc({ id: 'potter', character: 'artisan_a', x: 5, y: 4.2, facing: 's', role: 'artisan', talk: true, dialogues: [{ if: 'talked_potter', dialogue: 'potter_again' }, { dialogue: 'potter_intro' }], behavior: { type: 'work', look: ['s', 'sw', 'se'] } });
  b.npc({ id: 'potter_client', character: 'civ_a', x: 4.6, y: 6.6, facing: 'ne', role: 'civilian', behavior: { type: 'idle', look: ['ne', 'n'] } });
  b.door({ id: 'exit_pottery', x: 5.5, y: 7.75, label: 'Sortir', target: { map: KARTHEA_WAR_ID, x: POTTERY_DOOR.x + 0.5, y: POTTERY_DOOR.y, facing: 'se' } });
  b.zone('pottery', 'Boutique du potier', [2, 2, 7, 6]);
  return b.build({
    id: POTTERY_ID,
    name: 'Boutique du potier',
    walkable: [2.3, 2.3, 6.7, 5.75],
    spawn: { x: 5.5, y: 7.4, facing: 'n' },
    objectives: [{ text: 'Explorer le quartier' }],
    ambience: 'interior',
    backdrop: '#0e0a08'
  });
}
