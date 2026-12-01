# Composition des lieux — 1.9

Source éditable et reproductible : `src/chapter-composition-v19.js`. La construction réutilise les matériaux et la gestion des ressources de `environment-direction-v16.js` ; aucune ressource payante, connexion ni bibliothèque nouvelle.

La cathédrale reçoit six piles cannelées à socle et chapiteau, avec un matériau minéral dédié à la place du parement brun des anciens tonneaux. Le carillon conserve ses trois couleurs et positions : sa lumière devient un long minéral dans une cage votive fine, avec deux cercles de bronze. Les grands voiles de procession prolongent l'identité drapée dans l'atrium et la cour du Veilleur.

Le Jardin met en scène des racines dissymétriques monumentales, des lambeaux portant les noms perdus et un berceau funéraire dressé dans l'eau centrale. Le Convoi oppose de grandes voiles tendues au vent et des pointes de côtes sortant de la coque. Les deux chapitres conservent leurs chemins, leurs rencontres et leurs objectifs ; il s'agit d'une composition visuelle, pas d'une nouvelle topologie ou d'un système de relief.

Les piles remplacent leurs maillages dans les mêmes boîtes de collision. Les autres volumes ajoutés restent hors des surfaces navigables, y compris l'emplacement de la future escale secrète du Convoi. Les volumes hauts ne projettent aucune ombre de plafond sur le parcours. Les surfaces textiles et minérales portent des UV et réutilisent les cartes PBR existantes ; la provenance des photographies CC0 demeure dans `assets/materials/`.

Budget supplémentaire : quatre lots instanciés dans la cathédrale, cinq lots dans le Jardin, trois dans le Convoi ; trois petits éléments de cage par lanterne. Les sources des trois autres chapitres/objets ne sont pas remplacées. Les géométries, matériaux, clones de texture et ajouts aux lanternes sont libérés au changement de chapitre ou de salle. Les substitutions restaurent seulement l'objet encore possédé par ce module, sans écraser un habillage ultérieur.

Vérification CPU exécutée : `python3 tests/chapter_composition_v19.py`. Elle charge le vrai Three.js sans GPU, contrôle les six empreintes et transformations inchangées, tous les sommets ajoutés hors des parcours, les UV, les lots bornés, les transitions de chapitre, les dépendances de textures et la restitution des anciens objets. Elle ne certifie ni le rendu final ni une cadence sur téléphone. Les captures et la revue depuis la caméra réelle appartiennent à la validation intégrée 1.9.

Écarts conservés : le sol reste plan ; les anciens arbres, certaines huttes et les arches de parcours attendent encore une fabrication plus poussée. Aucun de ces éléments n'est déclaré au niveau AAA par cette livraison.

La revue moteur a aussi révélé que la tête de l’ancien colosse traversait le pont de proue, produisant un grand dôme sombre sans collision. Sa représentation est replacée sous le pont (sommet à −1 unité), avec les yeux alignés sous la coque ; les limites de navigation et les règles restent identiques. Un contrôle des bornes mondiales du maillage protège désormais ce raccord.
