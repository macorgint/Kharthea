# INFINIA MOBILE — V2 « Karthéa, la ville en guerre »

Action-RPG isométrique pour navigateur mobile (Safari iOS, Chrome Android), jouable aussi sur ordinateur.
Univers d'INFINIA, époque de la Guerre du Cristal, région de départ : Karthéa.

Technologies : **Phaser 4.3.0**, **TypeScript 7**, **Vite 8**, données en **JSON**. Tous les graphismes sont
provisoires et dessinés en code (aucune ressource externe téléchargée).

---

## V2 — Karthéa, la ville en guerre

La V2 remplace la petite carte de démonstration par un **quartier complet de Karthéa en guerre**, tout en
gardant les fonctions de la V1 (déplacement isométrique, caméra, collisions, contrôles tactiles et clavier,
dialogues, sauvegarde, menu de pause). Une sauvegarde V1 reprend au point de départ de la V2, avec sa
progression (indicateurs de dialogue) conservée.

**Le quartier (6 zones reliées, sans transition)**
- **Rue des Marchands** : boutiques à auvents, étals, fanions et lanternes (point de départ).
- **Place centrale** : monument ancien sur une plateforme surélevée (escaliers praticables), puits, familles réfugiées.
- **Quartier résidentiel** : ruelles étroites, linge, cour avec terrasse, pergola, passages couverts ; plus au
  sud-ouest, les **ruelles des artisans** (four du potier, enclume, métier à tisser, abri des réfugiés).
- **Zone militaire** : caserne, dépôt, tentes, tour de guet, sacs de sable, poste de contrôle, caisse scellée.
- **Quartier bombardé** : ruines, incendies, poutres, gravats ; le cœur du quartier est interdit (cordes,
  panneaux, garde), on en explore seulement la bordure.
- **Petit marché couvert** : quatre grands auvents, étals d'épices, de tissus, de poteries et de fruits.
- Deux **intérieurs** : l'entrepôt devenu abri des réfugiés et la boutique du potier (bouton « Entrer »).

**La vie et la guerre**
- 57 habitants (marchands, artisans, civils, enfants, anciens, soldats, gardes, réfugiés, porteurs, blessés,
  soignants) : itinéraires, flânerie, travail à l'étal, conversations à deux, enfants qui se suivent,
  patrouilles en binôme. Chacun peut être abordé (« Parler ») et lance des répliques courtes en bulle.
- Animaux (chiens, chats, poules, chèvre, âne) et un convoi de ravitaillement escorté.
- Bombardements lointains réguliers : lueur à l'horizon, tremblement, détonation retardée ; de temps en temps
  un impact plus proche dans le périmètre interdit (poussière, débris). Les habitants s'arrêtent, se tournent,
  crient, les animaux détalent, le convoi s'immobilise.
- Fumée poussée par le vent, flammes animées, braises, cendres qui tombent, lumières qui vacillent, linge et
  fanions au vent, étalonnage chaud des couleurs, son d'ambiance synthétisé (vent, grondement, foule, feu,
  détonations ; réglé par les volumes musique et effets).
- Objets à examiner : affiches, panneau d'avis, panneau d'interdiction, monument, puits, four, caisse scellée.

**Performance mobile** : objets hors écran masqués (`VisibilityCuller`), habitants mis à jour seulement près
de l'héroïne, émetteurs de particules coupés hors écran, textures des habitants à résolution réduite avec
symétrie des directions ouest, seuls les objets des cartes jouables générés au démarrage.

**Fichiers V2 ajoutés**
- `src/world/layouts/kartheaWar.ts` (plan du quartier, habitants), `src/world/layouts/interiors.ts`,
  `src/world/MapBuilder.ts`, `src/world/ElevationMap.ts`, `src/world/catalogV2.ts`.
- `src/art/nepharArchitecture.ts`, `src/art/propArtV2.ts`, `src/art/animalArt.ts`, `src/art/fxArtV2.ts`.
- `src/entities/AmbientNpc.ts`, `Animal.ts`, `Convoy.ts`.
- `src/systems/NpcDirector.ts`, `WarDirector.ts`, `AudioDirector.ts`, `BarkSystem.ts`, `VisibilityCuller.ts`.
- `src/data/population.ts`, `src/data/barks.ts`, `src/data/dialogues/karthea-war.json`.
- Outil : `gallery.html` + `src/dev/gallery.ts` (galerie de tous les décors, `npm run dev` puis `/gallery.html`).

