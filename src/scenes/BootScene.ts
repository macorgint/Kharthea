import Phaser from 'phaser';
import { SceneKeys } from '../core/config';
import { TextureFactory } from '../art/TextureFactory';
import { ArtRegistry } from '../art/ArtRegistry';
import { CHARACTERS, OBJECT_CATALOG } from '../world/GameData';

/**
 * Scène de démarrage : génère les graphismes provisoires.
 *
 * Pour utiliser de vraies illustrations, chargez-les dans `preload()` avec les mêmes clés
 * (`obj-<type>`, `char-<id>`, `ground-tiles`…) : la fabrique ne régénère pas une texture existante.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super(SceneKeys.Boot);
  }

  preload(): void {
    // Emplacement prévu pour les futures ressources (sprites, sons, cartes Tiled).
  }

  create(): void {
    const factory = new TextureFactory(this);
    factory.buildFx();
    factory.buildMenuArt();
    ArtRegistry.setGroundTileset(factory.buildGround());
    factory.buildObjects(OBJECT_CATALOG);
    factory.buildCharacters(CHARACTERS);

    const bootScreen = document.getElementById('boot-screen');
    if (bootScreen) {
      bootScreen.classList.add('hidden');
      window.setTimeout(() => bootScreen.remove(), 600);
    }
    this.scene.start(SceneKeys.Menu);
  }
}
