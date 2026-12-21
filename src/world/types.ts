import type { Direction } from '../core/directions';

/** Rectangle dans la grille isométrique, en tuiles : [x, y, largeur, profondeur]. */
export type GridRect = [number, number, number, number];

export type GroundType =
  | 'grass'
  | 'street'
  | 'plaza'
  | 'mosaic'
  | 'dirt'
  | 'scorched'
  | 'outer'
  // V2 : sols de Karthéa
  | 'cobble'
  | 'flagstone'
  | 'alley'
  | 'packed'
  | 'market'
  | 'rubbleground'
  | 'terrace'
  | 'wood'
  | 'tiles'
  | 'roofs';

/** Paramètres de dessin d'un bâtiment généré en code. */
export interface BuildingArt {
  painter: 'building';
  /** Hauteur des murs en pixels monde. */
  height: number;
  wall: string;
  trim: string;
  roof: 'flat' | 'dome' | 'pitched';
  roofColor: string;
  /** Face portant la porte : « left » (face sud-ouest) ou « right » (face sud-est). */
  door?: 'left' | 'right';
  awning?: [string, string];
  columns?: boolean;
  tech?: boolean;
  damaged?: boolean;
  banner?: string;
}

export interface PropArt {
  painter:
    | 'cypress'
    | 'olive'
    | 'palm'
    | 'crate'
    | 'barrel'
    | 'sandbags'
    | 'rubble'
    | 'stall'
    | 'fountain'
    | 'lamp'
    | 'cart'
    | 'statue'
    | 'rampart'
    | 'lowwall'
    | 'barricade'
    | 'planter'
    | 'crater'
    | 'debris'
    | 'banner';
  color?: string;
  accent?: string;
  variant?: number;
}

/**
 * V2 — Architecture de Karthéa (proposition de direction artistique, non canonique) : soubassement en gros
 * blocs anciens, étages enduits, frises peintes, motif à gradins (linteaux, merlons), oriels en bois,
 * terrasses, escaliers extérieurs. Voir `art/nepharArchitecture.ts`.
 */
export interface NepharBuildingArt {
  painter: 'nephar';
  /** Nombre d'étages (1 à 5). */
  floors: number;
  /** Teinte de l'enduit des étages. */
  plaster: string;
  /** Teinte de la pierre du soubassement. */
  stone: string;
  /** Couleur principale des frises peintes. */
  frieze?: string;
  /** Couleur secondaire (motifs de la frise, menuiseries). */
  accent?: string;
  /** Rez-de-chaussée. */
  ground?: 'house' | 'shop' | 'workshop' | 'arcade' | 'gate' | 'blank';
  /** Face portant la porte ou les boutiques. */
  front?: 'left' | 'right';
  /** Couronnement. */
  crown?: 'stepped' | 'flat' | 'dome' | 'loggia' | 'canopy';
  /** Retrait du dernier étage (tuiles) laissant une terrasse sur la face avant. */
  setback?: number;
  /** Oriels en bois (fenêtres-balcons fermées) aux étages. */
  oriels?: boolean;
  /** Balcon en bois ouvert avec linge ou tentures. */
  balcony?: boolean;
  /** Escalier extérieur le long de la face gauche jusqu'au toit-terrasse. */
  stair?: boolean;
  /** Auvent de toile au rez-de-chaussée. */
  awning?: [string, string];
  /** Marchandises exposées devant les boutiques. */
  goods?: 'spice' | 'cloth' | 'pottery' | 'produce' | 'metal' | 'none';
  /** Bâtiment public monumental (colonnes, grande frise). */
  monumental?: boolean;
  /** Dégâts de guerre : 0 intact, 1 marqué (impacts, suie, fenêtres condamnées), 2 éventré, 3 ruine. */
  damage?: 0 | 1 | 2 | 3;
  /** Affiches collées sur la façade. */
  posters?: number;
  /** Lanternes accrochées à la façade. */
  lanterns?: boolean;
  /** Tissu tendu sur le toit (abri, séchage). */
  roofCloth?: string;
  /** Hauteur d'un étage en pixels monde (par défaut 54). */
  floorHeight?: number;
}