**Fichiers V1 modifiés** (fonctions conservées) : `WorldScene`, `UIScene`, `BootScene`, `MenuScene`,
`WorldMap`, `GameData`, `types`, `EventBus`, `Character`, `TextureFactory`, `ArtRegistry`, `characterArt`,
`groundArt`, `main.ts`. **Conservés tels quels** : carte, objets, personnages et dialogues JSON de la V1.

**Décisions provisoires V2 (à valider par le créateur)**
- Architecture de Karthéa : soubassement de pierre ancienne en remploi, étages enduits à la chaux, frises
  peintes, motif « à degrés » sur linteaux, merlons et couronnements ; oriels et escaliers extérieurs.
- Aucune écriture lisible dans le décor (alphabets non définis) : enseignes et affiches en signes abstraits.
- Uniforme des soldats : rouge sombre et or de la V1 ; affiches « par ordre de la garnison ». Aucun ennemi
  n'est montré ni nommé ; les tirs viennent du nord.
- Une seule caisse « scellée » avec une faible lueur rouge au dépôt militaire ; aucun habitant n'a de pouvoir.
- Le grand bâtiment à coupole de la place reprend le rôle du « sanctuaire » évoqué par le vieil artisan (V1).
- Aucun nom ni maison pour l'héroïne et sa famille ; aucun symbole sur l'infirmerie.
- Les lumières cyan « techno » de la V1 ne sont pas utilisées en V2.
- Graphismes et sons **provisoires**, générés en code : aucune illustration finale n'est présente.

---

## 1. Lancer le jeu dans GitHub Codespaces (iPad)

```bash
# Récupérer cette version (si le dépôt est déjà ouvert dans Codespaces)
git fetch origin
git checkout claude/project-thread-trof87
git pull

# Installer et lancer
npm install
npm run dev
```

