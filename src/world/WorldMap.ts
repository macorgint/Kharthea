import Phaser from 'phaser';
import { DepthLayers, TILE_H, TILE_W } from '../core/config';
import { gridToWorld, type Vec2 } from '../core/iso';
import { hashString } from '../art/canvasUtils';
import { ArtRegistry, TextureKeys } from '../art/ArtRegistry';
import { GROUND_VARIANTS, groundTileIndex, type GroundTileset } from '../art/groundArt';
import type { CollisionSystem } from '../systems/CollisionSystem';
import type { DepthSystem } from '../systems/DepthSystem';
import type { GridRect, MapDefinition, ObjectTypeDefinition } from './types';
import { FxKeys } from '../art/fxArtV2';
import { ElevationMap } from './ElevationMap';
import type { VisibilityCuller } from '../systems/VisibilityCuller';

/** Lumière vacillante posée par un objet (lanterne, brasero, incendie). */
export interface WorldLight {
  image: Phaser.GameObjects.Image;
  baseAlpha: number;
  baseScale: number;
  phase: number;
  /** Intensité du vacillement (0 = stable). */
  flicker: number;
}

/** Objet qui ondule au vent (linge, tentures, fanions). */
export interface SwayingObject {
  image: Phaser.GameObjects.Image;
  baseX: number;
  amount: number;
  phase: number;
}

export interface WorldBounds {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

/**
 * Construit une carte à partir de sa définition JSON : sol isométrique (tilemap Phaser), bâtiments et
 * décors (images triées en profondeur), collisions et limites.
 *
 * Le sol passe par une tilemap isométrique au format Tiled : Phaser n'affiche que les tuiles visibles,
 * et les futures cartes créées dans Tiled pourront utiliser le même chemin.
 */
export class WorldMap {
  readonly bounds: WorldBounds;
  readonly elevation: ElevationMap;
  readonly lights: WorldLight[] = [];
  readonly swaying: SwayingObject[] = [];
  /** Points d'où monte de la fumée (incendies, fours), en tuiles. */
  readonly smokeSources: { x: number; y: number; z: number; heavy: boolean }[] = [];
  /** Incendies (pour les braises et le son), en tuiles. */
  readonly fires: { x: number; y: number }[] = [];
  private readonly scratch: Vec2 = { x: 0, y: 0 };

  constructor(
    private readonly scene: Phaser.Scene,
    readonly definition: MapDefinition,
    private readonly catalog: Record<string, ObjectTypeDefinition>,
    private readonly tileset: GroundTileset
  ) {
    const { width, height } = definition;
    this.elevation = new ElevationMap(definition.elevations ?? []);
    this.bounds = {
      left: -height * (TILE_W / 2),
      top: 0,
      right: width * (TILE_W / 2),
      bottom: (width + height) * (TILE_H / 2)
    };
  }

  build(collisions: CollisionSystem, depth: DepthSystem, culler?: VisibilityCuller): void {
    this.buildGround();
    this.buildObjects(collisions, depth, culler);
    for (const box of this.elevation.edgeBoxes()) {
      collisions.addBox(box[0], box[1], box[2], box[3]);
    }
    for (const point of this.definition.smoke) {
      this.smokeSources.push({ x: point.x, y: point.y, z: 30, heavy: true });
    }
    const [wx, wy, ww, wh] = this.definition.walkable;
    collisions.setBounds(wx, wy, wx + ww, wy + wh);
  }

  /** Bornes de caméra : la zone praticable, avec une marge. */
  cameraBounds(margin: number): WorldBounds {
    const [wx, wy, ww, wh] = this.definition.walkable;
    const top = gridToWorld(wx, wy, { x: 0, y: 0 });
    const right = gridToWorld(wx + ww, wy, { x: 0, y: 0 });
    const bottom = gridToWorld(wx + ww, wy + wh, { x: 0, y: 0 });
    const left = gridToWorld(wx, wy + wh, { x: 0, y: 0 });
    return {
      left: left.x - margin,
      right: right.x + margin,
      top: top.y - margin * 1.6,
      bottom: bottom.y + margin * 0.6
    };
  }

  private buildGround(): void {
    const def = this.definition;
    const data: number[] = new Array(def.width * def.height);
    for (let y = 0; y < def.height; y++) {
      const row = def.ground[y] ?? '';
      for (let x = 0; x < def.width; x++) {
        const type = def.groundLegend[row[x] ?? ''] ?? 'grass';
        const variant = hashString(`${x},${y}`) % GROUND_VARIANTS;
        // Les identifiants Tiled commencent à 1 (0 = case vide).
        data[y * def.width + x] = groundTileIndex(type, variant) + 1;
      }
    }

    const { canvas, columns, tileCount, margin, spacing } = this.tileset;
    const tiledJson = {
      type: 'map',
      version: '1.10',
      orientation: 'isometric',
      renderorder: 'right-down',
      infinite: false,
      width: def.width,
      height: def.height,
      tilewidth: TILE_W,
      tileheight: TILE_H,
      layers: [
        {
          type: 'tilelayer',
          name: 'ground',
          id: 1,
          x: 0,
          y: 0,
          width: def.width,
          height: def.height,
          opacity: 1,
          visible: true,
          data
        }
      ],
      tilesets: [
        {
          firstgid: 1,
          name: 'ground',
          image: TextureKeys.ground,
          imagewidth: canvas.width,
          imageheight: canvas.height,
          tilewidth: TILE_W,
          tileheight: TILE_H,
          tilecount: tileCount,
          columns,
          margin,
          spacing
        }
      ]
    };

    const cacheKey = `map-${def.id}`;
    if (!this.scene.cache.tilemap.exists(cacheKey)) {
      this.scene.cache.tilemap.add(cacheKey, { format: Phaser.Tilemaps.Formats.TILED_JSON, data: tiledJson });
    }
    const map = this.scene.make.tilemap({ key: cacheKey });
    const tiles = map.addTilesetImage('ground', TextureKeys.ground, TILE_W, TILE_H, margin, spacing);
    if (!tiles) {
      throw new Error('Jeu de tuiles du sol introuvable');
    }
    // La tuile (0, 0) est dessinée depuis le coin gauche de sa boîte : on décale la couche pour que le
    // point de grille (0, 0) corresponde à l'origine du monde.
    const layer = map.createLayer('ground', tiles, -TILE_W / 2, 0);
    if (!layer) {
      throw new Error('Couche de sol introuvable');
    }
    layer.setDepth(DepthLayers.Ground);
    if (layer instanceof Phaser.Tilemaps.TilemapLayer) {
      layer.setCullPadding(2, 2);
    }
  }

