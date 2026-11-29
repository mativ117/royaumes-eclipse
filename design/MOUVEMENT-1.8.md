# Mouvement 1.8 — conserver les pas orientés pendant le combat

Passe ciblée sur la base publiée 1.7-rc1 (`1e55ed8d2afedb245f159bdc2f49fc5dbc86d204`), le 26 novembre 2026. Les onze héros utilisent le même contrôleur de locomotion calibrée. Cette correction ne remplace aucun clip ou modèle et ne constitue pas une animation complète de niveau AAA.

## Défaut reproduit

Séquence de référence : se déplacer latéralement ou en arrière à 1,5 unité/s, visée fixe, puis tirer en conservant exactement le déplacement. Le joueur devait conserver ses pas orientés pendant que le haut du corps tire.

Dans `lameLocomotion`, le choix `walk_back` / `strafe_left` / `strafe_right` était entièrement à l'intérieur de `if(!busy)`. Dès qu'une attaque commençait, `busy` devenait vrai : le bas du corps reprenait donc le `walk` / `run` frontal transmis en entrée. Cela arrivait aussi pendant les récupérations de mêlée qui avaient déjà libéré les jambes.

Les pas orientés hérités emploient le contrôleur analytique d'appui ; la marche frontale utilise les contacts source. Un tir provoquait ainsi une bascule artificielle de contrôleur, réinitialisait la phase et les ancres des pieds, puis provoquait la bascule inverse à sa fin. La visée et les dégâts n'expliquent pas cette rupture : elle se reproduit avec des positions, vitesses et angles identiques.

## Correction

Dans `src/lame-motion.js`, la direction des jambes est sélectionnée à partir du déplacement réel avant le filtre des gestes occupés. Le filtre continue de supprimer les transitions de départ, arrêt et pivot pendant une action. Le chemin d'intégration existant conserve ensuite les jambes propres aux attaques engagées, sauts et esquives ; lorsqu'une récupération autorise le déplacement, il reçoit maintenant le bon cycle orienté.

Le correctif couvre le joueur et `poseDuelActor` par leur appel existant au même contrôleur. Le joueur LAN utilise aussi ce chemin ; aucun nouveau hook, message réseau ou champ de sauvegarde n'est introduit. Le module historique des anciens compagnons conserve son propre choix de jambes, hors du périmètre des modes actuels.

Les fenêtres, durées, distances, vitesses, kits et métadonnées de calibration ne sont pas modifiés. Les alias directionnels et leur IK analytique restent identiques ; aucun nouveau pas latéral ou geste d'esquive n'est annoncé.

## Mesures CPU avant/après

`python tests/motion_attack_direction.py` charge les onze vrais GLB avec Three.js et le contrôleur de production, sans renderer, images, navigateur ou réseau. Il compare des déplacements identiques avec et sans attaque dans trois directions (gauche, droite, arrière), à 30, 60 et 120 Hz : 99 scénarios. Les tirs utilisent les durées réelles ; les mêlées conservent leurs jambes engagées puis vérifient leur récupération lorsqu'elle existe dans `attack1`.

| Mesure | Avant | Après |
|---|---:|---:|
| Frames de tir/récupération choisissant un cycle frontal à tort | 2 823 / 2 823 | 0 / 2 823 |
| Bascules parasites du contrôleur d'appui à l'entrée du tir | 45 | 0 |
| Écart maximal entre positions de cheville avec/sans tir, mêmes entrées | 79,63 cm | < 0,001 mm |
| Hauteur minimale du support rigide de semelle | −0,495 mm | −0,495 mm |

L'écart de cheville compare deux trajectoires complètes synchronisées : il ne désigne pas un saut de 79 cm en une image. Les cinq héros à distance sont couverts par cette comparaison. Lame, Voleur et Colosse bénéficient également de la correction pendant la récupération d'`attack1`. Voltigeur, Néant et Éclipse restent engagés jusqu'à la fin de ce clip : le test contrôle leurs jambes d'attaque sans inventer de fenêtre de récupération supplémentaire. Les 72 scénarios concernés échouent avant la correction ; les 27 scénarios de ces trois dernières mêlées préservent leur comportement engagé.

Rapports réellement produits dans l'environnement de travail : `/tmp/motion-attack-direction-before.json`, `/tmp/motion-attack-direction-after.json`. Le nouveau test écrit son rapport même en cas d'échec. Une copie du contrôleur avant correction est conservée pour la comparaison dans `/tmp/lame-motion-before-1.8.js`.

Régressions exécutées et réussies :

- `python tests/motion_attack_direction.py --report /tmp/motion-attack-direction-after.json` : 99 scénarios, continuité des jambes en tir, direction en récupération et engagement conservé.
- `python tests/lame_motion_quality.py` : cadence, appuis, semelles skinnées, engagement/récupération, transitions courtes et esquive de la Lame ; sortie `/tmp/lame-motion-quality-1.8.json`.
- `python tests/roster_motion.py --report /tmp/roster-motion-1.8.json` : onze modèles réels, appuis et semelles skinnées, équipement, fenêtres et distances d'esquive aux trois fréquences.
- `git diff --check`.

## Références et limites

La passe réutilise les recherches déjà documentées dans [Mouvement 1.4](MOUVEMENT-1.4.md) et le [référentiel, mouvement](REFERENTIEL-QUALITE.md#2-mouvement-attaques-et-sensations) : synchronisation et filtrage des couches d'animation, conservation de la phase et corrections d'appui bornées. La séparation haut/bas du corps est déjà implémentée ; le défaut vient de la sélection du cycle. Aucun nouvel asset ou outil externe, changement de moteur ou capture de mouvement.

Ces contrôles CPU ne prouvent ni le rendu, ni le confort, ni une cadence sur matériel. La comparaison depuis la caméra réelle à vitesse normale, avec et sans son et dans les deux qualités, reste à effectuer au créneau GPU coordonné de la livraison. La continuité des pieds en tir est corrigée techniquement ; la qualité artistique des pas directionnels hérités, du freinage, des pivots et des onze esquives reste à poursuivre.
