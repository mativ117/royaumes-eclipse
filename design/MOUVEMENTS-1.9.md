# Mouvements 1.9 — quatre esquives produites pour les onze héros

Passe de production sur la base 1.8-rc1, le 30 novembre 2026. Le défaut ciblé est concret : les anciennes `dodge_left` et `dodge_right` des dix autres héros copiaient `dash`, et le contrôleur ne distinguait pas une esquive avant d'une esquive arrière. La note [Mouvement 1.8](MOUVEMENT-1.8.md) documentait cette limite. Cette passe produit des poses et des trajectoires nouvelles ; les anciens alias restent disponibles pour les scènes et archives précédentes.

## Production originale et identité

Chaque GLB possède maintenant quatre clips supplémentaires : `evade_forward`, `evade_back`, `evade_left`, `evade_right`. Ils contiennent les translations, quaternions et échelles échantillonnés de chaque bone du rig réel : 49 poses par clip, 59 pour le Colosse. Le Voleur conserve aussi ses deux sockets de dague gauche. Les anciennes animations, y compris `dash`, `dodge_left` et `dodge_right`, ne sont ni renommées, ni écrasées.

La source éditable est [DODGES-1.9.json](../assets/source/motion/DODGES-1.9.json), avec phases normalisées, courbes de bassin et de buste, intervalles de transfert de chaque pied, élévation, contrepoids des bras et paramètres propres à chaque héros. [author_dodges_v19.js](../scripts/author_dodges_v19.js) évalue ces poses sur le squelette Three.js et cuit les solutions de membres dans de vraies pistes GLB. Il utilise le solveur à deux os déjà présent dans le jeu, hors ligne pendant la fabrication ; les clips d'esquive ne dépendent pas d'une reconstruction procédurale des jambes à l'exécution.

| Héros | Geste produit | Durée physique conservée | Distance monde conservée |
|---|---|---:|---:|
| Lame | Déplacement de bretteur, hanche engagée, lame gardée à l'extérieur, réception fléchie | 0,40 s | 1,712 |
| Rempart | Pas appuyé, buste relativement droit, main gauche maintenue au garde-main | 0,40 s | 1,498 |
| Porte-Cendres | Même famille de support, charge plus basse, contrepoids plus marqué et pied avant opposé | 0,40 s | 1,498 |
| Voltigeur | Déplacement de lame plus incliné, dégagement du pied plus haut, départ opposé à la Lame | 0,40 s | 1,712 |
| Voleur | Glissade basse, bassin et tête abaissés, coudes resserrés autour des dagues | 0,40 s | 1,712 |
| Colosse | Charge précoce plus lourde, poitrine retenue, réception et retour d'épaule plus tardifs | 0,48 s | 1,624 |
| Néant | Glissement spectral, épaules presque à niveau, pieds ramenés puis ouverts à la réception | 0,40 s | 1,376 |
| Éclipse | Même famille spectrale, torsion et contrepoids plus amples, pied de départ opposé | 0,40 s | 1,712 |
| Tisseuse | Pas de protection du focus, épaule libre en contrepoids, récupération mesurée | 0,40 s | 1,712 |
| Bergère | Appui rituel plus bas, buste plus retenu, départ opposé et pied moins levé | 0,40 s | 1,712 |
| Accordeur | Pas rituel au buste plus engagé, dégagement du pied plus haut | 0,40 s | 1,712 |

Les courbes distinguent une charge initiale, la poussée, le transfert du pied directeur, le rattrapage de l'autre pied et le retour en garde dans la durée existante. Les directions modifient la trajectoire des deux pieds, la hanche, l'inclinaison et le contrepoids, y compris pour l'arrière. Les pieds plantés compensent la même intégrale de déplacement que le gameplay ; l'élargissement ou le resserrement latéral intervient seulement pendant leur transfert. Le fusil conserve un appui de la seconde main dans les pistes elles-mêmes.

Ces mouvements sont une chorégraphie originale à poses clés, pas une capture de mouvement. Aucun nouvel asset externe, modèle génératif, téléchargement ou changement de moteur n'intervient. Les poses de garde initiales réutilisent les animations Quaternius CC0 déjà retargetées et leur provenance existante. Les références méthodologiques déjà consultées restent celles du [référentiel](REFERENTIEL-QUALITE.md#2-mouvement-attaques-et-sensations) et de [Mouvement 1.4](MOUVEMENT-1.4.md) : couches, interruptions, transfert des appuis et IK bornée. Les `.blend` précédents restent les sources de l'art et du mouvement antérieur ; la nouvelle source des quatre clips est explicitement le JSON et son exporteur, sans prétendre qu'ils sont déjà intégrés à ces `.blend`.

## Intégration et invariants

`lameDodgeClip` choisit le nouveau jeu de quatre clips seulement si ses quatre actions supérieures et inférieures sont présentes. Il compare les composantes avant/latérale du déplacement par rapport à la visée, puis conserve ce choix jusqu'à la sortie ou au prochain départ. Une modification de visée pendant la même esquive ne change pas le clip. Les anciennes ressources gardent leur chemin de repli.

