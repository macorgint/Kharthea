import type { GridRect, NepharBuildingArt, ObjectTypeDefinition, PropArtV2 } from './types';

/**
 * Catalogue des objets ajoutés en V2 (bâtiments de Karthéa et décors). Il complète `data/objects.json`
 * (V1), qui reste inchangé. Les teintes et les motifs sont des PROPOSITIONS de direction artistique.
 */

/** Palette proposée pour Karthéa : enduits chauds, pierre ancienne, frises sourdes. */
const P = {
  sand: '#e6cfa6',
  ochre: '#dcb07e',
  lime: '#eadbc2',
  rose: '#dcae92',
  dust: '#cdb79a',
  honey: '#e2c08e',
  stoneA: '#b89a72',
  stoneB: '#a88a6a',
  stoneC: '#c4a37a',
  stoneD: '#9a8670',
  teal: '#2f6f73',
  indigo: '#3a4f7a',
  oxblood: '#7e2e2a',
  olive: '#566a3a',
  gold: '#e0b050',
  rust: '#c9643a',
  cream: '#efe0b9'
} as const;

function building(footprint: [number, number], art: Omit<NepharBuildingArt, 'painter'>, extra: Partial<ObjectTypeDefinition> = {}): ObjectTypeDefinition {
  return { kind: 'building', footprint, art: { painter: 'nephar', ...art }, ...extra };
}

function prop(footprint: [number, number], art: PropArtV2, extra: Partial<ObjectTypeDefinition> = {}): ObjectTypeDefinition {
  return { kind: 'prop', footprint, art, ...extra };
}

function decal(footprint: [number, number], art: PropArtV2): ObjectTypeDefinition {
  return { kind: 'decal', footprint, art, collision: [] };
}

/** Piliers d'une halle couverte (mêmes positions que le dessin). */
function canopyPosts(fw: number, fh: number): GridRect[] {
  const rects: GridRect[] = [];
  const s = 0.14;
  const nx = Math.max(1, Math.round(fw / 2.5));
  const ny = Math.max(1, Math.round(fh / 2.5));
  for (let i = 0; i <= nx; i++) {
    const x = (fw * i) / nx;
    rects.push([x - s, -s, s * 2, s * 2], [x - s, fh - s, s * 2, s * 2]);
  }
  for (let j = 1; j < ny; j++) {
    const y = (fh * j) / ny;
    rects.push([-s, y - s, s * 2, s * 2], [fw - s, y - s, s * 2, s * 2]);
  }
  return rects;
}

/** Arche : seuls les piliers bloquent le passage. */
function archPosts(fw: number, fh: number): GridRect[] {
  return fw >= fh
    ? [
        [0, 0, 0.45, fh],
        [fw - 0.45, 0, 0.45, fh]
      ]
    : [
        [0, 0, fw, 0.45],
        [0, fh - 0.45, fw, 0.45]
      ];
}

