import type { Direction } from '../core/directions';

/** Rectangle dans la grille isométrique, en tuiles : [x, y, largeur, profondeur]. */
export type GridRect = [number, number, number, number];

export type GroundType = 'grass' | 'street' | 'plaza' | 'mosaic' | 'dirt' | 'scorched' | 'outer';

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

export type ObjectArt = BuildingArt | PropArt;

/** Définition d'un type d'objet du monde (bâtiment, décor, obstacle). */
export interface ObjectTypeDefinition {
  kind: 'building' | 'prop' | 'decal';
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
}

export interface MapObjectPlacement {
  type: string;
  x: number;
  y: number;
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
}
