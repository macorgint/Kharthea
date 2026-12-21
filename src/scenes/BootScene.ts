import Phaser from 'phaser';
import { SceneKeys } from '../core/config';
import { TextureFactory } from '../art/TextureFactory';
import { ArtRegistry } from '../art/ArtRegistry';
import { CHARACTERS, MAP_MIGRATIONS, MAPS, OBJECT_CATALOG } from '../world/GameData';
import type { AnimalKind } from '../art/animalArt';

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
    // Seuls les objets, personnages et animaux des cartes jouables sont générés (les cartes remplacées,
    // comme celle de la V1, restent dans les données mais ne coûtent rien au démarrage).
    const usedTypes = new Set<string>();
    const usedCharacters = new Set<string>(['heroine']);
    const animals = new Set<AnimalKind>();
    for (const map of Object.values(MAPS)) {
      if (MAP_MIGRATIONS[map.id]) continue;
      map.objects.forEach((placement) => usedTypes.add(placement.type));
      map.npcs.forEach((npc) => usedCharacters.add(npc.character));
      map.ambient?.forEach((npc) => usedCharacters.add(npc.character));
      map.animals?.forEach((animal) => animals.add(animal.kind));
      map.convoys?.forEach((convoy) => {
        usedTypes.add(convoy.cart);
        convoy.escort.forEach((id) => usedCharacters.add(id));
      });
    }
    factory.buildObjects(OBJECT_CATALOG, usedTypes);
    factory.buildCharacters(Object.fromEntries(Object.entries(CHARACTERS).filter(([id]) => usedCharacters.has(id))));
    factory.buildAnimals(animals);

    const bootScreen = document.getElementById('boot-screen');
    if (bootScreen) {
      bootScreen.classList.add('hidden');
      window.setTimeout(() => bootScreen.remove(), 600);
    }
    this.scene.start(SceneKeys.Menu);
  }
}
