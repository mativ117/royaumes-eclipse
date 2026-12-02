# Familles ennemies — fabrication 1.10

Cette passe remplace les derniers assemblages de l’Oracle, de la Sentinelle et du Porteur par trois personnages originaux articulés. Elle répond à la silhouette « canard », aux cubes et au halo qui tenaient lieu d’anatomie. Les règles natives, points de vie, volumes de collision, portées, déplacements et dégâts restent ceux du jeu. Les trois créatures et les trois boss déjà produits sont conservés.

## Identité et différences visibles

| Famille | Anatomie et matières | Geste propre |
|---|---|---|
| Oracle des noms perdus | Silhouette adulte élancée, longs bras et doigts séparés, masque vertical en ivoire, pans ouverts laissant lire les jambes. Cinq tablettes reliées au dos remplacent le halo flottant. | Ouvre les bras et déplie les tablettes, puis referme le geste à l’instant du danger natif. Marche lente, pieds distincts. |
| Sentinelle du seuil | Gardien adulte en fer et bronze, genoux et bottes articulés, masque sans museau, bouclier d’avant-bras en pointe et glaive court tenu en main. | Prépare derrière le bouclier, engage le corps dans la charge et récupère en abaissant sa garde. Les jambes continuent leur cycle pendant la charge. |
| Porte-Ancre | Thorax penché, six membres porteurs, visière verticale en retrait, racines tendues et attelles d’ivoire. Un ancrage funéraire est porté par l’échine et ses attaches. | Charge le poids de l’ancre, l’abat avec le thorax et conserve ses appuis. Son immobilité tactique native est conservée. |

Le vocabulaire commun reste celui de l’univers : fer noir, bronze usé, ivoire funéraire, drap de deuil et incisions d’ambre. Le relief de surface, les champs de rugosité et de métal sont inscrits dans des atlas PBR. Ces assets restent une fabrication stylisée ; ni simulation de tissu ni personnage scanné ne sont annoncés.

## Sources et export reproductible

- Auteur : production originale du projet, mise à disposition sous **CC0-1.0**. Aucune ressource externe téléchargée pour ces trois familles.
- Script : `scripts/author_enemy_families_v110.py`, Blender 4.3.2. Commande : `blender --background --threads 4 --python scripts/author_enemy_families_v110.py`. Un rôle peut être passé après `--` pour le réexporter seul.
- Sources éditables et images emballées : `assets/source/enemies-v110/{oracle,sentinel,porter}-v110.blend`.
- Exports et empreintes : `assets/creatures/*-v110.glb` et leurs fichiers `*-v110-PROVENANCE.json`.
- La bibliothèque de sculpture et de PNG déjà produite dans `scripts/author_boss_v19.py` est importée sans la modifier. Aucun export gelé antérieur n’est réécrit.
- Référentiel réutilisé : [workflow](WORKFLOW-QUALITE.md), [référentiel sourcé](REFERENTIEL-QUALITE.md), documentation Blender 4.3 glTF/Principled et Three.js r160 sur les couleurs, déjà retenues dans ce pipeline. Les couleurs sont de vrais octets sRGB ; normales et ORM sont des données. La correction de compatibilité des anciens atlas ne s’applique pas à ces fichiers.

| Export | Sommets source / faces | Os | Groupes de matière | GLB | Source Blender |
|---|---:|---:|---:|---:|---:|
| Oracle | 4 606 / 4 127 | 27 | 2 | 781 760 octets | 655 068 octets |
| Sentinelle | 4 492 / 4 030 | 24 | 2 | 758 792 octets | 653 719 octets |
| Porte-Ancre | 4 381 / 3 936 | 25 | 2 | 799 364 octets | 830 670 octets |

Chaque export contient trois cartes PNG 512 × 512 (couleur, normale, ORM) partagées entre ses deux groupes. Les huit champs de matériaux sont conservés par les UV ; seuls les matériaux à émission distincte demandent un second groupe. Les joints et matériaux des instances sont indépendants ; géométries, clips et cartes des modèles restent partagés.

## Animation, appuis et contact natif

Les sept clips sont de vraies pistes du squelette : `idle`, `move`, `windup`, `attack`, `recover`, `hit`, `death`. Ils sont échantillonnés à 30 Hz dans la source. Une chaîne analytique à deux segments pose chaque cheville et conserve l’orientation du pied. La hauteur du pelvis est ajustée avant résolution pour respecter les longueurs de membre ; l’excès maximal de portée constaté dans la fabrication est nul pour les trois rigs.

L’axe vertical du root Blender est son **Y local**, qui correspond à **Z monde**. Les déplacements de pose sont verticaux ; ils ne déplacent pas l’entité de jeu. Le runtime conserve la rotation du root natif, y compris le tour de l’Oracle, la direction de charge de la Sentinelle et l’échelle 1,6 du Porteur. Le modèle glTF regarde +Z ; seul son enfant visuel pivote de π pour suivre la convention −Z du jeu.

| Famille | Contact attendu, conservé dans l’IA | Lecture du clip source |
|---|---|---|
| Oracle | Danger principal créé avec délai 1,25 s pendant une préparation native de 1,3 s. | Préparation puis contact à 0,2 s dans le clip d’attaque de 0,4 s ; la fin du geste continue en récupération. |
| Sentinelle | Premier pas physique de charge après la préparation native de 1 s. Les dégâts restent conditionnés par la proximité réelle. | Haut du corps engagé, bas du corps issu du cycle de déplacement. La phase de pas suit la distance réellement parcourue, pas le temps écoulé. |
| Porteur | Danger natif à 1,05 s pendant une préparation de 1,1 s. | Le transfert de masse atteint le contact à 0,2 s du clip d’attaque, puis récupère sans recommencer l’impact. |

