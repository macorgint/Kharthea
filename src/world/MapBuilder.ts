import type { Direction } from '../core/directions';
import { createRng } from '../art/canvasUtils';
import type {
  AmbientNpcPlacement,
  AnimalPlacement,
  ConvoyDefinition,
  DoorDefinition,
  ElevationDefinition,
  GridRect,
  GroundType,
  InspectDefinition,
  MapDefinition,
  MapObjectPlacement,
  NpcPlacement,
  ObjectTypeDefinition,
  ObjectiveDefinition,
  TriggerDefinition,
  ZoneDefinition
} from './types';
import { TERRACE_HEIGHT, ensureLevelTypes } from './catalogV2';

/** Légende des sols utilisée par les cartes construites en code. */
export const BUILDER_LEGEND: Record<string, GroundType> = {
  R: 'roofs',
  c: 'cobble',
  f: 'flagstone',
  a: 'alley',
  p: 'packed',
  m: 'market',
  x: 'rubbleground',
  w: 'wood',
  i: 'tiles',
  d: 'dirt',
  s: 'street',
  z: 'plaza',
  o: 'mosaic',
  g: 'grass',
  k: 'scorched',
  O: 'outer'
};

/**
 * Assistant de construction d'une carte en code (V2).
 *
 * Plus lisible et plus sûr qu'un grand fichier JSON écrit à la main : on remplit des rectangles de sol,
 * on pose des bâtiments et des décors, et le constructeur garde une grille d'occupation pour éviter les
 * chevauchements lors des dispersions aléatoires (graine fixe : la carte est identique à chaque partie).
 */
export class MapBuilder {
  private readonly grid: string[][];
  private readonly occupied: Uint8Array;
  readonly objects: MapObjectPlacement[] = [];
  readonly zones: ZoneDefinition[] = [];
  readonly elevations: ElevationDefinition[] = [];
  readonly doors: DoorDefinition[] = [];
  readonly inspects: InspectDefinition[] = [];
  readonly ambient: AmbientNpcPlacement[] = [];
  readonly animals: AnimalPlacement[] = [];
  readonly convoys: ConvoyDefinition[] = [];
  readonly npcs: NpcPlacement[] = [];
  readonly triggers: TriggerDefinition[] = [];
  readonly smoke: { x: number; y: number }[] = [];
  readonly rng: () => number;

  constructor(
    readonly width: number,
    readonly height: number,
    readonly catalog: Record<string, ObjectTypeDefinition>,
    fill: string,
    seed: number
  ) {
    this.grid = Array.from({ length: height }, () => Array.from({ length: width }, () => fill));
    this.occupied = new Uint8Array(width * height);
    this.rng = createRng(seed);
  }

  /** Remplit un rectangle de sol. */
  ground(rect: GridRect, ch: string): this {
    const [x, y, w, h] = rect;
    for (let yy = Math.max(0, y); yy < Math.min(this.height, y + h); yy++) {
      for (let xx = Math.max(0, x); xx < Math.min(this.width, x + w); xx++) {
        this.grid[yy][xx] = ch;
      }
    }
    return this;
  }

  /** Taches irrégulières d'un sol dans un rectangle (gravats, terre battue…). */
  patches(rect: GridRect, ch: string, density: number): this {
    const [x, y, w, h] = rect;
    for (let yy = y; yy < y + h; yy++) {
      for (let xx = x; xx < x + w; xx++) {
        if (this.rng() < density && yy >= 0 && xx >= 0 && yy < this.height && xx < this.width) this.grid[yy][xx] = ch;
      }
    }
    return this;
  }

  groundAt(x: number, y: number): string {
    return this.grid[Math.floor(y)]?.[Math.floor(x)] ?? '';
  }

  /** Marque des cases comme occupées (rue à garder libre, emplacement réservé…). */
  reserve(rect: GridRect): this {
    const [x, y, w, h] = rect;
    for (let yy = Math.floor(y); yy < Math.ceil(y + h); yy++) {
      for (let xx = Math.floor(x); xx < Math.ceil(x + w); xx++) {
        if (xx >= 0 && yy >= 0 && xx < this.width && yy < this.height) this.occupied[yy * this.width + xx] = 1;
      }
    }
    return this;
  }

  isFree(rect: GridRect): boolean {
    const [x, y, w, h] = rect;
    for (let yy = Math.floor(y); yy < Math.ceil(y + h); yy++) {
      for (let xx = Math.floor(x); xx < Math.ceil(x + w); xx++) {
        if (xx < 0 || yy < 0 || xx >= this.width || yy >= this.height) return false;
        if (this.occupied[yy * this.width + xx]) return false;
      }
    }
    return true;
  }

  footprint(type: string): [number, number] {
    const def = this.catalog[type];
    if (!def) {
      if (ensureLevelTypes(this.catalog, type)) return this.catalog[type].footprint;
      throw new Error(`Type d'objet inconnu dans la carte : ${type}`);
    }
    return def.footprint;
  }

