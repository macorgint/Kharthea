import type { MapDefinition, ObjectTypeDefinition } from '../types';
import { MapBuilder } from '../MapBuilder';

export const KARTHEA_WAR_ID = 'karthea-war-district';
export const SHELTER_ID = 'karthea-refugee-shelter';
export const POTTERY_ID = 'karthea-pottery';

/** Porte de l'abri (entrepôt) et de la boutique du potier, côté rue. */
export const SHELTER_DOOR = { x: 34.45, y: 39.5 };
export const POTTERY_DOOR = { x: 17.55, y: 48 };

/**
 * Quartier de Karthéa en guerre (V2) — carte construite en code.
 *
 * Plan (coordonnées de grille ; le haut de l'écran est au nord, d'où viennent les tirs) :
 * - Quartier bombardé : x 3–21, y 3–19 (ruines, incendies, périmètre interdit).
 * - Grand bâtiment public et infirmerie : x 21–37, y 3–19.
 * - Zone militaire : x 37–53, y 3–19 (caserne, dépôt, tentes, tour de guet).
 * - Avenue : y 19–21 (relie tout le nord du quartier).
 * - Petit marché couvert : x 3–18, y 21–36.
 * - Place centrale : x 21–36, y 21–36 (monument sur une plateforme surélevée).
 * - Rue des Marchands : x 36–53, y 24–27.
 * - Quartier résidentiel : x 36–53, y 27–53 et ruelles des artisans x 3–36, y 36–53.
 *
 * Toutes les architectures, uniformes et affiches sont PROVISOIRES (voir README, « Décisions provisoires »).
 */
