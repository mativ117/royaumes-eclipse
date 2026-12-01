# Correctif du démarrage 3D — 1.9.1-rc1

Signalement du 1er décembre 2026 : interface et boutons visibles sur téléphone, mais scène absente ; l’utilisateur signale aussi un aperçu vide. La source GitHub Pages est bien passée à `workflow`. Le signalement est traité comme un défaut de rendu, sans attendre un nouveau déploiement pour l’expliquer.

## Cause reproduite et correction

Avec le vrai `requestAnimationFrame`, la 1.9 appelle `updateChapterCompositionV19()` alors que `campaign` vaut encore `null` dans le menu. Lire `campaign.trialModels` provoque une exception avant le premier dessin ; la fonction ne programme donc pas le RAF suivant. Le bouton de départ reste utilisable et affiche le HUD, mais l’animation et le dessin ne reprennent pas. Le contexte WebGL du cas reproduit n’est pas perdu.

La lecture accepte maintenant ce menu sans campagne. Le monde principal ne se dessine plus derrière le menu opaque `opening-v19`, même lorsque l’aperçu est hors écran ; le RAF, l’audio et les observateurs du vrai studio continuent. L’aperçu garde son propre dessin et est vérifié lors du lancement. Un horodatage RAF antérieur à la remise à zéro du lancement ne peut plus rendre l’accumulateur de simulation négatif : le delta est borné à zéro.

Aucune modification des profils, des clés de sauvegarde, des modèles, clips, règles de combat ou niveaux. La version 1.9 et ses archives restent gelées ; le correctif dispose d’une nouvelle archive 1.9.1.

## Preuves et portée

`tests/startup_render_loop_v191.py --baseline` charge le vrai HTML de `bd1a478`, avec les mêmes GLB. Il reproduit le message `Cannot read properties of null (reading 'trialModels')`, le RAF principal arrêté et les pixels vides. Le baseline est un échec attendu documenté, pas un succès de fonctionnement.

Le test corrigé conserve la boucle native : chargement du studio, vérification de son modèle et de ses pixels, défilement du menu alors que la campagne est nulle, départ, temps de jeu, pixels du monde, déplacement et pause/reprise. Aucun remplacement de RAF, aucun appel manuel à `update`, `frame` ou `renderPresentation`. Formats visés : téléphone 390×844/DPR 3 Haute, PC 1000×700/DPR 1 Haute, téléphone 844×390/DPR 3 Léger. Le rapport final indique les cas réellement passés.

Le contrôle CPU des décors vérifie aussi le menu sans campagne, les mêmes collisions et le nettoyage des ressources. La procédure de qualité et les instructions du dépôt exigent désormais un démarrage avec la boucle native après tout changement de rendu. Les anciens contrôles à boucle figée avaient manqué cette phase du cycle de vie ; ils ne suffisent pas à certifier un démarrage complet.

[Preuves avant/après et boucle native](preuves/1.9.1/) · [Publication](PUBLICATION-1.9.1.json).

Ces essais utilisent Chromium logiciel et des formats tactiles simulés. Ils ne constituent pas une mesure de performance ni une vérification d’un iPhone physique ou de Safari natif. Aucune parité AAA supplémentaire n’est revendiquée par ce correctif.

## Clôture de publication

La 1.9.1 est servie par GitHub Pages et son HTML, ses dix-sept modèles, ses médias et son ZIP correspondent aux octets locaux. Le manifeste allégé est présent et Source utilise bien GitHub Actions. Le test public avec RAF natif passe en format téléphone 390×844/DPR 3 Haute, aperçu et scène dessinés, temps/déplacement et pause/reprise vérifiés. Les trois formats locaux ont passé le même parcours.

La première exécution a envoyé l’artefact avec succès, puis sa découverte immédiate côté déploiement a retourné zéro artefact ; les métadonnées sont devenues disponibles ensuite. Une seule relance normale du workflow a réussi. Le relevé conserve les deux identifiants. Le paquet gelé n’est pas réécrit par les rapports distants ajoutés après publication.