/** V2 — Décors supplémentaires (voir `art/propArtV2.ts`). */
export interface PropArtV2 {
  painter:
    | 'jars'
    | 'sacks'
    | 'bundles'
    | 'crates-stack'
    | 'spice-stall'
    | 'cloth-stall'
    | 'pottery-stall'
    | 'produce-stall'
    | 'market-canopy'
    | 'arch'
    | 'passage'
    | 'cloth-line'
    | 'lantern-line'
    | 'pennants'
    | 'noticeboard'
    | 'poster-wall'
    | 'sandbag-wall'
    | 'debris-barricade'
    | 'checkpoint'
    | 'watchtower'
    | 'tent'
    | 'med-tent'
    | 'cots'
    | 'stretcher'
    | 'supply-stack'
    | 'crystal-crate'
    | 'spear-rack'
    | 'handcart'
    | 'wagon'
    | 'well'
    | 'brazier'
    | 'broken-column'
    | 'ruin-wall'
    | 'ruin-corner'
    | 'beams'
    | 'rubble-pile'
    | 'scorch'
    | 'shards'
    | 'rug'
    | 'puddle'
    | 'bench'
    | 'table'
    | 'loom'
    | 'anvil'
    | 'kiln'
    | 'trough'
    | 'hay'
    | 'planter-big'
    | 'monument'
    | 'terrace'
    | 'stairs'
    | 'cypress-young'
    | 'fig'
    | 'vine-pergola'
    | 'warning-sign'
    | 'rope-barrier'
    | 'fire-ruin'
    | 'room-shell'
    | 'shelf'
    | 'bedroll'
    | 'curtain';
  color?: string;
  accent?: string;
  variant?: number;
  /** Hauteur (pixels) pour les terrasses et escaliers. */
  height?: number;
  /** Orientation des escaliers : sens de la montée. */
  dir?: 'x+' | 'x-' | 'y+' | 'y-';
}

export type ObjectArt = BuildingArt | PropArt | NepharBuildingArt | PropArtV2;

/** Définition d'un type d'objet du monde (bâtiment, décor, obstacle). */
export interface ObjectTypeDefinition {
  /**
   * building / prop : triés en profondeur. decal : au sol, sous les personnages.
   * overhead : élément suspendu (arche, linge, auvent) traversable, dessiné devant les personnages qui sont
   * dessous et rendu transparent quand l'héroïne passe dessous.
   */
  kind: 'building' | 'prop' | 'decal' | 'overhead';
  /** Emprise au sol (placement et dessin), en tuiles. */
  footprint: [number, number];
  /**
   * Base utilisée pour le tri d'affichage, relative à l'emprise. Par défaut : l'emprise entière.
   * Pour un arbre, c'est le tronc.
   */
  base?: GridRect;
  /**
   * Zones de collision relatives à l'emprise. Par défaut : la base. Une liste vide rend l'objet traversable.
   * La zone de collision est volontairement distincte de l'image dessinée.
   */
  collision?: GridRect[];
  art: ObjectArt;
  /**
   * Point d'ancrage (proportions 0–1 de l'image) du coin supérieur de l'emprise, utilisé uniquement si une
   * véritable image a été chargée sous la clé `obj-<type>` pour remplacer le dessin généré.
   */
  anchor?: [number, number];
  /** Rend l'objet transparent quand il masque l'héroïne (par défaut : bâtiments et objets fins). */
  fade?: boolean;
  /** Lumières (lueur additive qui vacille) relatives à l'emprise : [gx, gy, hauteur px, rayon px, couleur]. */
  lights?: [number, number, number, number, string][];
  /** Flammes animées relatives à l'emprise : [gx, gy, hauteur px, échelle]. */
  flames?: [number, number, number, number][];
  /** Fumée relative à l'emprise : [gx, gy, hauteur px]. */
  smoke?: [number, number, number][];
  /** Ondulation au vent (tissus, linge, fanions). */
  sway?: number;
}

export interface MapObjectPlacement {
  type: string;
  x: number;
  y: number;
  /** Retourne l'image horizontalement (variété visuelle sans nouvelle texture). */
  flip?: boolean;
  /** Surélévation en pixels monde (objet posé sur une terrasse). */
  z?: number;
}

/** Zone nommée de la carte (annoncée à l'écran quand l'héroïne y entre). */
export interface ZoneDefinition {
  id: string;
  name: string;
  rect: GridRect;
}