export function buildKartheaWar(catalog: Record<string, ObjectTypeDefinition>): MapDefinition {
  const b = new MapBuilder(56, 56, catalog, 'R', 0x4b41);

  // ——————————————————————————— Sols ———————————————————————————
  b.ground([3, 3, 50, 50], 'c');
  // Quartier bombardé : gravats et brûlures.
  b.ground([3, 3, 18, 16], 'x');
  // Abords du grand bâtiment et de l'infirmerie.
  b.ground([21, 3, 16, 16], 'f');
  // Zone militaire : terre battue.
  b.ground([37, 3, 16, 16], 'p');
  // Avenue.
  b.ground([3, 19, 50, 2], 'c');
  // Marché couvert.
  b.ground([3, 21, 15, 15], 'm');
  // Rue du marché (nord-sud).
  b.ground([18, 21, 3, 32], 'c');
  // Place centrale et anneau de mosaïque autour du monument.
  b.ground([21, 21, 15, 15], 'f');
  b.ground([25, 25, 8, 8], 'o');
  // Rue des Marchands.
  b.ground([36, 21, 17, 6], 'c');
  // Quartier résidentiel : ruelles étroites et cours en terre battue.
  b.ground([36, 27, 17, 26], 'a');
  b.ground([38, 35, 7, 6], 'p');
  b.ground([46, 36, 7, 5], 'p');
  b.ground([21, 36, 15, 2], 'c');
  b.ground([3, 36, 15, 2], 'c');
  b.ground([21, 38, 15, 15], 'a');
  b.ground([3, 38, 15, 15], 'a');
  b.ground([23, 41, 6, 3], 'p');

  // ——————————————————————————— Zones ———————————————————————————
  b.zone('bombed', 'Quartier bombardé', [3, 3, 18, 16]);
  b.zone('military', 'Zone militaire', [37, 3, 16, 16]);
  b.zone('hall', 'Abords du grand bâtiment', [21, 3, 16, 16]);
  b.zone('market', 'Petit marché couvert', [3, 21, 15, 15]);
  b.zone('plaza', 'Place centrale', [21, 21, 15, 15]);
  b.zone('merchants', 'Rue des Marchands', [36, 21, 17, 6]);
  b.zone('residential', 'Quartier résidentiel', [36, 27, 17, 26]);
  b.zone('artisans', 'Ruelles des artisans', [3, 36, 33, 17]);

  // Rues à garder libres (aucune dispersion ne s'y pose).
  b.reserve([3, 19, 50, 2]); // avenue
  b.reserve([18, 21, 3, 32]); // rue du marché
  b.reserve([36, 24, 17, 3]); // rue des Marchands
  b.reserve([36, 27, 2, 26]); // ruelle est
  b.reserve([21, 36, 15, 2]); // ruelle sud de la place
  b.reserve([3, 36, 15, 2]);

  // ——————————————————— Horizon (hors zone praticable) ———————————————————
  b.fillerRow(['b_house_dmg1', 'b_tall_dmg2', 'b_ruin_b', 'b_house_c', 'b_tower_dmg', 'b_ruin_a'], 0, 21, 3, 'x');
  b.fillerRow(['b_house_c', 'b_house_f', 'b_tower', 'b_house_a', 'b_house_e'], 21, 37, 3, 'x');
  b.fillerRow(['b_house_dmg1', 'b_house_c', 'b_tower_dmg', 'b_house_e'], 37, 56, 3, 'x');
  b.fillerRow(['b_house_e', 'b_house_a', 'b_house_b', 'b_tower', 'b_house_f', 'b_house_dmg1'], 3, 53, 3, 'y');
  b.fillerRow(['b_house_b', 'b_house_c', 'b_house_f', 'b_house_e'], 3, 53, 56, 'y');

  // ——————————————————————— Quartier bombardé ———————————————————————
  b.put('b_tall_dmg2', 3, 4).put('b_ruin_a', 7, 3).put('b_tower_dmg', 11, 4).put('b_ruin_c', 14, 3).put('b_house_dmg2', 17, 3);
  b.put('ruin_corner', 4, 7).put('b_ruin_b', 9, 7).put('fire_ruin', 14, 7).put('rubble_pile', 17, 7);
  b.put('broken_column', 4, 11).put('beams', 7, 11).put('fire_ruin', 10, 10).put('ruin_wall_x', 13, 10).put('rubble_small', 17, 10);
  b.put('scorch', 6, 9).put('scorch', 12, 5).put('scorch_small', 16, 9).put('crater', 8, 13).put('shards', 5, 13).put('debris', 15, 13);
  b.put('scorch', 3, 16).put('scorch_small', 9, 18).put('scorch', 16, 16).put('cart_burnt', 17, 12).put('rubble_small', 3, 9).put('statue_broken', 19, 9);
  // Périmètre interdit : cordes et panneaux (le cœur du quartier est inaccessible).
  b.put('rope_barrier_x', 3, 14).put('rope_barrier_x', 7, 14).put('warning_sign', 11, 14).put('rope_barrier_x', 12, 14).put('rope_barrier_x', 16, 14);
  b.put('debris_barricade_y', 20, 4).put('rope_barrier_y', 20, 8).put('rope_barrier_y', 20, 12);
  // Bande encore accessible (fouilles, sauveteurs).
  b.put('rubble_pile', 4, 15).put('beams', 9, 16).put('scorch_small', 13, 16).put('rubble_small', 15, 16).put('crates_stack', 18, 15).put('stretcher', 6, 17);
  b.put('warning_sign', 19, 14);
  b.smoke.push({ x: 15, y: 8 }, { x: 11, y: 11 }, { x: 8, y: 5 }, { x: 18, y: 5 });

  // ——————————————— Grand bâtiment public et infirmerie ———————————————
  b.put('b_tower', 21, 4).put('b_house_c', 21, 7).put('b_house_f', 21, 10);
  b.put('b_public_hall', 24, 13);
  b.put('cypress_young', 22, 12.6).put('cypress_young', 22.6, 14.6).put('cypress_young', 31.2, 17.2);
  b.put('poster_wall', 21, 16.5).put('bench', 26, 9);
  b.put('b_infirmary', 32, 15);
  b.put('med_tent', 32, 9).put('cots', 33, 10).put('stretcher', 33, 12).put('cots_y', 36, 4).put('crates_stack', 32, 6);
  b.put('jars', 35, 6).put('table', 34, 7);
  b.put('planter_big', 25, 5).put('olive', 29, 5).put('bench', 27, 7);

  // ——————————————————————— Zone militaire ———————————————————————
  b.put('b_granary', 38, 3).put('b_barracks', 38, 9);
  b.put('watchtower', 50, 3).put('sandbag_wall_x', 44, 3).put('sandbag_wall_x', 47, 3);
  b.put('tent', 44, 4).put('tent_y', 51, 7).put('tent', 47, 15);
  b.put('supply_stack', 48, 5).put('crystal_crate', 43, 7).put('crates_wide', 47, 10).put('crates_stack', 49, 10);
  b.put('wagon', 46, 12).put('spear_rack', 40, 14).put('brazier', 50, 13).put('hay', 52, 12);
  b.put('sandbag_wall_y', 37, 13).put('barrels', 42.6, 15.4).put('sacks', 38.4, 16.2);
  b.put('checkpoint_x', 39, 18).put('sandbags_x', 46, 18).put('checkpoint_x', 49, 18);
  b.put('banner_pole', 43, 17).put('banner_pole', 48, 17);

  // ——————————————————————— Avenue ———————————————————————
  b.put('arch_y', 20.5, 18.6);
  b.put('scorch_small', 12, 19).put('debris', 27, 20).put('puddle', 41, 19);

  // ——————————————————— Petit marché couvert ———————————————————
  b.put('market_canopy', 4, 22).put('market_canopy_b', 11, 22).put('market_canopy_b', 4, 29).put('market_canopy', 11, 29);
  b.put('spice_stall', 4, 22).put('spice_stall_b', 7, 22).put('jars', 9, 22).put('sacks', 4, 24.6);
  b.put('produce_stall', 11, 22).put('cloth_stall', 13, 24.4).put('bundles', 15, 22).put('crates_stack', 16, 25);
  b.put('pottery_stall', 4, 29).put('jars_blue', 6, 29).put('spice_sacks', 8, 29).put('produce_stall', 6, 32);
  b.put('cloth_stall', 11, 29).put('spice_stall', 13, 31.6).put('sacks', 15, 29).put('bundles', 11, 32);
  b.put('rug_red', 8, 26).put('rug_blue', 14, 33).put('trough', 3, 34).put('handcart', 12, 34.2);
  b.put('arch_y', 17.5, 27).put('lantern_line_x', 4, 27).put('lantern_line_x', 11, 27);
  b.put('fig', 16, 33);
  b.put('crates_stack', 3, 27).put('barrels', 17, 21).put('hay', 3, 32);

  // ——————————————————————— Place centrale ———————————————————————
  b.terrace(
    [26, 26, 6, 6],
    [
      { rect: [28, 32, 2, 1], dir: 'y-' },
      { rect: [32, 28, 1, 2], dir: 'x-' },
      { rect: [28, 25, 2, 1], dir: 'y+' },
      { rect: [25, 28, 1, 2], dir: 'x+' }
    ]
  );
  b.put('monument', 27, 27, { z: 40 });
  b.reserve([25, 25, 8, 8]);
  b.put('cypress_young', 23, 23).put('cypress_young', 34, 23).put('cypress_young', 23, 34).put('cypress_young', 34, 34);
  b.put('bench', 29, 22).put('bench', 22, 29).put('planter_big', 33, 21).put('planter', 21, 21);
  b.put('well', 21, 31);
  // Réfugiés installés sur la place (contraste vie quotidienne / guerre).
  b.put('bedroll', 24, 31).put('bedroll_x', 22, 33).put('bundles', 25, 33).put('sacks', 22, 35).put('brazier', 24, 35);
  b.put('rug_red', 32, 34).put('jars', 34, 31).put('crates_stack', 31, 33.8);
  b.put('noticeboard', 30, 21).put('lantern_line_y', 35, 26);

  // ——————————————————————— Rue des Marchands ———————————————————————
  b.put('arch_y', 36, 23.5);
  b.put('b_shop_spice', 37, 21).put('b_shop_cloth', 41, 21).put('b_arcade_hall', 44, 21).put('b_house_dmg1', 50, 21);
  b.put('spice_stall', 38, 27).put('jars', 40, 27).put('produce_stall', 41, 27).put('pottery_stall', 44, 27);
  b.put('cloth_stall', 47, 27).put('handcart', 50, 27).put('sacks', 52, 27);
  b.put('pennants_x', 38, 25).put('lantern_line_x', 44, 25).put('pennants_x', 48, 25);
  b.put('passage_y', 52, 24);
  b.put('scorch_small', 51, 24.5).put('shards', 49, 26);

  // ——————————————————— Quartier résidentiel ———————————————————
  // Bloc nord (façades sur la ruelle y 31–33).
  b.put('b_house_a', 38, 28).put('b_house_b', 41, 28).put('b_house_e', 43, 28).put('b_house_dmg1', 46, 28).put('b_house_f', 49, 29).put('b_tower', 51, 29);
  b.reserve([36, 31, 17, 2]);
  b.put('cloth_line_x', 39, 31).put('cloth_line_x', 47, 31).put('planter', 42, 31).put('jars_blue', 48, 31.2);
  // Cour avec terrasse.
  b.put('b_house_c', 38, 33).put('b_house_f', 41, 33).put('b_tower', 43, 33);
  b.terrace([39, 35, 4, 3], [{ rect: [43, 36, 1, 2], dir: 'x-' }, { rect: [40, 38, 2, 1], dir: 'y-' }]);
  b.reserve([39, 35, 4, 3]);
  b.put('jars', 39, 35, { z: 40, occupy: false }).put('planter', 42, 35, { z: 40, occupy: false });
  b.put('fig', 43, 38).put('well', 38, 39).put('cloth_line_y', 44, 35);
  b.reserve([45, 33, 1, 20]); // venelle nord-sud
  b.put('passage_y', 45, 41);
  // Bloc est.
  b.put('b_house_dmg2', 46, 33).put('b_house_e', 49, 33);
  b.put('cloth_line_x', 47, 36).put('hay', 46, 39).put('trough', 49, 39).put('vine_pergola', 50, 37).put('crates_stack', 52, 40);
  b.reserve([38, 41, 15, 2]);
  // Bloc sud.
  b.put('b_house_d', 38, 43).put('b_house_a', 42, 44).put('b_house_b', 46, 43).put('b_house_c', 48, 43).put('b_house_b', 51, 43);
  b.reserve([38, 47, 15, 2]);
  b.put('cloth_line_x', 39, 47).put('lantern_line_x', 47, 47).put('planter', 41, 48.3);
  b.put('b_house_a', 38, 49).put('b_house_e', 42, 49).put('b_tower', 46, 50).put('b_house_c', 48, 50).put('b_house_f', 51, 50);
  b.put('bench', 40, 40.4).put('puddle', 44, 42);

  // ——————————————————— Ruelles des artisans ———————————————————
  b.put('b_workshop', 22, 38).put('b_shop_right', 26, 38);
  b.put('kiln', 23, 41).put('anvil', 26, 42).put('crates_stack', 27, 41).put('loom', 22, 43.5).put('beams', 25, 44);
  b.put('b_granary', 29, 37.5);
  b.put('tent_y', 34, 43).put('bedroll', 35, 38.6).put('bedroll_x', 34, 42).put('bundles', 35, 41.8).put('brazier', 34, 46);
  b.put('b_house_a', 22, 46).put('b_house_c', 25, 46).put('b_house_dmg1', 28, 46).put('b_house_b', 31, 46);
  b.reserve([21, 49, 15, 2]);
  b.put('cloth_line_x', 22, 49).put('cloth_line_x', 28, 49);
  b.put('b_house_e', 21, 51).put('b_house_f', 24, 51).put('b_house_c', 26, 51).put('b_tower', 29, 51).put('b_house_f', 31, 51).put('b_house_b', 33, 51);
  // Côté ouest : boutiques tournées vers la rue du marché.
  b.put('b_shop_corner', 14, 38).put('b_shop_right', 14, 42).put('b_shop_pottery', 14, 46).put('b_house_f', 15, 50);
  b.put('b_house_e', 4, 38).put('b_house_f', 7, 38).put('b_house_a', 9, 38).put('b_house_b', 12, 38).put('b_house_a', 4, 44).put('b_house_dmg2', 8, 43).put('b_house_b', 11, 44);
  b.reserve([3, 41, 11, 2]).reserve([3, 47, 11, 2]);
  b.put('b_house_c', 4, 49).put('b_house_a', 7, 50).put('b_house_f', 10, 50).put('b_tower', 12, 51);
  b.put('cloth_line_x', 5, 41).put('cloth_line_x', 9, 47);

  // ——————————————————— Dispersion de petits décors ———————————————————
  b.scatter(['rubble_small', 'debris', 'shards', 'scorch_small'], [3, 15, 18, 4], 4);
  b.scatter(['jars', 'sacks', 'crates_stack', 'planter'], [38, 35, 7, 6], 3);
  b.scatter(['puddle', 'debris', 'shards'], [21, 21, 15, 15], 3);
  b.scatter(['crates_stack', 'barrels', 'sacks'], [37, 13, 16, 5], 3);

  // ——————————————————— Interactions ———————————————————
  b.door({ id: 'door_shelter', x: SHELTER_DOOR.x, y: SHELTER_DOOR.y, label: 'Entrer', target: { map: SHELTER_ID, x: 6, y: 8.3, facing: 'n' } });
  b.door({ id: 'door_pottery', x: POTTERY_DOOR.x, y: POTTERY_DOOR.y, label: 'Entrer', target: { map: POTTERY_ID, x: 5.5, y: 7.4, facing: 'n' } });
  b.inspect('poster_hall', 22.5, 17.6, 'Lire', 'inspect_poster');
  b.inspect('noticeboard_plaza', 31, 22.3, 'Lire', 'inspect_noticeboard');
  b.inspect('warning_bombed', 11.5, 15.4, 'Examiner', 'inspect_forbidden');
  b.inspect('monument', 31.45, 29, 'Examiner', 'inspect_monument', 1.3);
  b.inspect('crystal_crate', 43.5, 8.6, 'Examiner', 'inspect_crystal_crate', 1.3);
  b.inspect('well_plaza', 22, 31, 'Examiner', 'inspect_well');
  b.inspect('kiln', 24, 43.2, 'Examiner', 'inspect_kiln');

  // Le murmure de la V1 : devant les portes closes du grand bâtiment.
  b.triggers.push({ id: 'whisper_hall', rect: [26.5, 18.6, 3, 1.2], dialogue: 'voice_whisper_1', if: '!heard_voice_1' });

  // ——————————————— Personnages nommés de la V1 ———————————————
  b.npcs.push(
    { id: 'spice_merchant', character: 'npc_spice_merchant', name: "Marchande d'épices", x: 39, y: 24.6, facing: 's', dialogues: [{ if: 'talked_merchant', dialogue: 'merchant_again' }, { dialogue: 'merchant_intro' }] },
    { id: 'city_guard', character: 'npc_guard', name: 'Garde de Karthéa', x: 11.5, y: 16.6, facing: 's', dialogues: [{ if: 'talked_guard', dialogue: 'guard_again' }, { dialogue: 'guard_intro' }] },
    { id: 'elder', character: 'npc_elder', name: 'Vieil artisan', x: 24.5, y: 18.8, facing: 'se', dialogues: [{ if: 'talked_elder', dialogue: 'elder_again' }, { dialogue: 'elder_intro' }] }
  );

  populate(b);

  return b.build({
    id: KARTHEA_WAR_ID,
    name: 'Karthéa — quartier des marchands',
    walkable: [3, 3, 50, 50],
    spawn: { x: 40.5, y: 25.6, facing: 'sw' },
    objectives: [
      { if: '!talked_merchant', text: "Saluer la marchande d'épices, rue des Marchands" },
      { if: '!heard_voice_1', text: 'Explorer le quartier' },
      { text: "Une voix vous appelle… (suite de l'histoire à venir)" }
    ],
    ambience: 'war',
    backdrop: '#1c140f',
    frontPoints: [
      [-14, -6],
      [4, -16],
      [22, -18],
      [44, -14],
      [-16, 14]
    ]
  });
}