Les deux couches passent les quatre nouveaux noms en `LoopOnce` dans le jeu et l'atelier. La bascule d'appui libère immédiatement l'ancienne ancre de marche lors d'une esquive ou d'un saut : une correction résiduelle ne doit pas déformer les nouvelles jambes. Le fusil libère aussi son ancienne correction de visée pendant l'esquive produite, puisque le support est déjà cuit. La bascule d'après esquive reprend les correctifs habituels. L'inclinaison générique du parent, auparavant ajoutée à tous les dashs, est supprimée pour les clips produits afin de conserver leur inclinaison et leurs semelles réelles.

Les métadonnées `motionCalibration` existantes sont exactement conservées dans chaque GLB. La passe ne change donc ni durée, ni distance, ni courbe physique `smoothstep`, ni vitesse de marche/course, ni cooldown, ni invulnérabilité (`min(0,3 s, durée)`), ni fenêtres actives, dommages, tirs ou pouvoirs. Le déplacement horizontal du root des quatre clips reste nul : le gameplay l'intègre une seule fois. La correction 1.8 de direction des jambes pendant le tir et la récupération reste en place.

## Préservation de l'art et reproduction

L'exporteur ajoute des vues binaires, des accessors et quatre animations au GLB de production ; il ne réexporte pas les meshes. Toutes les données binaires d'origine restent un préfixe strictement identique. Les meshes, primitives, UV, poids, bind matrices, bones, matériaux, images, textures, samplers et animations précédentes sont conservés. La direction visuelle approuvée de la Lame est ainsi préservée indépendamment du changement normal du hash global du fichier.

Le [rapport de fabrication](../assets/source/motion/PRODUCTION-1.9.json) et `asset.extras.directionalDodgeProduction` conservent les hashes du préfixe original, du graphe art/rig/matériaux, des anciennes animations, de la source et de l'exporteur. Les deux fichiers de provenance des personnages portent les hashes courants ainsi que les hashes des exports précédents ; leurs limites de fallback antérieures sont identifiées comme telles. Le JSON de calibration courant est relu du vrai GLB, avec conservation du relevé d'auteur précédent lorsqu'il diffère.

Reproduction CPU, sans Blender, renderer, Chromium ou réseau :

```sh
node scripts/author_dodges_v19.js
python tests/dodges_v19.py --report /tmp/dodges-v19-report.json
```

L'exporteur sait retirer uniquement son propre ajout avant de le reproduire ; il conserve le préfixe original et évite l'accumulation de clips et de buffers. Une seconde exécution complète a produit exactement les mêmes hashes pour les onze GLB, les deux provenances et le rapport de fabrication. Les anciennes versions sous `historique/` restent intactes.

## Vérifications exécutées et limites

Le test dédié compare les onze modèles au ZIP immuable de la 1.8, puis charge les vraies pistes dans Three.js, sans renderer. Il vérifie 44 clips, les semelles skinnées, la prise de fusil, le retour à la même pose, les trajectoires distinctes et 132 cas de déplacement aux fréquences 30/60/120 Hz. Il interrompt aussi des ancres de marche actives et répète des annulations pour rechercher une accumulation de correction. La production n'atteint aucune limite d'extension des membres dans son relevé de fabrication.

Mesures CPU du rapport `/tmp/dodges-v19-report.json` : dérive horizontale maximale pendant les fenêtres d'appui 1,62 mm ; minimum des semelles interpolées −0,625 mm ; écart de semelle au début/à la fin inférieur à 0,001 mm ; erreur maximale de main de support du fusil 0,008 mm. Les distances restent exactes à `1e-9` unité aux trois fréquences. Ces mesures évaluent le squelette, les semelles et l'intégration, pas l'acceptation artistique.

Régressions CPU exécutées : `tests/dodges_v19.py`, `tests/retarget_assets.py`, `tests/lame_motion_quality.py` et `tests/motion_attack_direction.py` réussissent. Ce dernier conserve zéro frame de direction erronée et zéro bascule parasite pendant les tirs sur les onze héros. `tests/roster_motion.py` réussit aussi pour les onze kits réels. La mise à jour de `tests/lame_reference.py` expose les 23 clips précédents plus les quatre nouveaux à l'atelier ; sa vérification navigateur appartient à la passe d'intégration coordonnée.

La comparaison réelle avant/après à vitesse 1× depuis la caméra de jeu, avec et sans son, en Haute et Léger, reste une revue distincte. Aucun GPU, capture du jeu, essai humain ou téléphone physique n'est revendiqué par ce travail CPU. Les pas arrière/latéraux et les transitions hérités restent les ressources précédentes, avec leur contrôleur d'appui ; cette production des esquives ne les présente pas comme de nouveaux clips. La parité demandée avec les meilleurs jeux AAA reste à évaluer sur l'ensemble du jeu selon les [critères d'acceptation](ACCEPTATION-AAA.md).