export const CATALOG_V2: Record<string, ObjectTypeDefinition> = {
  // ——— Rue commerçante ———
  b_shop_spice: building([4, 3], { floors: 3, plaster: P.ochre, stone: P.stoneA, frieze: P.teal, accent: P.gold, ground: 'shop', front: 'left', awning: [P.teal, P.cream], oriels: true, lanterns: true }),
  b_shop_cloth: building([3, 3], { floors: 2, plaster: P.lime, stone: P.stoneC, frieze: P.oxblood, accent: P.gold, ground: 'shop', front: 'left', awning: [P.oxblood, P.cream], balcony: true }),
  b_shop_pottery: building([3, 4], { floors: 3, plaster: P.rose, stone: P.stoneB, frieze: P.indigo, accent: P.cream, ground: 'shop', front: 'right', awning: ['#b8643a', P.cream], setback: 1, roofCloth: '#c9963a' }),
  b_workshop: building([4, 3], { floors: 2, plaster: P.dust, stone: P.stoneD, accent: '#c9a46a', ground: 'workshop', front: 'left', crown: 'canopy', roofCloth: '#9a6a3a', lanterns: true }),
  b_arcade_hall: building([6, 3], { floors: 2, plaster: P.honey, stone: P.stoneA, frieze: P.teal, accent: P.gold, ground: 'arcade', front: 'left', floorHeight: 60, posters: 2 }),
  b_shop_corner: building([3, 3], { floors: 4, plaster: P.sand, stone: P.stoneC, frieze: P.oxblood, accent: P.gold, ground: 'shop', front: 'right', awning: ['#c9963a', '#5a3a22'], crown: 'loggia', oriels: true }),
  b_shop_right: building([3, 3], { floors: 3, plaster: P.lime, stone: P.stoneA, frieze: P.olive, accent: P.gold, ground: 'shop', front: 'right', awning: [P.olive, P.cream], balcony: true, lanterns: true }),
  // ——— Habitations ———
  b_house_a: building([3, 3], { floors: 3, plaster: P.sand, stone: P.stoneB, frieze: P.teal, accent: P.rust, ground: 'house', front: 'left', stair: true, balcony: true }),
  b_house_b: building([2, 3], { floors: 2, plaster: P.rose, stone: P.stoneA, accent: P.cream, ground: 'house', front: 'right', oriels: true, crown: 'canopy', roofCloth: P.teal }),
  b_house_c: building([3, 2], { floors: 4, plaster: P.lime, stone: P.stoneC, frieze: P.indigo, accent: P.gold, ground: 'house', front: 'left', setback: 1, oriels: true }),
  b_house_d: building([4, 4], { floors: 3, plaster: P.honey, stone: P.stoneA, frieze: P.oxblood, accent: P.cream, ground: 'house', front: 'left', stair: true, setback: 1, roofCloth: '#b0603a' }),
  b_house_e: building([3, 3], { floors: 2, plaster: P.dust, stone: P.stoneD, accent: P.rust, ground: 'house', front: 'right', crown: 'canopy', roofCloth: '#c9963a', balcony: true }),
  b_house_f: building([2, 2], { floors: 3, plaster: P.ochre, stone: P.stoneB, frieze: P.teal, accent: P.cream, ground: 'house', front: 'left' }),
  b_tower: building([2, 2], { floors: 5, plaster: P.lime, stone: P.stoneA, frieze: P.teal, accent: P.gold, ground: 'house', front: 'left', crown: 'loggia', floorHeight: 50 }),
  // ——— Bâtiments publics et militaires ———
  b_public_hall: building([7, 5], { floors: 2, plaster: P.lime, stone: P.stoneC, frieze: P.teal, accent: P.gold, ground: 'gate', front: 'left', crown: 'dome', monumental: true }, { base: [0, 0, 7, 5.45], collision: [[0, 0, 7, 5.45]] }),
  b_granary: building([5, 4], { floors: 2, plaster: P.dust, stone: P.stoneA, frieze: P.olive, accent: P.cream, ground: 'gate', front: 'right', posters: 3, floorHeight: 62, roofCloth: '#8a7a5a' }),
  b_barracks: building([6, 4], { floors: 2, plaster: P.sand, stone: P.stoneD, frieze: P.oxblood, accent: P.gold, ground: 'gate', front: 'right', posters: 2, damage: 1, floorHeight: 60 }),
  b_infirmary: building([4, 3], { floors: 2, plaster: P.lime, stone: P.stoneC, accent: P.cream, ground: 'gate', front: 'left', crown: 'canopy', roofCloth: '#e8dcc0', lanterns: true }),
  // ——— Bâtiments touchés par la guerre ———
  b_house_dmg1: building([3, 3], { floors: 3, plaster: P.sand, stone: P.stoneB, frieze: P.teal, accent: P.rust, ground: 'house', front: 'left', damage: 1, posters: 1 }),
  b_shop_dmg1: building([4, 3], { floors: 2, plaster: P.ochre, stone: P.stoneA, frieze: P.oxblood, accent: P.gold, ground: 'shop', front: 'left', damage: 1, awning: ['#6a3a2a', '#a8987a'] }),
  b_house_dmg2: building([3, 3], { floors: 3, plaster: P.lime, stone: P.stoneC, frieze: P.indigo, accent: P.cream, ground: 'house', front: 'right', damage: 2 }),
  b_tall_dmg2: building([3, 2], { floors: 4, plaster: P.rose, stone: P.stoneB, frieze: P.teal, accent: P.gold, ground: 'house', front: 'left', damage: 2, oriels: true }),
  b_tower_dmg: building([2, 2], { floors: 4, plaster: P.sand, stone: P.stoneA, frieze: P.teal, ground: 'blank', front: 'left', damage: 2, crown: 'flat' }),
  b_ruin_a: building([3, 3], { floors: 2, plaster: P.sand, stone: P.stoneB, damage: 3 }),
  b_ruin_b: building([4, 3], { floors: 2, plaster: P.lime, stone: P.stoneC, damage: 3 }),
  b_ruin_c: building([2, 3], { floors: 3, plaster: P.ochre, stone: P.stoneA, damage: 3 }),

  // ——— Marché ———
  spice_stall: prop([2, 1], { painter: 'spice-stall', color: '#8a3a2e', accent: '#c9963a' }, { collision: [[0.15, 0.2, 1.7, 0.6]], sway: 0.6 }),
  spice_stall_b: prop([2, 1], { painter: 'spice-stall', color: P.indigo, accent: P.teal }, { collision: [[0.15, 0.2, 1.7, 0.6]], sway: 0.6 }),
  cloth_stall: prop([2, 1], { painter: 'cloth-stall' }, { collision: [[0.15, 0.15, 1.7, 0.7]], sway: 1 }),
  pottery_stall: prop([2, 1], { painter: 'pottery-stall' }, { collision: [[0.15, 0.15, 1.7, 0.7]] }),
  produce_stall: prop([2, 1], { painter: 'produce-stall', accent: '#7a8a4a' }, { collision: [[0.15, 0.2, 1.7, 0.6]], sway: 0.6 }),
  market_canopy: { kind: 'overhead', footprint: [6, 4], art: { painter: 'market-canopy', accent: P.oxblood }, collision: canopyPosts(6, 4), fade: true },
  market_canopy_b: { kind: 'overhead', footprint: [5, 4], art: { painter: 'market-canopy', accent: P.teal }, collision: canopyPosts(5, 4), fade: true },
  jars: prop([1, 1], { painter: 'jars' }, { collision: [[0.2, 0.2, 0.6, 0.6]] }),
  jars_blue: prop([1, 1], { painter: 'jars', color: '#3a7a7a' }, { collision: [[0.2, 0.2, 0.6, 0.6]] }),
  sacks: prop([1, 1], { painter: 'sacks' }, { collision: [[0.2, 0.2, 0.6, 0.6]] }),
  spice_sacks: prop([1, 1], { painter: 'sacks', accent: 'spice' }, { collision: [[0.2, 0.2, 0.6, 0.6]] }),
  bundles: prop([1, 1], { painter: 'bundles' }, { collision: [[0.2, 0.2, 0.6, 0.6]] }),
  crates_stack: prop([1, 1], { painter: 'crates-stack' }, { collision: [[0.1, 0.1, 0.8, 0.8]] }),
  crates_wide: prop([2, 1], { painter: 'crates-stack', color: '#8a6440' }, { collision: [[0.1, 0.1, 1.8, 0.8]] }),
  handcart: prop([2, 1], { painter: 'handcart' }, { collision: [[0.1, 0.15, 1.8, 0.7]] }),
  table: prop([1, 1], { painter: 'table' }, { collision: [[0.2, 0.2, 0.6, 0.6]] }),
  bench: prop([2, 1], { painter: 'bench' }, { collision: [[0.1, 0.3, 1.8, 0.4]] }),
  rug_red: decal([2, 1], { painter: 'rug' }),
  rug_blue: decal([2, 2], { painter: 'rug', color: P.indigo, accent: '#e8c070' }),
  shards: decal([1, 1], { painter: 'shards' }),
  puddle: decal([1, 1], { painter: 'puddle' }),

  // ——— Ville et vie quotidienne ———
  well: prop([2, 2], { painter: 'well' }, { collision: [[0.5, 0.5, 1, 1]] }),
  trough: prop([2, 1], { painter: 'trough' }, { collision: [[0.1, 0.25, 1.8, 0.5]] }),
  hay: prop([1, 1], { painter: 'hay' }, { collision: [[0.15, 0.2, 0.7, 0.6]] }),
  loom: prop([2, 1], { painter: 'loom' }, { collision: [[0.1, 0.35, 1.8, 0.3]] }),
  anvil: prop([1, 1], { painter: 'anvil' }, { collision: [[0.3, 0.3, 0.4, 0.4]] }),
  kiln: prop([2, 2], { painter: 'kiln' }, { collision: [[0.4, 0.4, 1.2, 1.2]], lights: [[0.85, 1.4, 14, 70, '#ff8a3a']], smoke: [[1, 1, 100]] }),
  planter_big: prop([2, 2], { painter: 'planter-big' }, { collision: [[0.1, 0.1, 1.8, 1.8]] }),
  cypress_young: prop([1, 1], { painter: 'cypress-young' }, { base: [0.4, 0.4, 0.2, 0.2], collision: [[0.35, 0.35, 0.3, 0.3]], fade: true }),
  fig: prop([2, 2], { painter: 'fig' }, { base: [0.85, 0.85, 0.3, 0.3], collision: [[0.8, 0.8, 0.4, 0.4]], fade: true }),
  vine_pergola: { kind: 'overhead', footprint: [3, 3], art: { painter: 'vine-pergola' }, collision: [[0, 0, 0.2, 0.2], [2.8, 0, 0.2, 0.2], [0, 2.8, 0.2, 0.2], [2.8, 2.8, 0.2, 0.2]], fade: true },
  monument: prop([4, 4], { painter: 'monument', color: '#dcc8a2', accent: P.teal }, { collision: [[0.15, 0.15, 3.7, 3.7]], fade: true }),
  arch_y: { kind: 'overhead', footprint: [1, 4], art: { painter: 'arch', accent: P.teal }, collision: archPosts(1, 4), fade: true },
  arch_x: { kind: 'overhead', footprint: [4, 1], art: { painter: 'arch', accent: P.oxblood }, collision: archPosts(4, 1), fade: true },
  passage_x: { kind: 'overhead', footprint: [3, 1], art: { painter: 'passage', color: P.sand }, collision: [], fade: true },
  passage_y: { kind: 'overhead', footprint: [1, 3], art: { painter: 'passage', color: P.rose }, collision: [], fade: true },
  cloth_line_x: { kind: 'overhead', footprint: [3, 1], art: { painter: 'cloth-line' }, collision: [], sway: 1.4 },
  cloth_line_y: { kind: 'overhead', footprint: [1, 3], art: { painter: 'cloth-line' }, collision: [], sway: 1.4 },
  lantern_line_x: { kind: 'overhead', footprint: [4, 1], art: { painter: 'lantern-line' }, collision: [], sway: 0.5, lights: [[1, 0.5, 132, 60, '#ffb060'], [2, 0.5, 130, 60, '#ffb060'], [3, 0.5, 132, 60, '#ffb060']] },
  lantern_line_y: { kind: 'overhead', footprint: [1, 4], art: { painter: 'lantern-line' }, collision: [], sway: 0.5, lights: [[0.5, 1, 132, 60, '#ffb060'], [0.5, 2, 130, 60, '#ffb060'], [0.5, 3, 132, 60, '#ffb060']] },
  pennants_x: { kind: 'overhead', footprint: [4, 1], art: { painter: 'pennants' }, collision: [], sway: 1.6 },
  pennants_y: { kind: 'overhead', footprint: [1, 4], art: { painter: 'pennants', color: P.teal }, collision: [], sway: 1.6 },
  curtain: prop([2, 1], { painter: 'curtain' }, { collision: [], sway: 0.8, fade: true }),
  noticeboard: prop([2, 1], { painter: 'noticeboard' }, { collision: [[0.05, 0.35, 1.9, 0.3]] }),
  poster_wall: prop([3, 1], { painter: 'poster-wall' }, { collision: [[0, 0.35, 3, 0.3]] }),

  // ——— Guerre ———
  sandbag_wall_x: prop([3, 1], { painter: 'sandbag-wall' }, { collision: [[0, 0.2, 3, 0.6]] }),
  sandbag_wall_y: prop([1, 3], { painter: 'sandbag-wall' }, { collision: [[0.2, 0, 0.6, 3]] }),
  debris_barricade_x: prop([4, 1], { painter: 'debris-barricade' }, { collision: [[0, 0.1, 4, 0.8]] }),
  debris_barricade_y: prop([1, 4], { painter: 'debris-barricade' }, { collision: [[0.1, 0, 0.8, 4]] }),
  checkpoint_x: prop([4, 1], { painter: 'checkpoint' }, { collision: [[0, 0.1, 4, 0.8]] }),
  checkpoint_y: prop([1, 4], { painter: 'checkpoint' }, { collision: [[0.1, 0, 0.8, 4]] }),
  watchtower: prop([2, 2], { painter: 'watchtower' }, { collision: [[0, 0, 0.3, 0.3], [1.7, 0, 0.3, 0.3], [0, 1.7, 0.3, 0.3], [1.7, 1.7, 0.3, 0.3]], fade: true, lights: [[1, 1, 200, 90, '#ffb060']] }),
  tent: prop([3, 2], { painter: 'tent', color: '#9a8c62' }, { collision: [[0.1, 0.1, 2.8, 1.8]], fade: true }),
  tent_y: prop([2, 3], { painter: 'tent', color: '#a89a6a' }, { collision: [[0.1, 0.1, 1.8, 2.8]], fade: true }),
  med_tent: prop([4, 3], { painter: 'med-tent' }, { collision: [[0, 0, 4, 0.2], [0, 0, 0.2, 3], [3.85, 2.85, 0.15, 0.15]], fade: true }),
  cots: prop([3, 1], { painter: 'cots' }, { collision: [[0, 0.1, 3, 0.8]] }),
  cots_y: prop([1, 3], { painter: 'cots' }, { collision: [[0.1, 0, 0.8, 3]] }),
  stretcher: prop([2, 1], { painter: 'stretcher' }, { collision: [] }),
  supply_stack: prop([3, 2], { painter: 'supply-stack' }, { collision: [[0.1, 0.1, 2.8, 1.8]] }),
  crystal_crate: prop([1, 1], { painter: 'crystal-crate' }, { collision: [[0.1, 0.1, 0.8, 0.8]], lights: [[0.5, 0.5, 26, 46, '#ff4030']] }),
  spear_rack: prop([2, 1], { painter: 'spear-rack' }, { collision: [[0.1, 0.3, 1.8, 0.4]] }),
  wagon: prop([3, 2], { painter: 'wagon' }, { collision: [[0, 0.1, 3, 1.8]] }),
  brazier: prop([1, 1], { painter: 'brazier' }, { collision: [[0.3, 0.3, 0.4, 0.4]], flames: [[0.5, 0.5, 30, 0.5]], lights: [[0.5, 0.5, 34, 90, '#ff9a40']] }),
  warning_sign: prop([1, 1], { painter: 'warning-sign' }, { collision: [[0.4, 0.4, 0.2, 0.2]] }),
  rope_barrier_x: prop([4, 1], { painter: 'rope-barrier' }, { collision: [[0, 0.3, 4, 0.4]], sway: 0.4 }),
  rope_barrier_y: prop([1, 4], { painter: 'rope-barrier' }, { collision: [[0.3, 0, 0.4, 4]], sway: 0.4 }),

  // ——— Destructions ———
  broken_column: prop([2, 1], { painter: 'broken-column' }, { collision: [[0.1, 0.2, 1.8, 0.6]] }),
  ruin_wall_x: prop([3, 1], { painter: 'ruin-wall' }, { collision: [[0, 0.3, 3, 0.4]], fade: true }),
  ruin_wall_y: prop([1, 3], { painter: 'ruin-wall', color: '#e0caa0' }, { collision: [[0.3, 0, 0.4, 3]], fade: true }),
  ruin_corner: prop([3, 3], { painter: 'ruin-corner' }, { collision: [[0, 0, 3, 0.35], [0, 0, 0.35, 3], [0.6, 0.6, 1.6, 1.4]], fade: true }),
  beams: prop([2, 1], { painter: 'beams' }, { collision: [[0.2, 0.2, 1.6, 0.6]] }),
  rubble_pile: prop([2, 2], { painter: 'rubble-pile' }, { collision: [[0.25, 0.25, 1.5, 1.5]] }),
  rubble_small: prop([1, 1], { painter: 'rubble-pile', color: '#9a8670' }, { collision: [[0.2, 0.2, 0.6, 0.6]] }),
  fire_ruin: prop([2, 2], { painter: 'fire-ruin' }, { collision: [[0.3, 0.3, 1.4, 1.4]], flames: [[0.7, 0.9, 6, 0.9], [1.2, 1.1, 10, 1.1], [1.0, 0.6, 4, 0.7]], lights: [[1, 1, 30, 150, '#ff7a2a']], smoke: [[1, 1, 40]] }),
  scorch: decal([2, 2], { painter: 'scorch' }),
  scorch_small: decal([1, 1], { painter: 'scorch' }),

  // ——— Niveaux et intérieurs ———
  room_shell_8x7: { kind: 'decal', footprint: [8, 7], art: { painter: 'room-shell', color: '#d8c4a0' }, collision: [[0, 0, 8, 0.3], [0, 0, 0.3, 7]] },
  room_shell_7x6: { kind: 'decal', footprint: [7, 6], art: { painter: 'room-shell', color: '#e2cfaa', accent: '#2f5a6a' }, collision: [[0, 0, 7, 0.3], [0, 0, 0.3, 6]] },
  shelf_x: prop([2, 1], { painter: 'shelf' }, { collision: [[0, 0, 2, 0.9]] }),
  shelf_y: prop([1, 2], { painter: 'shelf' }, { collision: [[0, 0, 0.9, 2]] }),
  bedroll: decal([1, 2], { painter: 'bedroll' }),
  bedroll_x: decal([2, 1], { painter: 'bedroll' })
};