/** Habitants, animaux et convoi du quartier. */
function populate(b: MapBuilder): void {
  // ——— Rue des Marchands ———
  b.npc({ id: 'm_merchant_b', character: 'merchant_b', x: 42.2, y: 26.55, facing: 'ne', role: 'merchant', behavior: { type: 'work', look: ['ne', 'n', 'nw'] } });
  b.npc({ id: 'm_merchant_c', character: 'merchant_c', x: 45.2, y: 26.55, facing: 'n', role: 'merchant', behavior: { type: 'work', look: ['n', 'ne', 'nw'] } });
  b.npc({ id: 'm_merchant_d', character: 'merchant_d', x: 48.2, y: 26.55, facing: 'ne', role: 'merchant', behavior: { type: 'work', look: ['ne', 'n'] } });
  b.npc({ id: 'm_civ_a', character: 'civ_a', x: 37, y: 25.5, role: 'civilian', behavior: { type: 'route', points: [[37, 25.5], [51, 25.5], [51, 26.3], [37, 26.3]], loop: true, pause: 1800 } });
  b.npc({ id: 'm_civ_b', character: 'civ_b', x: 45, y: 24.8, role: 'civilian', behavior: { type: 'chat', with: 'm_civ_c' }, facing: 'se' });
  b.npc({ id: 'm_civ_c', character: 'civ_c', x: 45.9, y: 25.4, role: 'civilian', behavior: { type: 'chat', with: 'm_civ_b' }, facing: 'nw' });
  b.npc({ id: 'm_child_a', character: 'child_a', x: 40, y: 26.2, role: 'child', behavior: { type: 'wander', rect: [37, 24.5, 14, 2], pause: 600, speed: 1.4 } });
  b.npc({ id: 'm_porter_a', character: 'porter_a', x: 52, y: 25, role: 'porter', behavior: { type: 'route', points: [[52, 25.2], [37.2, 25.4], [35.45, 25.4], [35.45, 20.2], [44, 20.2]], loop: false, pause: 2500 } });

  // ——— Place centrale ———
  b.npc({ id: 'p_refugee_a', character: 'refugee_a', x: 23.6, y: 32.6, facing: 'se', role: 'refugee', behavior: { type: 'idle', look: ['se', 'e', 's'] }, shelter: [23.5, 33.5] });
  b.npc({ id: 'p_child_b', character: 'child_b', x: 25.2, y: 34.6, role: 'child', behavior: { type: 'wander', rect: [22, 33, 5, 2.5], pause: 900 } });
  b.npc({ id: 'p_refugee_b', character: 'refugee_b', x: 22.6, y: 34.2, facing: 'e', role: 'refugee', behavior: { type: 'idle', look: ['e', 'ne'] } });
  b.npc({ id: 'p_elder_b', character: 'elder_b', x: 23.2, y: 30.2, facing: 'se', role: 'elder', behavior: { type: 'idle', look: ['se', 's'] } });
  b.npc({ id: 'p_civ_d', character: 'civ_d', x: 22, y: 24, role: 'civilian', behavior: { type: 'route', points: [[22.2, 24.4], [33.6, 24.4], [33.6, 35.3], [27, 35.3]], loop: true, pause: 1200 } });
  b.npc({ id: 'p_soldier_a', character: 'soldier_a', x: 27, y: 22.4, role: 'soldier', behavior: { type: 'route', points: [[19.5, 20], [35.45, 20], [35.45, 36.8], [19.5, 36.8]], loop: true, pause: 900, speed: 0.9 } });
  b.npc({ id: 'p_soldier_b', character: 'soldier_b', x: 26, y: 22.4, role: 'soldier', behavior: { type: 'follow', leader: 'p_soldier_a', offset: [-0.9, 0.5] } });
  b.npc({ id: 'p_merchant_a', character: 'merchant_a', x: 33.2, y: 34.7, facing: 'nw', role: 'merchant', behavior: { type: 'work', look: ['nw', 'n', 'w'] } });
  b.npc({ id: 'p_elder_a', character: 'elder_a', x: 28.2, y: 31.45, facing: 's', role: 'elder', behavior: { type: 'idle', look: ['s', 'sw', 'se'] } });

  // ——— Marché couvert ———
  b.npc({ id: 'k_merchant_a', character: 'merchant_a', x: 5.2, y: 23.6, facing: 'se', role: 'merchant', behavior: { type: 'work', look: ['se', 's'] } });
  b.npc({ id: 'k_merchant_b', character: 'merchant_d', x: 12.4, y: 23.6, facing: 's', role: 'merchant', behavior: { type: 'work', look: ['s', 'se'] } });
  b.npc({ id: 'k_merchant_c', character: 'merchant_c', x: 5.4, y: 30.6, facing: 'se', role: 'merchant', behavior: { type: 'work', look: ['se', 'e'] } });
  b.npc({ id: 'k_artisan_b', character: 'artisan_b', x: 12.2, y: 30.6, facing: 's', role: 'artisan', behavior: { type: 'work', look: ['s', 'sw'] } });
  b.npc({ id: 'k_civ_a', character: 'civ_c', x: 10, y: 27.6, role: 'civilian', behavior: { type: 'route', points: [[4.5, 27.5], [16.6, 27.5], [10.5, 27.5], [10.5, 35.3], [4, 35.3]], loop: false, pause: 1600 } });
  b.npc({ id: 'k_civ_b', character: 'civ_a', x: 8, y: 25, role: 'civilian', behavior: { type: 'wander', rect: [7, 24.6, 4, 2.2], pause: 2200 } });
  b.npc({ id: 'k_elder', character: 'elder_a', x: 15.5, y: 34.6, facing: 'n', role: 'elder', behavior: { type: 'idle', look: ['n', 'nw'] } });
  b.npc({ id: 'k_porter', character: 'porter_c', x: 19.3, y: 22, role: 'porter', behavior: { type: 'route', points: [[19.3, 22], [19.3, 52], [19.8, 52], [19.8, 22]], loop: true, pause: 1500 } });
  b.npc({ id: 'k_child', character: 'child_c', x: 9, y: 28, role: 'child', behavior: { type: 'follow', leader: 'k_civ_a', offset: [0.6, 0.6] } });

  // ——— Zone militaire et infirmerie ———
  b.npc({ id: 'x_guard_gate', character: 'guard_a', x: 48.5, y: 18.4, facing: 'sw', role: 'guard', behavior: { type: 'idle', look: ['sw', 's'] } });
  b.npc({ id: 'x_soldier_c', character: 'soldier_c', x: 44.6, y: 8, role: 'porter', behavior: { type: 'route', points: [[44.6, 8], [44.6, 20.2], [36.8, 20.2]], loop: false, pause: 2000 } });
  b.npc({ id: 'x_soldier_a', character: 'soldier_a', x: 48, y: 7.5, role: 'soldier', behavior: { type: 'route', points: [[45.2, 8.2], [50.4, 8.2], [50.4, 11.5], [45.2, 11.5]], loop: true, pause: 1400, speed: 0.85 } });
  b.npc({ id: 'x_soldier_b', character: 'soldier_b', x: 52, y: 6, facing: 'n', role: 'soldier', behavior: { type: 'idle', look: ['n', 'ne', 'nw'] } });
  b.npc({ id: 'x_soldier_d', character: 'soldier_b', x: 50.5, y: 15.8, facing: 'sw', role: 'soldier', behavior: { type: 'chat', with: 'x_soldier_e' } });
  b.npc({ id: 'x_soldier_e', character: 'soldier_a', x: 51.4, y: 16.4, facing: 'ne', role: 'soldier', behavior: { type: 'chat', with: 'x_soldier_d' } });
  b.npc({ id: 'h_healer_a', character: 'healer_a', x: 34.4, y: 11.6, facing: 'sw', role: 'healer', behavior: { type: 'route', points: [[33.4, 11.6], [35.4, 11.6], [35.4, 12.6], [36.6, 14], [36.6, 18.4]], loop: false, pause: 3000, speed: 0.8 } });
  b.npc({ id: 'h_wounded_a', character: 'wounded_a', x: 36.6, y: 11, facing: 'sw', role: 'wounded', behavior: { type: 'idle', look: ['sw', 'w'] } });
  b.npc({ id: 'h_wounded_b', character: 'wounded_b', x: 31.4, y: 13.6, facing: 'se', role: 'wounded', behavior: { type: 'idle', look: ['se', 's'] } });
  b.npc({ id: 'h_healer_b', character: 'healer_b', x: 35.2, y: 19.4, facing: 'sw', role: 'healer', behavior: { type: 'idle', look: ['sw', 'w', 's'] } });
  b.npc({ id: 'h_civ', character: 'civ_b', x: 22.6, y: 17.9, facing: 'ne', role: 'civilian', behavior: { type: 'idle', look: ['ne', 'n'] } });
  b.npc({ id: 'v_civ_a', character: 'civ_d', x: 5, y: 20.3, role: 'civilian', behavior: { type: 'route', points: [[4, 20.4], [52, 20.4]], loop: false, pause: 3000 } });
  b.npc({ id: 'v_refugee', character: 'refugee_b', x: 30, y: 19.6, role: 'refugee', behavior: { type: 'route', points: [[52, 19.6], [19.6, 19.6], [19.6, 33.4], [22.6, 34]], loop: false, pause: 6000, speed: 0.9 } });

  // ——— Quartier bombardé (sauveteurs, gens qui fuient) ———
  b.npc({ id: 'b_soldier_dig', character: 'soldier_c', x: 6.4, y: 16.4, facing: 'n', role: 'soldier', behavior: { type: 'work', look: ['n', 'ne'] } });
  b.npc({ id: 'b_refugee_c', character: 'refugee_c', x: 14, y: 17.6, role: 'refugee', behavior: { type: 'route', points: [[14, 17.6], [19.3, 19.8], [19.3, 30], [19.8, 33.4], [22.8, 33.4]], loop: false, pause: 4000, speed: 1.15 } });
  b.npc({ id: 'b_civ', character: 'civ_d', x: 17.5, y: 17.4, facing: 'nw', role: 'civilian', behavior: { type: 'idle', look: ['nw', 'n'] } });

  // ——— Quartier résidentiel ———
  b.npc({ id: 'r_civ_a', character: 'civ_a', x: 40, y: 32, role: 'civilian', behavior: { type: 'route', points: [[37.2, 32.5], [52, 32.5]], loop: false, pause: 2400 } });
  b.npc({ id: 'r_child_a', character: 'child_a', x: 41.2, y: 40.2, role: 'child', behavior: { type: 'wander', rect: [38.6, 38.6, 6, 2.2], pause: 500, speed: 1.4 } });
  b.npc({ id: 'r_child_b', character: 'child_c', x: 42, y: 40, role: 'child', behavior: { type: 'follow', leader: 'r_child_a', offset: [0.8, -0.4] } });
  b.npc({ id: 'r_elder', character: 'elder_b', x: 40.5, y: 36.5, facing: 's', role: 'elder', behavior: { type: 'idle', look: ['s', 'se', 'sw'] } });
  b.npc({ id: 'r_artisan', character: 'artisan_b', x: 48, y: 37.6, facing: 'n', role: 'artisan', behavior: { type: 'work', look: ['n', 'ne'] } });
  b.npc({ id: 'r_civ_b', character: 'civ_c', x: 45.5, y: 34, role: 'civilian', behavior: { type: 'route', points: [[45.5, 33.6], [45.5, 52], [45.5, 42], [52, 42], [37, 42]], loop: false, pause: 2000 } });
  b.npc({ id: 'r_porter', character: 'porter_b', x: 37, y: 30, role: 'porter', behavior: { type: 'route', points: [[37, 28], [37, 52], [37, 47.7], [52, 47.7], [37, 47.7]], loop: false, pause: 1800 } });

  // ——— Ruelles des artisans ———
  b.npc({ id: 'a_artisan_a', character: 'artisan_a', x: 25.6, y: 41.4, facing: 'sw', role: 'artisan', behavior: { type: 'work', look: ['sw', 'w'] } });
  b.npc({ id: 'a_artisan_b', character: 'artisan_b', x: 23.6, y: 44.8, facing: 'n', role: 'artisan', behavior: { type: 'work', look: ['n', 'ne'] } });
  b.npc({ id: 'a_refugee_a', character: 'refugee_a', x: 35.5, y: 40.6, facing: 'sw', role: 'refugee', behavior: { type: 'idle', look: ['sw', 'w'] } });
  b.npc({ id: 'a_refugee_b', character: 'refugee_b', x: 35.3, y: 47.1, facing: 'nw', role: 'refugee', behavior: { type: 'idle', look: ['n', 'nw'] } });
  b.npc({ id: 'a_healer', character: 'healer_b', x: 36.8, y: 40.5, role: 'healer', behavior: { type: 'route', points: [[36.8, 40.5], [36.8, 49.8], [24, 49.8]], loop: false, pause: 2600, speed: 0.85 } });
  b.npc({ id: 'a_civ', character: 'civ_b', x: 5, y: 42, role: 'civilian', behavior: { type: 'route', points: [[4.5, 41.8], [13.5, 41.5], [19, 41.5]], loop: false, pause: 2200 } });
  b.npc({ id: 'a_merchant', character: 'merchant_b', x: 17.8, y: 39.5, facing: 'se', role: 'merchant', behavior: { type: 'work', look: ['se', 'e', 's'] } });
  b.npc({ id: 'a_child', character: 'child_b', x: 10, y: 47.6, role: 'child', behavior: { type: 'wander', rect: [4, 47.2, 9, 1.6], pause: 700, speed: 1.4 } });

  // ——— Animaux ———
  b.animal('dog', 30, 23, [22, 22, 12, 3]);
  b.animal('cat', 41, 32, [37, 31.3, 15, 1.4]);
  b.animal('cat', 7, 35, [3.5, 34.5, 10, 1.3]);
  b.animal('chicken', 47, 37.5, [46.2, 36.4, 6, 2]);
  b.animal('chicken', 48, 38, [46.2, 36.4, 6, 2]);
  b.animal('chicken', 27.5, 43.4, [27, 43, 2, 0.8]);
  b.animal('goat', 51.3, 40.4, [50.5, 40.2, 2, 0.6]);
  b.animal('donkey', 51.4, 11.2, [50.8, 10.5, 1.2, 1]);
  b.animal('dog', 12, 17.5, [3.5, 15.6, 16, 2.6]);

  // ——— Convoi de ravitaillement (charrette + escorte) ———
  b.convoys.push({
    id: 'supply_convoy',
    cart: 'handcart',
    points: [
      [36.6, 52],
      [36.6, 37],
      [35.45, 35.6],
      [35.45, 20.2],
      [44.8, 20.2],
      [44.8, 16.8]
    ],
    escort: ['soldier_a', 'porter_a'],
    speed: 0.75,
    pause: 5000
  });
}
