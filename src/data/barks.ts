import type { AmbientNpcPlacement } from '../world/types';

type Role = AmbientNpcPlacement['role'];

/**
 * Répliques courtes affichées au-dessus des habitants (bulles). Elles donnent vie aux rues sans
 * ouvrir de dialogue. Aucune ne révèle d'élément de lore non établi.
 */
export const BARKS: Record<Role, string[]> = {
  merchant: ['Dattes, figues, huile !', 'Approchez, tout doit partir !', 'Des épices du sud, les dernières !', 'Prix de guerre, prix honnêtes !', 'Jarres solides, pour garder l\'eau !'],
  artisan: ['Encore une commande de la garnison…', 'Passe-moi la corde, vite.', 'Le four est chaud, on continue.'],
  civilian: ['Tu as du pain, chez toi ?', 'On dit que le nord est perdu…', 'Ma tante est partie ce matin.', 'Encore une nuit sans dormir.', 'Ils ont fermé l\'avenue.'],
  child: ['Attrape-moi !', 'Tu as entendu le gros boum ?', 'C\'est moi le soldat !', 'Maman, regarde !'],
  elder: ['Ces pierres en ont vu d\'autres.', 'Doucement, mes vieilles jambes…', 'Le vent sent la fumée.'],
  soldier: ['Avancez, ne restez pas là.', 'Rien à signaler.', 'Gardez les rues dégagées !', 'Relève dans une heure.'],
  guard: ['On ne passe pas.', 'Circulez.', 'Zone interdite aux civils.'],
  refugee: ['Il ne reste rien de notre rue…', 'Vous n\'auriez pas vu ma sœur ?', 'Merci pour la couverture.'],
  porter: ['Attention, ça passe !', 'Place, place !', 'Encore trois voyages…'],
  wounded: ['Ça va aller…', 'Juste une égratignure.'],
  healer: ['Gardez le bras immobile.', 'Il faut plus de linge propre.', 'Suivant !']
};

/** Réactions à une explosion proche. */
export const BLAST_BARKS: Record<Role, string[]> = {
  merchant: ['Encore !', 'Rentrez la marchandise !'],
  artisan: ['Tout le monde à l\'abri !'],
  civilian: ['À l\'abri !', 'C\'était tout près !', 'Les enfants, venez !'],
  child: ['Maman !', 'J\'ai peur…'],
  elder: ['Ah… encore une.'],
  soldier: ['À couvert !', 'Restez calmes !', 'Tir au nord !'],
  guard: ['Restez où vous êtes !'],
  refugee: ['Pas encore…', 'Non, non…'],
  porter: ['Tenez bon la charge !'],
  wounded: ['…'],
  healer: ['Gardez votre calme !']
};
