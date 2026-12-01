# Interface 1.10 — rendre la scène au joueur

Les captures fournies montrent quatre grands boutons, un panneau de suivi trop haut et une fenêtre narrative devant le héros. Cette passe conserve leurs fonctions et change leur hiérarchie. Elle s’appuie sur la direction noir/ambre, les textes ivoire, les titres à empattements et les détails consultables déjà décrits dans [la direction artistique](ART-DIRECTION-0.11.md), [l’interface 1.8](INTERFACE-1.8.md) et le [référentiel, section 8](REFERENTIEL-QUALITE.md). Elle ne certifie pas une qualité AAA.

## Fabrication intégrée

- Le panneau permanent montre la zone, la vitalité, le titre de l’objectif, une instruction courte et la distance. Son occupation verticale, barre de navigation comprise, est de 121 CSS px sur les trois formats de téléphone portrait testés. Les quatre accès Carte, Repère, Outils et Pause gardent une cible de 44 × 44 CSS px au minimum.
- Outils contient Récit, Guide, Commandes, Son, arme, héros, serment et progression. Sur téléphone, les boutons d’action existants affichent les recharges ; leur texte complet reste dans Outils. Sur PC, les recharges restent aussi dans le petit panneau. Le choix de présentation demeure disponible ; il n’agrandit plus systématiquement le panneau de jeu.
- Les avis contextuels occupent au plus deux lignes et 46 px. Leur texte intégral et l’instruction de l’objectif se consultent dans Outils, y compris après expiration de l’avis. Il s’agit du dernier avis, pas d’un historique supplémentaire des sauvegardes.
- Une parole automatique devient un sous-titre de 54 px sous le panneau. Le locuteur et deux lignes de texte sont accompagnés des boutons Lire et Passer, tous deux de 44 px. Elle se retire après six secondes de jeu sans lecture explicite, ou après déplacement de plus de 1,2 unité et au moins 1,8 seconde. Un sous-titre focalisé au clavier ne se retire pas automatiquement. Les fenêtres du jeu et les menaces conservent leur priorité.
- Lire ouvre la parole complète ; cette lecture volontaire ne possède pas de minuteur. Outils → Paroles du lieu permet de relire la parole courante ou la dernière reçue. Sur les écrans de hauteur inférieure ou égale à 500 px, la lecture complète utilise l’écran Récit et sa pause existante. Il ne reste plus de bouton permanent de rappel devant le héros.

Les boutons et IDs existants sont déplacés, sans remplacer leurs commandes. Les écrans, leur pause, le remappage et les sauvegardes restent gérés par leurs modules. Le retour de focus réutilise le mécanisme de visibilité de l’interface 1.8. Aucun intervalle, boucle de simulation, connexion, ressource ou règle de combat n’est ajouté. Les couleurs servent la hiérarchie existante ; elles ne sont pas l’unique signe d’une action.

## Mesures DOM réelles

`python3 tests/compact_interface_v110.py` utilise les vrais fragments et modules d’interface, un scénario de substitution pour le jeu et Chromium avec `--disable-gpu --disable-software-rasterizer`. Deux présentations, Épuré et Détaillé, ont donné les mêmes dimensions permanentes dans les sept formats ci-dessous.

| Fenêtre CSS et pointeur | Hauteur du HUD | Surface des deux panneaux permanents | Sous-titre automatique | Surface du sous-titre |
|---|---:|---:|---:|---:|
| 320 × 568, tactile | 121 px | 19,05 % | 54 px | 8,79 % |
| 390 × 700, tactile | 121 px | 15,69 % | 54 px | 7,24 % |
| 390 × 844, tactile | 121 px | 13,01 % | 54 px | 6,00 % |
| 844 × 390, tactile | 73 px | 8,87 % | 54 px | 6,23 % |
| 1024 × 768, souris | 92 px | 4,46 % | 54 px | 3,30 % |
| 1366 × 768, souris | 92 px | 3,55 % | 54 px | 2,47 % |
| 1920 × 1080, souris | 92 px | 1,80 % | 54 px | 1,25 % |

La surface est la somme des rectangles du panneau de suivi et de la barre, divisée par celle de la fenêtre. Elle exclut leurs espaces vides et les boutons de combat. Le sous-titre est temporaire ; les tiroirs et lectures volontairement ouverts ne sont pas comptés comme affichage permanent. Les rectangles complets, avis et tiroirs sont conservés dans le rapport généré `/tmp/compact-interface-v110-report.json` ; `/tmp/compact-interface-v110-dom.png` est une capture DOM sans scène 3D.

Le contrôle valide les limites de fenêtre, l’absence de débordement horizontal, les cibles de navigation de 44 px et l’absence de recouvrement entre le sous-titre automatique, les contrôles tactiles et une zone centrale conservatrice (30–70 % de la largeur, 40–78 % de la hauteur). La vraie position du personnage dépend encore de la caméra. Le sous-titre est masqué lorsqu’aucun espace sûr n’est disponible. Le test vérifie aussi le texte intégral après expiration, la relecture, la retraite au déplacement et au délai, l’arrêt du délai sous focus, Espace natif sans attaque/esquive et Échap avec retour de focus. Les menus Récit et Outils conservent leur parcours.

## Limites et revue à poursuivre

Ces vérifications mesurent la disposition et les entrées, pas le rendu 3D, la cadence d’un iPhone, le contraste de tous les lieux ou la lisibilité humaine. Les captures moteur et la séquence à vitesse normale de l’intégration générale doivent compléter cette preuve, avec combat, boss, repère, carte et pouvoir actif. Le texte réduit du suivi est volontairement synthétique ; le réglage de taille de texte, le zoom et une revue avec des joueurs restent nécessaires. Une lecture complète expressément ouverte peut occuper davantage d’espace. Les seuils de retraite des sous-titres restent à éprouver en jeu humain.

Les assertions historiques de la 1.8/1.9 qui imposaient des outils directement visibles sur PC large ou une narration automatique sans retraite ne décrivent plus ce comportement. Les modifier sur ces points ne doit pas supprimer les vérifications de remappage, sauvegarde, focus, commandes et lecture intégrale.