  /** Pose un objet. Les décors au sol et les éléments en hauteur n'occupent pas la grille. */
  put(type: string, x: number, y: number, options: { flip?: boolean; z?: number; occupy?: boolean } = {}): this {
    const [fw, fh] = this.footprint(type);
    const kind = this.catalog[type].kind;
    const placement: MapObjectPlacement = { type, x, y };
    // Une symétrie n'est correcte que pour une emprise carrée (sinon l'image ne correspond plus aux collisions).
    if (options.flip && fw === fh) placement.flip = true;
    if (options.z) placement.z = options.z;
    this.objects.push(placement);
    const occupy = options.occupy ?? (kind !== 'decal' && kind !== 'overhead');
    if (occupy) this.reserve([x, y, fw, fh]);
    return this;
  }

  /** Pose l'objet seulement si son emprise est libre. */
  tryPut(type: string, x: number, y: number, options: { flip?: boolean } = {}): boolean {
    const [fw, fh] = this.footprint(type);
    if (!this.isFree([x, y, fw, fh])) return false;
    this.put(type, x, y, options);
    return true;
  }

  /** Disperse des objets dans un rectangle, sans chevauchement (essais limités). */
  scatter(types: string[], rect: GridRect, count: number, options: { flip?: boolean } = {}): this {
    const [x, y, w, h] = rect;
    let placed = 0;
    for (let attempt = 0; attempt < count * 12 && placed < count; attempt++) {
      const type = types[Math.floor(this.rng() * types.length)];
      const [fw, fh] = this.footprint(type);
      const px = x + Math.floor(this.rng() * Math.max(1, w - fw + 1));
      const py = y + Math.floor(this.rng() * Math.max(1, h - fh + 1));
      if (this.tryPut(type, px, py, { flip: options.flip ?? this.rng() < 0.5 })) placed++;
    }
    return this;
  }

  zone(id: string, name: string, rect: GridRect): this {
    this.zones.push({ id, name, rect });
    return this;
  }

  /**
   * Terrasse praticable : dalle surélevée + escaliers. Chaque escalier est collé à un bord ;
   * `dir` est le sens de la montée.
   */
  terrace(rect: GridRect, stairs: { rect: GridRect; dir: 'x+' | 'x-' | 'y+' | 'y-' }[], z = TERRACE_HEIGHT): this {
    const [x, y, w, h] = rect;
    this.put(`terrace_${w}x${h}`, x, y, { occupy: false });
    for (const stair of stairs) {
      const [sx, sy, sw, sh] = stair.rect;
      this.put(`stairs_${sw}x${sh}_${stair.dir}`, sx, sy, { occupy: false });
      this.reserve(stair.rect);
    }
    this.elevations.push({ rect, z, stairs });
    return this;
  }

  door(door: DoorDefinition): this {
    this.doors.push(door);
    return this;
  }

  inspect(id: string, x: number, y: number, label: string, dialogue: string, range?: number): this {
    this.inspects.push({ id, x, y, label, dialogue, ...(range ? { range } : {}) });
    return this;
  }

  npc(placement: Omit<AmbientNpcPlacement, 'facing'> & { facing?: Direction }): this {
    this.ambient.push({ facing: 's', ...placement });
    return this;
  }

  animal(kind: AnimalPlacement['kind'], x: number, y: number, rect: GridRect): this {
    this.animals.push({ kind, x, y, rect });
    return this;
  }

  /** Bordure de bâtiments de remplissage (hors zone praticable) pour fermer l'horizon. */
  fillerRow(types: string[], from: number, to: number, fixed: number, axis: 'x' | 'y', gap = 0): this {
    let cursor = from;
    while (cursor < to) {
      const type = types[Math.floor(this.rng() * types.length)];
      const [fw, fh] = this.footprint(type);
      const along = axis === 'x' ? fw : fh;
      if (cursor + along > to) break;
      if (axis === 'x') this.put(type, cursor, fixed - fh);
      else this.put(type, fixed - fw, cursor);
      cursor += along + gap;
    }
    return this;
  }

  build(meta: {
    id: string;
    name: string;
    walkable: GridRect;
    spawn: { x: number; y: number; facing: Direction };
    objectives: ObjectiveDefinition[];
    ambience: 'war' | 'interior';
    backdrop: string;
    frontPoints?: [number, number][];
  }): MapDefinition {
    return {
      id: meta.id,
      name: meta.name,
      width: this.width,
      height: this.height,
      walkable: meta.walkable,
      groundLegend: BUILDER_LEGEND,
      ground: this.grid.map((row) => row.join('')),
      spawn: meta.spawn,
      objects: this.objects,
      npcs: this.npcs,
      triggers: this.triggers,
      objectives: meta.objectives,
      smoke: this.smoke,
      zones: this.zones,
      elevations: this.elevations,
      doors: this.doors,
      inspects: this.inspects,
      ambient: this.ambient,
      animals: this.animals,
      convoys: this.convoys,
      ambience: meta.ambience,
      backdrop: meta.backdrop,
      frontPoints: meta.frontPoints
    };
  }

  /** Aperçu texte de l'occupation (outil de mise au point). */
  debugAscii(): string {
    const rows: string[] = [];
    for (let y = 0; y < this.height; y++) {
      let line = '';
      for (let x = 0; x < this.width; x++) line += this.occupied[y * this.width + x] ? '#' : this.grid[y][x];
      rows.push(line);
    }
    return rows.join('\n');
  }
}