Node.js 20.19+ ou 22.12+ est requis (`node -v` pour vérifier ; les Codespaces récents l'ont déjà).

**Ouvrir la prévisualisation :**
1. Après `npm run dev`, Codespaces affiche une notification « Your application running on port 5173 is available ».
   Touchez **Open in Browser**.
2. Sinon : onglet **PORTS** (panneau du bas) → ligne `5173` → icône globe (« Open in Browser »).
3. Pour tester sur un autre appareil (téléphone), clic droit sur le port → **Port Visibility → Public**,
   puis ouvrez l'adresse `https://…-5173.app.github.dev` sur l'appareil.
4. Conseil iPad : dans Safari, **Partager → Sur l'écran d'accueil** pour jouer en plein écran.

## 2. Vérifier le build

```bash
npm run typecheck   # vérification TypeScript seule
npm run build       # vérification TypeScript + build de production dans dist/
npm run preview     # sert le build de production sur le port 4173
```

## 3. Commandes de jeu

| Action | Tactile | Clavier |
| --- | --- | --- |
| Se déplacer (8 directions) | Joystick à gauche (flottant ou fixe) | Flèches, WASD ou ZQSD |
| Interagir / passer le dialogue | Bouton rond à droite, ou toucher la boîte de dialogue | E, Espace, Entrée |
| Choisir une réponse | Toucher la réponse | Haut / Bas puis Entrée |
| Pause | Bouton « II » en haut à droite | Échap ou P |

## 4. Contenu de la démo

- **Menu principal** : logo INFINIA, Nouvelle partie (avec confirmation si une partie existe), Continuer
  (désactivé sans sauvegarde), Paramètres ; fond animé de Karthéa en guerre (braises, lueurs de bombardement).
- **Quartier des marchands de Karthéa** (carte 56 × 56 tuiles, zone praticable 48 × 48) : rues pavées,
  place à mosaïque et fontaine, maisons, boutiques à auvent, sanctuaire à colonnade et dôme, tours-relais,
  marché, remparts, arbres ; au nord-est, quartier bombardé (ruines, cratères, barricades, fumée).
- **Héroïne** : 8 directions, animations d'attente et de marche, tri d'affichage correct devant/derrière les
  bâtiments, bâtiments rendus transparents quand elle passe derrière.
- **3 PNJ** (marchande d'épices, garde, vieil artisan) avec dialogues à choix, et un évènement scripté
  (« une voix ») qui fait progresser l'objectif.
- **Sauvegarde locale** : position, orientation, indicateurs de progression, temps de jeu ; paramètres
  enregistrés séparément. Sauvegarde automatique toutes les 20 s, après chaque dialogue, quand l'onglet est
  masqué, et depuis le menu de pause.

## 5. Architecture

```
index.html, src/style.css      page plein écran, zones de sécurité (encoche), anti-zoom iOS
src/main.ts                    configuration Phaser, rendu net en haute densité (Retina), redimensionnement
src/core/                      constantes, maths isométriques, directions, bus d'évènements typé,
                               écran (Viewport), état de partie, paramètres, services partagés
src/art/                       graphismes provisoires générés (Canvas 2D) + registre des textures
src/scenes/                    Boot (génération), Menu, World (monde), UI (interface parallèle)
src/entities/                  Character (base), Player, Npc
src/systems/                   déplacement, collisions, tri en profondeur, transparence, interactions,
                               dialogues, entrées clavier/joystick, sauvegarde
src/world/                     construction de la carte (tilemap isométrique), ambiance, types, accès aux données
src/ui/                        boutons, joystick, bouton d'action, boîte de dialogue, pause, paramètres, confirmation
src/data/                      JSON : carte, catalogue d'objets, personnages, dialogues
```

Principes :
- **Grille logique / affichage séparés** : les personnages se déplacent en coordonnées de grille (gx, gy) ;
  l'image n'est qu'une projection. Les **zones de collision** (`collision` dans `objects.json`) sont
  indépendantes de la taille des images (un arbre ne bloque que par son tronc).
- **Tri isométrique** : chaque objet a une base au sol ; un personnage est dessiné devant ou derrière selon
  sa position par rapport à cette base (`DepthSystem`).
- **Sol** : tilemap isométrique au format Tiled créée en mémoire ; Phaser n'affiche que les tuiles visibles.
  Les futures cartes Tiled pourront suivre le même chemin.
- **Scènes parallèles** : `WorldScene` (monde + caméra zoomée) et `UIScene` (interface fixe) communiquent
  par un bus d'évènements typé (`core/EventBus.ts`).
- **Aucune allocation par image** dans les boucles chaudes (vecteurs et tableaux réutilisés).

### Remplacer les graphismes provisoires

La fabrique de textures ne génère pas une texture déjà chargée. Il suffit de charger les vraies images dans
`BootScene.preload()` avec les mêmes clés :
- personnages : `char-<id>` (atlas) avec les images `<direction>-idle-<n>` (4) et `<direction>-walk-<n>` (6),
  directions `s, se, e, ne, n, nw, w, sw` ;
- objets : `obj-<type>`, en indiquant dans `objects.json` le point d'ancrage `anchor` (coin supérieur de
  l'emprise au sol, en proportion de l'image) ;
- sol : `ground-tiles` (mêmes dimensions de jeu de tuiles).

### Ajouter du contenu

- Un PNJ : une entrée dans `characters.json` (apparence) et dans `npcs` de la carte (position, dialogues).
- Un dialogue : `src/data/dialogues/*.json` (nœuds, choix, conditions `if`, indicateurs `setFlags`).
- Un objet : une entrée dans `objects.json` puis un placement dans `objects` de la carte.

## 6. Vérifications des API Phaser 4

Les API ont été vérifiées dans le paquet `phaser@4.3.0` lui-même (`types/phaser.d.ts`, sources `src/`,
guides officiels `skills/` dont la migration v3 → v4). Aucune API retirée en v4 n'est utilisée (pas de
`preFX/postFX`, pipelines, `setTintFill`, `Geom.Point`, `BitmapMask`). Points spécifiques à la v4 pris en
compte : `import Phaser from 'phaser'` (4.1+), lerp de caméra indépendant de la fréquence d'images (4.3),
constantes d'évènements (`Phaser.Input.Events.*`), écouteurs retirés au `SHUTDOWN` des scènes.