/** Plateforme surélevée (terrasse) praticable. */
export interface ElevationDefinition {
  rect: GridRect;
  /** Hauteur en pixels monde. */
  z: number;
  /** Escaliers d'accès : rectangle (hors plateforme, collé à un bord) et sens de la montée. */
  stairs: { rect: GridRect; dir: 'x+' | 'x-' | 'y+' | 'y-' }[];
}

/** Porte menant à une autre carte (intérieur). */
export interface DoorDefinition {
  id: string;
  x: number;
  y: number;
  label: string;
  target: { map: string; x: number; y: number; facing: Direction };
  if?: string;
}

/** Objet interactif simple (affiche, panneau, puits…) qui ouvre un dialogue. */
export interface InspectDefinition {
  id: string;
  x: number;
  y: number;
  label: string;
  dialogue: string;
  range?: number;
}

/** Comportements des habitants (V2). */
export type NpcBehavior =
  | { type: 'idle'; look?: Direction[] }
  | { type: 'work'; look: Direction[]; period?: number }
  | { type: 'route'; points: [number, number][]; loop?: boolean; pause?: number; speed?: number }
  | { type: 'wander'; rect: GridRect; pause?: number; speed?: number }
  | { type: 'chat'; with: string }
  | { type: 'follow'; leader: string; offset: [number, number] };

/** Habitant de la ville (V2) : catégorie, comportement, répliques. */
export interface AmbientNpcPlacement {
  id: string;
  character: string;
  x: number;
  y: number;
  facing: Direction;
  behavior: NpcBehavior;
  /** Catégorie : choisit les répliques et la réaction aux explosions. */
  role: 'merchant' | 'artisan' | 'civilian' | 'child' | 'elder' | 'soldier' | 'guard' | 'refugee' | 'porter' | 'wounded' | 'healer';
  /** Dialogue nommé (sinon une réplique de la catégorie). */
  dialogues?: NpcDialogueRule[];
  /** Le PNJ peut-il être abordé ? (par défaut oui) */
  talk?: boolean;
  /** Point de repli en cas d'explosion proche (civils). */
  shelter?: [number, number];
}

/** Animal (chien, chat, poule, chèvre) qui erre dans une zone. */
export interface AnimalPlacement {
  kind: 'dog' | 'cat' | 'chicken' | 'goat' | 'donkey';
  x: number;
  y: number;
  rect: GridRect;
}

/** Convoi qui parcourt un itinéraire (charrette + escorte). */
export interface ConvoyDefinition {
  id: string;
  cart: string;
  points: [number, number][];
  escort: string[];
  speed: number;
  pause: number;
}

export interface NpcDialogueRule {
  /** Condition (voir GameState.check). Absente = toujours vraie. */
  if?: string;
  dialogue: string;
}

export interface NpcPlacement {
  id: string;
  character: string;
  name: string;
  x: number;
  y: number;
  facing: Direction;
  /** La première règle dont la condition est vraie choisit le dialogue. */
  dialogues: NpcDialogueRule[];
}

export interface TriggerDefinition {
  id: string;
  rect: GridRect;
  dialogue: string;
  /** Condition pour que le déclencheur soit actif. */
  if?: string;
}

export interface ObjectiveDefinition {
  if?: string;
  text: string;
}

export interface MapDefinition {
  id: string;
  name: string;
  width: number;
  height: number;
  /** Zone praticable (limites de la carte pour les personnages). */
  walkable: GridRect;
  groundLegend: Record<string, GroundType>;
  ground: string[];
  spawn: { x: number; y: number; facing: Direction };
  objects: MapObjectPlacement[];
  npcs: NpcPlacement[];
  triggers: TriggerDefinition[];
  objectives: ObjectiveDefinition[];
  smoke: { x: number; y: number }[];
  /** V2 (facultatif) */
  zones?: ZoneDefinition[];
  elevations?: ElevationDefinition[];
  doors?: DoorDefinition[];
  inspects?: InspectDefinition[];
  ambient?: AmbientNpcPlacement[];
  animals?: AnimalPlacement[];
  convoys?: ConvoyDefinition[];
  /** Ambiance : 'war' = quartier en guerre (bombardements, cendres), 'interior' = intérieur calme. */
  ambience?: 'war' | 'interior';
  /** Couleur de fond de la caméra hors carte. */
  backdrop?: string;
  /** Points lointains (hors zone praticable) d'où viennent les tirs, en tuiles. */
  frontPoints?: [number, number][];
}