Une préparation interrompue ne crée pas de nouveau contact. Les éclats de dégâts ne remplacent pas la préparation. Les réactions et la mort ont leurs propres pistes ; la présentation conserve son fondu sans remplacer le rig par une bascule de l’ancien assemblage.

## Contrat d’intégration

`src/enemy-families-v110.js` fournit :

```js
await initEnemyFamiliesV110(); // données embarquées possibles : { data: ROYAUMES_FAMILY_DATA }
buildEnemyFamilyV110(e);       // après l’assemblage natif et la barre de vie
poseEnemyFamilyV110(e, dt);    // après la position et la rotation natives
enemyFamilyV110Hit(e, amount);
refreshEnemyFamilyV110FallMaterials(e, copies);
poseEnemyFamilyV110Fallen(root, dt);
disposeEnemyFamilyV110Root(root);
```

Les clés embarquées sont `oracle`, `sentinel`, `porter`. Le propriétaire est `e.authoredFamily`, distinct des créatures et boss antérieurs. La durée du corps mort est `e.authoredFamily.clips.death.duration`. Les éléments de l’ancienne anatomie sont masqués ; la barre de vie et les véritables avertissements de danger sont conservés. Une libération détruit seulement les squelettes et matériaux de cette instance.

## Vérifications réellement exécutées

- `python3 tests/enemy_families_assets_v110.py` : **réussi**. Inspection des octets de chaque GLB, SHA-256/provenance, sources compressées, sept clips, skin, trois PNG embarqués identiques aux cartes emballées, origine verticale des UV, couleurs sRGB et branchements normale/ORM. Rapport : [assets CPU](preuves/1.10/familles-source/assets-cpu.json).
- `python3 tests/enemy_families_runtime_v110.py` : **réussi**. Chargement des vrais skins dans Three.js CPU, limites finies et échelle native, instances indépendantes, contacts des fonctions d’IA natives extraites à 30/60/120 Hz, interruption, récupération, mort et libération. Le décodeur d’images de navigateur est absent de ce test ; seules les références de texture sont ôtées de sa copie en mémoire. Les PNG expédiés sont vérifiés par le premier test.
- Régression du 2 décembre : `tests/boss_production_v19.py` et `tests/enemy_direction_v16.py` : **réussis** sur les trois boss et les deux créatures antérieurs. `node tests/creature_reference_cpu_v110.js` : **réussi** sur le véritable quadrupède Fauche-Cendre (empreinte, appuis, contacts et libération). Ce dernier est une alternative Node aux calculs de `creature_reference.py` ; le lancement Chromium du test original a été bloqué par le sandbox avant toute assertion. Aucune passe GPU n’a été exécutée dans cette revue.
- Revue de fabrication sous **Cycles CPU**, 16 échantillons, 560 × 650, AgX et échelle native : [Oracle](preuves/1.10/familles-source/oracle-review.png), [Sentinelle](preuves/1.10/familles-source/sentinel-review.png), [Porte-Ancre](preuves/1.10/familles-source/porter-review.png). [Conditions et empreintes](preuves/1.10/familles-source/REVUE-SOURCE.json). Ce sont des rendus de sources ; ils ne remplacent pas une capture du jeu.

Les mesures détaillées sont conservées dans le [rapport CPU du runtime](preuves/1.10/familles-source/runtime-cpu.json). Les semelles réellement déformées sont mesurées à 121 instants par clip : l’erreur verticale d’appui en marche atteint au maximum 1,45 mm pour l’Oracle, 3,62 mm pour la Sentinelle et 0,995 mm pour le Porte-Ancre. Pendant la charge complète de 0,55 s de la Sentinelle, à 120 Hz, l’écart vertical maximal est de 5,21 mm (pénétration maximale de 5,55 mm) et la dérive horizontale du pied posé de 0,437 mm par pas de simulation. Le décalage entre événement visuel et danger natif reste au maximum de 16,67 ms sur les fréquences testées. Ces valeurs sont des mesures géométriques CPU ; elles n’établissent ni l’esthétique ni la sensation du combat.

## Relecture des hooks — 2 décembre

La régression comprend six suites CPU, dont [le test des hooks réels](../tests/enemy_families_hooks_v110.py), et réussit sur l’état de source identifié dans le [bilan de régression](preuves/1.10/familles-source/regression-cpu-2026-12-02.json). Le parcours natif est exécuté sur neuf apparitions : les 9 anciens meshes de l’Oracle, les 11 de la Sentinelle et les 9 du Porteur restent masqués pendant la pose, le coup reçu et la mort. La barre de vie reste distincte. Les règles de dégâts, durées de mort, matériaux du fondu et géométries partagées sont conservés sans double libération.

Cette revue a repéré et fait corriger quatre raccords : `dt` réel transmis par la boucle au poseur puis à Fauche-Cendre ; synchronisation du modèle de l’Oracle après son déplacement natif ; synchronisation du Porteur après un déplacement externe. Les deux derniers défauts étaient particulièrement visibles au-delà de 18 mètres, où la résolution des contacts ne recale pas les acteurs. La reprise CPU teste désormais ces chemins. Aucun fichier central n’a été modifié par l’équipe de fabrication des familles ; les corrections d’intégration ont été appliquées par le responsable du jeu.

## Écarts et revue encore nécessaires

La silhouette et la gestuelle de ces trois familles changent réellement. La finesse des mains, du modelage, des plis et des déformations, les raccords au cadrage réel, les réactions sonores et la qualité des rencontres restent à examiner. La caméra de jeu, les qualités Haute/Léger et les ombres mobiles doivent être revues dans la séquence intégrée à vitesse normale. Aucun débit physique sur iPhone, plaisir humain ou parité AAA ne résulte de ces tests CPU ou de ces rendus de sources.