## 7. Risques techniques identifiés

- **Performances** : le canvas est rendu à la densité réelle de l'écran (plafonnée à ×2). Sur un appareil
  ancien, baisser `MAX_DEVICE_PIXEL_RATIO` dans `src/core/config.ts` (1.5) augmente la fluidité.
- **Mémoire des textures générées** : une trentaine de textures dessinées au démarrage (~1 s). À remplacer
  par des atlas compressés pour la version commerciale.
- **Safari iOS** : la barre d'adresse modifie la hauteur visible ; le jeu se redimensionne en conséquence.
  Le plein écran n'existe pas sur iPhone (raccourci écran d'accueil recommandé).
- **Stockage** : en navigation privée, la sauvegarde peut être indisponible ; le jeu l'indique et continue.
- **Audio** : non inclus en V1 (les volumes sont déjà enregistrés dans les paramètres).

## 8. Tests manuels sur iPad

1. Le menu s'affiche avec le logo, le fond animé et 3 boutons ; « Continuer » est grisé à la première visite.
2. Tourner l'iPad : le menu se réorganise en portrait et en paysage sans élément coupé.
3. « Paramètres » : changer chaque valeur, fermer, rouvrir → les valeurs sont conservées.
4. « Nouvelle partie » : fondu, nom de la zone affiché, objectif en haut à gauche.
5. Joystick : poser le doigt n'importe où dans la moitié gauche → il apparaît sous le doigt ; l'héroïne se
   déplace dans les 8 directions et s'anime ; relâcher → elle s'arrête et reprend l'animation d'attente.
6. Marcher contre une maison, un arbre, une caisse, les remparts : elle est bloquée et glisse le long des murs.
7. Passer derrière une maison : la maison devient transparente ; passer devant : l'héroïne est dessinée devant.
8. Aller sur la place (au nord-est du départ) : près de la marchande, une bulle et un anneau apparaissent ;
   le bouton droit affiche « Parler ».
9. Toucher « Parler » : la boîte de dialogue s'ouvre, le texte défile ; toucher termine le texte, puis passe
   à la suite ; les réponses sont des boutons ; le joystick est désactivé pendant le dialogue.
10. Après le dialogue, l'objectif change ; un message « Partie sauvegardée » apparaît.
11. Parler au garde (barricade au nord de la place) et au vieil artisan (devant le sanctuaire, au nord-ouest).
12. Marcher dans la ruelle à gauche du sanctuaire : l'évènement « voix » se déclenche une seule fois.
13. Explorer le quartier bombardé (nord-est) : fumée, braises, ruines, cratères.
14. Joystick et bouton d'action en même temps (deux doigts) : les deux fonctionnent.
15. Pause (« II ») → Sauvegarder → Menu principal → « Continuer » est actif et ramène au même endroit,
    avec les dialogues déjà vus (les PNJ disent leur réplique suivante).
16. Fermer l'onglet en jeu puis rouvrir → « Continuer » reprend la partie.
17. Aucun élément (joystick, boutons, dialogue) n'est caché par les coins arrondis ou la barre d'accueil.
18. Paramètres → « Afficher les FPS » → vérifier une fluidité proche de 60 FPS en se déplaçant.

## 9. Décisions provisoires à valider (lore)

Rien n'a été inventé sur les dynasties, les Bénis, les pouvoirs ni les règles des Cristaux. Ces éléments
sont **provisoires** et à valider :
- Nom de l'héroïne : « Héroïne » (`characters.json`, `displayName`).
- Noms et rôles des PNJ : marchande d'épices, garde de Karthéa, vieil artisan.
- Nom de la zone : « Karthéa — Quartier des marchands ».
- Éléments futuristes propres à INFINIA : liserés lumineux cyan, lanternes, tours-relais, flèche de la
  citadelle du menu.
- Le sanctuaire (bâtiment religieux) et l'évènement « une voix vous appelle », sans révéler sa nature.
- Contenu des dialogues (guerre, bombardement de la nuit, avenue du nord barricadée).
