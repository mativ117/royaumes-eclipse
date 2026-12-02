# Mouvements et pouvoirs — fabrication 1.10

## Changement perceptible recherché

L’esquive 1.9.1 parcourait entre 1,38 et 1,71 unité du monde selon le héros. La 1.10 agrandit réellement l’échappée, sans la simuler par un effet : la position du personnage parcourt la distance ci-dessous par le contrôleur de collision du jeu. Le départ et le freinage utilisent la même courbe progressive que les appuis animés.

| Héros | Distance 1.9.1 | Distance 1.10 | Durée 1.10 |
|---|---:|---:|---:|
| Lame | 1,712 | 3,0 | 0,43 s |
| Dernier Rempart | 1,498 | 2,8 | 0,43 s |
| Tireuse de Cendres | 1,498 | 2,8 | 0,43 s |
| Voltigeur | 1,712 | 3,2 | 0,42 s |
| Voleur | 1,712 | 3,2 | 0,42 s |
| Colosse | 1,624 | 2,5 | 0,50 s |
| Néant | 1,376 | 3,2 | 0,46 s |
| Éclipse | 1,712 | 3,0 | 0,46 s |
| Tisseuse | 1,712 | 3,0 | 0,44 s |
| Bergère | 1,712 | 3,0 | 0,44 s |
| Accordeur | 1,712 | 3,0 | 0,44 s |

Les quatre directions ont chacune une piste corporelle distincte. Les quatre familles d’appuis restent présentes : pas d’armes soutenues, pas de lame, déplacement drapé des lanceurs, transfert lourd du Colosse. Le pied en contact compense le déplacement du contrôleur ; les pieds en transfert ont une trajectoire levée. L’orientation de l’esquive est choisie au départ et ne change pas si la visée tourne ensuite.

La durée d’invulnérabilité reste plafonnée à 0,30 s ; les délais de recharge et les règles de dégâts restent ceux du jeu. Une animation plus longue n’accorde pas une invulnérabilité plus longue. Les balayages de collision courts, portes fermées et limites des sols continuent à limiter le déplacement.

## Gestes de pouvoirs

Chaque export ajoute `power_v110`, construit depuis la garde de l’équipement, sans reprendre le cycle d’appui de l’esquive. Les jambes restent plantées quand le personnage est arrêté ; en déplacement, le jeu conserve sa couche de locomotion. Les contacts et déplacements propres aux capacités restent pilotés par leurs règles existantes.

| Héros | Intention corporelle du nouveau geste |
|---|---|
| Rempart | Arme portée devant le buste, épaule et torse en appui derrière Bastion. Main de soutien maintenue. |
| Cendres | Charge de l’arme, poussée puis recul contenu. Main de soutien maintenue. |
| Lame | Engagement du buste et coupe croisée, puis retour dans la garde. |
| Voltigeur | Lame levée et bras libre en contrepoids ; le déplacement aérien reste celui du pouvoir. |
| Voleur | Ouverture des deux dagues en éventail. |
| Colosse | Charge et descente du marteau avec flexion profonde ; main libre accompagnant l’arme. |
| Néant | Faux ramenée vers le corps et main libre déployée. |
| Éclipse | Déploiement large des deux bras et du torse. |
| Tisseuse | Bâton orienté et main libre tirant la couture. |
| Bergère | Bâton et bras libre accompagnant un geste de protection. |
| Accordeur | Fourche avancée avec trois accents successifs. |

Ces gestes n’ajoutent aucun coup ou dégât. Les capacités natives à effet instantané gardent ce déclenchement ; leur geste montre l’engagement, le maintien puis la récupération. Le pouvoir du Voltigeur et les capacités qui déplacent le personnage doivent être revus dans leur séquence jouée, en plus de l’échantillonnage de la piste.

## Sources et compatibilité

- Source éditable : `assets/source/motion/MOTION-1.10.json` ; courbes, distances mondiales, durées et intentions des onze héros.
- Export reproductible CPU : `node scripts/author_motion_v110.js`. Il ajoute cinq pistes par héros et ne réexporte pas son art ou son squelette.
- Rapport de fabrication : `assets/source/motion/PRODUCTION-1.10.json` ; empreintes du générateur, source, préfixe binaire, art, anciennes pistes et exports.
- Les métadonnées `combatMotionV110` sont additionnelles. La calibration historique `motionCalibration`, les sources 1.9, les anciennes pistes et les archives restent intactes. Les anciens exports gardent leur fonctionnement de repli.
- L’exporteur et les courbes sont du contenu original du projet, sous la licence déclarée dans la source. Les licences et provenances antérieures des corps et équipements restent applicables et présentes dans `assets/characters/PROVENANCE.json`.

La référence indépendante est `historique/livraisons-zip/royaumes-eclipse-1.9.1-rc1-projet.zip`, chemins `docs/assets/characters/`. Le préfixe binaire complet, les matériaux, images, UV, maillages, peaux, nœuds et anciennes pistes sont comparés à cette archive gelée. Le nouvel export peut être relancé sans doubler les pistes : il retire uniquement son propre ajout avant de le reconstruire.

## Vérification et limites

Commande : `python3 tests/motion_v110.py --report /tmp/motion-v110-report.json`.

Le contrôle CPU utilise le vrai chargeur GLTF, le mélangeur Three.js, les points des bottes réellement déformés, la calibration du jeu, le déplacement natif et le contrôleur de collision. Il vérifie les 44 pistes d’esquive et 11 gestes de pouvoir, les distances mondiales à 30/60/120 Hz, les appuis, la récupération, la prise des fusils, les anciennes ancres de locomotion interrompues, les portes ouvertes/fermées et les bords de sol. La paume de soutien conserve sa position et son orientation relative à la poignée lorsque le fusil tourne.

Exécution CPU du 2 décembre 2026 : **PASS** sur les onze héros, avec 132 scénarios de distance et 99 scénarios de porte/limite de sol. La sélection native joue bien `power_v110` ; les jambes utilisent le geste planté à l’arrêt et la locomotion pendant le déplacement. Sur les échantillons, la pénétration maximale de semelle est de 0,000533 unité, la dérive maximale d’appui de 0,001544, l’écart maximal main/poignée de 0,000337 et l’écart d’orientation de 0,000461 radian. Un second export produit exactement les mêmes octets pour les onze GLB et leurs trois fichiers de métadonnées. Preuve détaillée : [motion-cpu.json](preuves/1.10/motion-cpu.json).

La conservation de l’art et la reproductibilité ne prouvent pas la qualité du mouvement. Les trajectoires restent une fabrication procédurale sur les rigs actuels, à revoir dans le jeu à vitesse normale pour chaque héros, dans les deux réglages et pendant le combat. Les transitions, le poids ressenti, la réponse humaine et la cadence sur téléphone physique restent des revues distinctes. Aucun résultat de ce contrôle ne certifie une parité AAA.