/** Hauteur des terrasses (pixels monde). */
export const TERRACE_HEIGHT = 40;

/**
 * Crée à la volée les types « terrasse » et « escalier » d'une taille donnée (ils dépendent de la carte).
 * Clés : `terrace_<w>x<h>` et `stairs_<w>x<h>_<dir>`.
 */
export function ensureLevelTypes(catalog: Record<string, ObjectTypeDefinition>, key: string): boolean {
  if (catalog[key]) return true;
  const terrace = /^terrace_(\d+)x(\d+)$/.exec(key);
  if (terrace) {
    const w = Number(terrace[1]);
    const h = Number(terrace[2]);
    catalog[key] = { kind: 'decal', footprint: [w, h], art: { painter: 'terrace', height: TERRACE_HEIGHT, color: '#c9b08a' }, collision: [] };
    return true;
  }
  const stairs = /^stairs_(\d+)x(\d+)_(x\+|x-|y\+|y-)$/.exec(key);
  if (stairs) {
    const w = Number(stairs[1]);
    const h = Number(stairs[2]);
    catalog[key] = { kind: 'decal', footprint: [w, h], art: { painter: 'stairs', height: TERRACE_HEIGHT, dir: stairs[3] as PropArtV2['dir'], color: '#c9b08a' }, collision: [] };
    return true;
  }
  return false;
}
