# Validation · séquence 4 · gestes et créatures

Cette passe porte sur la Lame et les quatre familles du Passage des noms. Elle conserve commandes, sauvegardes et issues de la séquence 3. Les trois chapitres, onze héros, bot et LAN historiques restent dans la 1.10 ; leur refonte n’est pas déclarée achevée. Production sans agents selon la consigne de session.

## Fabrication intégrée

- **Quatre ressources propres à cette route**, sans écraser les GLB historiques : gardien au heaume fermé et épaules segmentées, Oracle au voile fendu et aux tablettes déployées, Porte-Ancre à six appuis carapacés et cornes rejetées en arrière, Carillonneur à couronne brisée et long drapé. Les masques sont en retrait, avec une incision verticale ambre. Les sources Blender contiennent les textures intégrées. [Générateur](scripts/author_cast.py), [sources](source/cast/), [exports et provenance](assets/cast/).
- Chaque famille a repos, déplacement, préparation, attaque, récupération, garde, vulnérabilité, réaction et mort. Le boss possède deux préparations et deux attaques distinctes pour le balayage et l’onde. Ces clips sont des animations originales fabriquées, pas de la capture de mouvements ou une simulation de tissu.
- Les jambes continuent leur locomotion pendant une frappe si le déplacement réel existe, y compris au début de l’engagement ; une frappe stationnaire garde sa pose complète. La phase de marche reste liée à la distance parcourue. Le transfert de poids accompagne accélération, freinage et rotation avec des offsets bornés du torse.
- Coup reçu, coup lourd, blocage, coup repoussé et parade produisent des réactions corporelles différentes, appliquées après la pose animée puis retirées. Elles viennent des événements réels du combat ; elles ne donnent aucun dégât, déplacement, blocage ou invulnérabilité supplémentaire.
- La trajectoire ennemie est échantillonnée pour atteindre son marqueur de contact à `attackHitAt`, fourni par le combat. Les durées, fenêtres, portées, dégâts et collisions restent ceux de la simulation. Les matériaux restent à deux groupes par créature ; la passe n’ajoute ni post-traitement ni nouvelle lumière par acteur.

## Vérifications

Les [cinq suites CPU pertinentes](preuves/integration-cpu.json) passent : clips et six modèles réellement chargés (deux héros historiques et quatre créatures locales), skins indépendants, jambes mobiles/stationnaires, contact temporel, réactions et expiration sans résidu, variantes du boss, vingt cas de combat et invariants de ciblage/effets.

Les [démarrages et contacts](preuves/browser-all.json) passent sur PC 1100×750, portrait 390×844/DPR3 et paysage 844×390/DPR3 : RAF natif, pixels, commandes à deux pouces, annulation et pause/reprise. L’intégration parcourt deux parades puis libération, rupture par contacts réels, support du pont, refuge, rencontres finies et conclusion au Carillon. Cette intégration utilise positions placées et adversaires isolés, sans PV assignés ; elle ne mesure ni difficulté ni durée humaines.

Le [parcours tactile complet](preuves/prise-en-main/first-encounter.json) passe en Léger 390×844/DPR2, avec commandes ordinaires, destinations prescrites et sans téléportation. Les huit appuis finaux atteignent de vrais contacts ; le gardien finit à 0 PV et le joueur à 50 PV, comme dans le parcours de séquence 3. Ce résultat ne vaut pas validation humaine de la difficulté. Les empreintes des modules examinés et des quatre nouvelles créatures sont conservées dans le rapport.

La [revue de distribution](preuves/cast-review.json) cadre les quatre familles dans le vrai niveau, sur une même plate-forme de diagnostic à appuis vérifiés, avec préparation obtenue par l’IA et vrais contacts lourds. Les positions sont placées et les adversaires isolés. Une vidéo muette de 120 images, 30 images/s et quatre secondes de simulation montre garde, frappe en déplacement, esquive et Traversée. Le recadrage central exclut l’interface ; la lecture est à 1× de simulation et ne mesure aucune cadence matérielle.

## Méthode et limites

Documentation officielle consultée le 3 décembre : [Three.js r160 AnimationAction](https://github.com/mrdoob/three.js/blob/r160/docs/api/en/animation/AnimationAction.html), pour temps d’échantillonnage, poids, LoopOnce et conservation de pose finale. Le référentiel existant de skinning, IK sans étirement, séparation des couches et lecture des créatures reste applicable. La documentation explique le mécanisme ; elle ne valide pas l’esthétique.

Les sculptures et déformations restent procédurales, avec mains et drapés encore limités. Le cadrage au contact peut encore superposer les corps : sa composition et les transitions au voisinage des obstacles seront un prochain chantier. Aucun gain de FPS, de mémoire ou de latence sur téléphone physique n’est revendiqué. La revue humaine du poids, des appuis, des groupes et du plaisir reste ouverte, ainsi que l’extension aux autres héros et chapitres. La musique, le récit et l’architecture n’ont pas été refabriqués par cette passe. La parité AAA du jeu entier n’est pas établie.

La séquence 3 et ses preuves sont conservées dans [son archive](historique/2.0-sequence-3/ARCHIVE.md). Publication vérifiée le 3 décembre : [relevé](PUBLICATION.json), workflow **47101147484** réussi pour `4c456c8`. Les **93 fichiers** de la route sont identiques aux ressources testées, ainsi que les six modèles historiques contrôlés pour préservation. Le démarrage public confirme scène, horloge native, deux pouces, annulation et pause/reprise. Les constructeurs de route et de distribution refusent désormais de réécrire cette version publiée.
