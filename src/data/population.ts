import type { CharacterDefinition } from '../art/TextureFactory';
import type { CharacterPalette } from '../art/characterArt';

/**
 * Habitants de Karthéa (V2). Apparences PROVISOIRES : aucun costume, uniforme ni emblème n'est canonique.
 * Les soldats reprennent le rouge sombre et l'or du garde de la V1, en attendant une décision du créateur.
 *
 * Les habitants sont générés à une résolution réduite (1,5) avec symétrie des directions ouest et deux
 * images d'attente, pour limiter la mémoire des textures sur mobile.
 */
function townsfolk(displayName: string, palette: CharacterPalette, walk = true): CharacterDefinition {
  return { displayName, walk, palette, textureScale: 1.5, mirror: true, idleFrames: 2 };
}

const SKIN = ['#e9b98f', '#c98e63', '#d7a27a', '#b07850', '#8a5a3a', '#e0b090', '#a86a44'];
const HAIR = ['#1f1410', '#3a2418', '#2a1a12', '#5a3a22', '#141010'];

export const CHARACTERS_V2: Record<string, CharacterDefinition> = {
  // Marchands
  merchant_a: townsfolk('Marchande', { skin: SKIN[1], hair: HAIR[0], hairStyle: 'bun', top: '#2f6f73', topAccent: '#e0b050', bottom: '#4a3a2a', shoes: '#3a2216', headwear: 'veil', headwearColor: '#c9963a', longRobe: true, apron: '#efe0b9', scale: 1 }),
  merchant_b: townsfolk('Marchand', { skin: SKIN[3], hair: HAIR[1], hairStyle: 'short', top: '#8a3a2e', topAccent: '#e8c070', bottom: '#5a3a22', shoes: '#2a1a10', headwear: 'turban', headwearColor: '#efe0b9', broad: true, beard: '#2a1a12', scale: 1.05 }),
  merchant_c: townsfolk('Marchande', { skin: SKIN[0], hair: HAIR[3], hairStyle: 'braid', top: '#6a3a7a', topAccent: '#e8c070', bottom: '#3a2a3a', shoes: '#2a1a10', longRobe: true, scale: 0.98 }),
  merchant_d: townsfolk('Marchand', { skin: SKIN[4], hair: HAIR[4], hairStyle: 'short', top: '#566a3a', topAccent: '#c9a46a', bottom: '#4a3a2a', shoes: '#2a1a10', headwear: 'cap', headwearColor: '#8a3a2e', apron: '#c9b08a', broad: true, scale: 1.04 }),
  // Artisans
  artisan_a: townsfolk('Artisan', { skin: SKIN[2], hair: HAIR[1], hairStyle: 'short', top: '#7a6a4f', topAccent: '#4b6a3a', bottom: '#4a3a2a', shoes: '#2a1a10', apron: '#6a4a2e', headwear: 'cap', headwearColor: '#5a4a36', broad: true, beard: '#3a2418', scale: 1.04 }),
  artisan_b: townsfolk('Tisserande', { skin: SKIN[5], hair: HAIR[0], hairStyle: 'bun', top: '#b8643a', topAccent: '#2f6f73', bottom: '#5a3a22', shoes: '#3a2216', apron: '#e8dcc0', longRobe: true, scale: 0.98 }),
  // Civils
  civ_a: townsfolk('Habitante', { skin: SKIN[0], hair: HAIR[2], hairStyle: 'bun', top: '#c9963a', topAccent: '#7e2e2a', bottom: '#5a3a22', shoes: '#3a2216', headwear: 'wrap', headwearColor: '#e8dcc0', longRobe: true, scale: 0.98 }),
  civ_b: townsfolk('Habitant', { skin: SKIN[6], hair: HAIR[0], hairStyle: 'short', top: '#3a4f7a', topAccent: '#e0b050', bottom: '#3a2f2a', shoes: '#2a1a10', broad: true, scale: 1.03 }),
  civ_c: townsfolk('Habitante', { skin: SKIN[1], hair: HAIR[3], hairStyle: 'braid', top: '#7e2e2a', topAccent: '#efe0b9', bottom: '#3a2a2a', shoes: '#2a1a10', satchel: true, scale: 0.97 }),
  civ_d: townsfolk('Habitant', { skin: SKIN[2], hair: HAIR[4], hairStyle: 'short', top: '#c9b08a', topAccent: '#2f6f73', bottom: '#5a4a36', shoes: '#3a2216', headwear: 'turban', headwearColor: '#2f6f73', scale: 1.02 }),
  // Enfants
  child_a: townsfolk('Enfant', { skin: SKIN[0], hair: HAIR[1], hairStyle: 'short', top: '#c9643a', topAccent: '#efe0b9', bottom: '#5a3a22', shoes: '#3a2216', scale: 0.7 }),
  child_b: townsfolk('Enfant', { skin: SKIN[3], hair: HAIR[0], hairStyle: 'braid', top: '#2f6f73', topAccent: '#e0b050', bottom: '#4a3a2a', shoes: '#3a2216', scale: 0.68 }),
  child_c: townsfolk('Enfant', { skin: SKIN[4], hair: HAIR[4], hairStyle: 'bun', top: '#e0b050', topAccent: '#7e2e2a', bottom: '#5a3a22', shoes: '#3a2216', longRobe: true, scale: 0.66 }),
  // Personnes âgées
  elder_a: townsfolk('Ancien', { skin: '#d9ae88', hair: '#d8d2c8', hairStyle: 'short', top: '#6a5a44', topAccent: '#4b6a3a', bottom: '#5a4a36', shoes: '#3a2a1c', headwear: 'turban', headwearColor: '#e6dcc6', longRobe: true, hunch: 1, cane: true, beard: '#e8e2d8', scale: 0.96 }),
  elder_b: townsfolk('Ancienne', { skin: '#c99a78', hair: '#cfc8bc', hairStyle: 'bun', top: '#4a3a5a', topAccent: '#c9a46a', bottom: '#3a2a3a', shoes: '#2a1a10', headwear: 'veil', headwearColor: '#6a5a6a', longRobe: true, hunch: 0.8, scale: 0.92 }),
  // Soldats et gardes (uniforme provisoire)
  soldier_a: townsfolk('Soldat de la garnison', { skin: SKIN[2], hair: HAIR[2], hairStyle: 'short', top: '#6e2f2f', topAccent: '#c9a24a', bottom: '#3a2f2a', shoes: '#2a1d16', headwear: 'helmet', headwearColor: '#8a9099', cape: '#7a2828', spear: true, armor: '#7a6a5a', broad: true, scale: 1.08 }),
  soldier_b: townsfolk('Soldate de la garnison', { skin: SKIN[0], hair: HAIR[3], hairStyle: 'short', top: '#6e2f2f', topAccent: '#c9a24a', bottom: '#3a2f2a', shoes: '#2a1d16', headwear: 'helmet', headwearColor: '#9aa1ab', spear: true, shield: '#6e2f2f', armor: '#6a5a4a', broad: true, scale: 1.04 }),
  soldier_c: townsfolk('Soldat de la garnison', { skin: SKIN[4], hair: HAIR[0], hairStyle: 'short', top: '#5e2a2a', topAccent: '#c9a24a', bottom: '#3a2f2a', shoes: '#2a1d16', headwear: 'helmet', headwearColor: '#7a8088', carry: 'crate', armor: '#6a5a4a', broad: true, scale: 1.06 }),
  guard_a: townsfolk('Garde', { skin: SKIN[3], hair: HAIR[2], hairStyle: 'short', top: '#6e2f2f', topAccent: '#c9a24a', bottom: '#3a2f2a', shoes: '#2a1d16', headwear: 'helmet', headwearColor: '#9aa1ab', cape: '#8c2a2a', spear: true, shield: '#5e2626', broad: true, scale: 1.1 }),
  // Réfugiés
  refugee_a: townsfolk('Réfugiée', { skin: SKIN[1], hair: HAIR[0], hairStyle: 'bun', top: '#7a6a5a', topAccent: '#5a4a3a', bottom: '#4a3a2a', shoes: '#2a1a10', headwear: 'wrap', headwearColor: '#8a7a6a', longRobe: true, carry: 'bundle', scale: 0.98 }),
  refugee_b: townsfolk('Réfugié', { skin: SKIN[6], hair: HAIR[1], hairStyle: 'short', top: '#5a5048', topAccent: '#7a6a4a', bottom: '#3a3028', shoes: '#2a1a10', carry: 'sack', beard: '#2a1a12', broad: true, scale: 1.02 }),
  refugee_c: townsfolk('Réfugiée', { skin: SKIN[5], hair: HAIR[3], hairStyle: 'braid', top: '#6a5a4a', topAccent: '#8a3a2e', bottom: '#4a3a2a', shoes: '#2a1a10', headwear: 'veil', headwearColor: '#5a4a4a', longRobe: true, carry: 'basket', scale: 0.96 }),
  // Porteurs et travailleurs
  porter_a: townsfolk('Porteur', { skin: SKIN[4], hair: HAIR[4], hairStyle: 'short', top: '#a08a6a', topAccent: '#6a4a2e', bottom: '#4a3a2a', shoes: '#2a1a10', carry: 'crate', headwear: 'wrap', headwearColor: '#c9b08a', broad: true, scale: 1.04 }),
  porter_b: townsfolk('Porteuse', { skin: SKIN[2], hair: HAIR[0], hairStyle: 'bun', top: '#8a6a4a', topAccent: '#2f6f73', bottom: '#4a3a2a', shoes: '#2a1a10', carry: 'jar', longRobe: true, scale: 0.98 }),
  porter_c: townsfolk('Porteur', { skin: SKIN[0], hair: HAIR[1], hairStyle: 'short', top: '#6a5a44', topAccent: '#c9a46a', bottom: '#3a3028', shoes: '#2a1a10', carry: 'sack', headwear: 'cap', headwearColor: '#6a4a2e', broad: true, scale: 1.02 }),
  // Blessés et soignants
  wounded_a: townsfolk('Blessé', { skin: SKIN[2], hair: HAIR[2], hairStyle: 'short', top: '#6e2f2f', topAccent: '#c9a24a', bottom: '#3a2f2a', shoes: '#2a1d16', sling: true, bandage: true, broad: true, scale: 1.04 }),
  wounded_b: townsfolk('Blessée', { skin: SKIN[5], hair: HAIR[3], hairStyle: 'braid', top: '#7a6a5a', topAccent: '#5a4a3a', bottom: '#4a3a2a', shoes: '#2a1a10', bandage: true, longRobe: true, scale: 0.96 }),
  healer_a: townsfolk('Soignante', { skin: SKIN[1], hair: HAIR[0], hairStyle: 'bun', top: '#e8dcc0', topAccent: '#7a6a5a', bottom: '#5a4a3a', shoes: '#3a2216', headwear: 'wrap', headwearColor: '#efe6d2', apron: '#f4ecd8', longRobe: true, scale: 0.98 }),
  healer_b: townsfolk('Soignant', { skin: SKIN[3], hair: HAIR[1], hairStyle: 'short', top: '#d8ccb0', topAccent: '#6a5a4a', bottom: '#4a3a2a', shoes: '#2a1a10', apron: '#f4ecd8', beard: '#2a1a12', scale: 1.02 })
};