  private buildObjects(collisions: CollisionSystem, depth: DepthSystem, culler?: VisibilityCuller): void {
    for (const placement of this.definition.objects) {
      const type = this.catalog[placement.type];
      const art = ArtRegistry.getObject(placement.type);
      if (!type || !art) {
        console.warn(`Type d'objet inconnu : ${placement.type}`);
        continue;
      }
      const [fw, fh] = type.footprint;
      const z = placement.z ?? 0;
      const anchor = gridToWorld(placement.x, placement.y, this.scratch);
      const image = this.scene.add.image(anchor.x, anchor.y - z, art.textureKey);
      if (placement.flip) {
        // Symétrie horizontale : le coin supérieur de l'emprise passe de l'autre côté de l'image.
        image.setFlipX(true).setOrigin(1 - art.originX, art.originY);
      } else {
        image.setOrigin(art.originX, art.originY);
      }

      const overhead = type.kind === 'overhead';
      const base: GridRect = type.base ?? [0, 0, fw, fh];
      const minX = placement.x + base[0];
      const minY = placement.y + base[1];
      const maxX = minX + base[2];
      const maxY = minY + base[3];
      let sortDepth: number;

      if (type.kind === 'decal') {
        sortDepth = DepthLayers.GroundDecal + minX + minY;
        image.setDepth(sortDepth);
      } else {
        // Les éléments en hauteur (auvents, arches, linge) passent au-dessus de tout ce qui est dessous.
        sortDepth = overhead ? maxX + maxY - 0.5 : (minX + maxX) / 2 + (minY + maxY) / 2;
        image.setDepth(sortDepth);
        const bounds = image.getBounds();
        const fades = type.fade ?? (type.kind === 'building' || base[2] * base[3] < 0.2);
        depth.add({
          minX,
          minY,
          maxX,
          maxY,
          depth: sortDepth,
          left: bounds.left,
          top: bounds.top,
          right: bounds.right,
          bottom: bounds.bottom,
          fadeTarget: fades ? image : undefined
        });
      }
      culler?.add(image);

      const collisionRects = type.collision ?? [base];
      for (const rect of collisionRects) {
        collisions.addBox(placement.x + rect[0], placement.y + rect[1], placement.x + rect[0] + rect[2], placement.y + rect[1] + rect[3]);
      }

      this.addObjectEffects(type, placement.x, placement.y, z, sortDepth, image, culler);
    }
  }

  /** Lumières, flammes, fumée et ondulation déclarées dans le catalogue. */
  private addObjectEffects(
    type: ObjectTypeDefinition,
    px: number,
    py: number,
    z: number,
    sortDepth: number,
    image: Phaser.GameObjects.Image,
    culler?: VisibilityCuller
  ): void {
    const seed = hashString(`${px},${py}`);
    for (const [gx, gy, height, radius, color] of type.lights ?? []) {
      const p = gridToWorld(px + gx, py + gy, this.scratch);
      const scale = (radius * 2) / 128;
      const glow = this.scene.add
        .image(p.x, p.y - z - height, FxKeys.glow)
        .setBlendMode(Phaser.BlendModes.ADD)
        .setTint(Phaser.Display.Color.HexStringToColor(color).color)
        .setScale(scale, scale * 0.8)
        .setAlpha(0.5)
        .setDepth(DepthLayers.WorldOverlay - 20);
      this.lights.push({ image: glow, baseAlpha: 0.5, baseScale: scale, phase: (seed % 1000) / 160 + gx, flicker: color === '#ff4030' ? 0.25 : 1 });
      culler?.add(glow);
    }
    for (const [gx, gy, height, scale] of type.flames ?? []) {
      const p = gridToWorld(px + gx, py + gy, this.scratch);
      const flame = this.scene.add
        .sprite(p.x, p.y - z - height, FxKeys.flame)
        .setOrigin(0.5, 0.92)
        .setScale(scale)
        .setDepth(sortDepth + 0.02);
      flame.play({ key: FxKeys.flame, startFrame: Math.floor((seed + gx * 7) % 6) });
      flame.anims.timeScale = 0.8 + ((seed % 7) / 7) * 0.4;
      culler?.add(flame);
      this.fires.push({ x: px + gx, y: py + gy });
    }
    for (const [gx, gy, height] of type.smoke ?? []) {
      this.smokeSources.push({ x: px + gx, y: py + gy, z: z + height, heavy: (type.flames?.length ?? 0) > 0 });
    }
    if (type.sway) {
      this.swaying.push({ image, baseX: image.x, amount: type.sway, phase: (seed % 628) / 100 });
    }
  }
}
