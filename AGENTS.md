# Consignes du projet — Les Royaumes de l’Éclipse

## Chantier courant : Le Passage des noms

Lire **[refonte/2026/AGENTS.md](refonte/2026/AGENTS.md)**, sa version indépendante `refonte/2026/VERSION`, son README et sa validation avant de poursuivre la refonte. Ses sources sont dans `refonte/2026/web`, sa sortie dans `docs/passage-des-noms`, sa fabrication dans `refonte/2026/scripts/build.py`. Le `VERSION` racine reste celui de la campagne 1.10 gelée. Ne pas lancer les anciens `scripts/build.py` ou `scripts/package_release.py` pour fabriquer cette nouvelle route, ni modifier les exports/ZIP/HTML 1.10. La séquence n'a pas encore porté les trois chapitres, onze héros, bot ou LAN : ils restent dans la 1.10. Ne pas confondre l'intégration de cette référence avec l'achèvement de leur refonte.


## Exigence globale confirmée

**Clarification de l’utilisateur du 30 novembre 2026 : « on doit pas être proche d’un triple A, on doit être au même niveau sur tous les aspects ».** La cible est donc la parité de qualité avec les meilleurs jeux AAA pour **le jeu entier**, dans notre univers. Elle concerne tous les héros, ennemis, mouvements, combats, niveaux, décors, lumières et ombres, récit, mise en scène, musiques, effets sonores, interface, physique et performances PC/téléphone. Elle ne se limite pas à la Lame ou à une séquence de démonstration. Cette exigence ne prouve pas qu’elle est atteinte et ne garantit pas une équivalence automatique.

Lire [l’exigence durable](design/EXIGENCE-QUALITE.md) et les [critères d’acceptation](design/ACCEPTATION-AAA.md), puis les appliquer aux travaux suivants. Une séquence de référence sert à établir puis étendre une méthode ; elle ne réduit pas le périmètre final du jeu. La 1.8 et les livraisons suivantes restent des candidates à cette exigence tant que les preuves et revues correspondantes manquent ; un numéro de version ne termine aucun travail.

La reprise courante 1.9 est détaillée dans `design/AUDIT-PRODUCTION-1.9.md`, `design/COUVERTURE-1.9.md`, `design/VALIDATION-1.9.md` et `design/CONTROLES-1.9.json`. Les nouveaux exports de héros ajoutent quatre clips en préservant les octets de l’art, du rig et des anciennes pistes contre l’archive 1.8 ; conserver cette vérification lors des travaux suivants.

Le correctif courant `1.9.1-rc1` traite le démarrage sans campagne et impose le contrôle de la boucle native ; lire `design/VALIDATION-1.9.1.md` et `design/preuves/1.9.1/`. La 1.9 publiée est une archive gelée : ne pas la reconstruire ni l’écraser pour les correctifs suivants.

La livraison courante `1.10-rc1` poursuit les esquives/pouvoirs des onze héros, trois familles ennemies, les effets, l’interface et le budget de rendu. Lire `design/VALIDATION-1.10.md`, `design/COUVERTURE-1.10.md` et `design/REPRISE-1.10.md`. Les 55 pistes additionnelles doivent conserver intégralement le cohort 1.9.1 ; vérifier avec `tests/motion_v110.py`. Le test historique `dodges_v19.py` décrit sa calibration 1.9. Garder les validations et ZIP précédents gelés.

La 1.10 est désormais **publiée et gelée** (`b14107c`, workflow46807642775, `design/PUBLICATION-1.10.json`). Ne pas reconstruire/écraser son ZIP ou son HTML autonome après les rapports de publication ; passer à une nouvelle valeur de VERSION avant une prochaine fabrication.

## Reprise et continuité

- Identifier la version dans `VERSION` et le périmètre dans `README.md`. Lire `design/SUIVI.md`, la matrice de prise en charge de la livraison courante et son relevé de validation pour distinguer implémentation, vérification et travail restant.
- Lire les parties pertinentes de `design/REFERENTIEL-QUALITE.md` et `design/WORKFLOW-QUALITE.md`, ainsi que les notes et la provenance des ressources concernées. Réutiliser les recherches documentées ; les actualiser si la version, le défaut ou la mesure le justifie.
- Inspecter l’état réel du code et les changements locaux avant de reprendre. Ne pas annoncer une tâche terminée à partir d’une intention, d’un ancien rapport ou de la seule existence d’un test.
- Poursuivre les travaux déjà autorisés et les corrections nécessaires sans recréer une demande d’approbation. Poser une question seulement lorsqu’un choix nouveau et déterminant ne peut pas être résolu avec les décisions existantes, tout en avançant sur le travail indépendant.

## Choix à préserver

- Budget confirmé le 6 décembre 2026 : **entièrement gratuit**. Aucun achat, abonnement ou génération à crédits. Réutiliser les outils locaux et les ressources gratuites à licence compatible ; tout changement de cette contrainte nécessite un choix explicite de l’utilisateur.

- Jeu par lien dans le navigateur sur PC et téléphone ; pas de migration de moteur imposée.
- Aventure solo et bots utilisables hors ligne, sans serveur cloud ni appel API. Conserver les duels contre une IA tactique locale ainsi que le LAN WebRTC direct expérimental avec appairage manuel entre navigateurs du même réseau, y compris téléphone ↔ téléphone sans PC. Son fonctionnement natif reste à démontrer ; ne pas réintroduire les anciens modes inutiles. Les archives restent intactes.
- Détails visuels privilégiés avec réglage Léger. Une baisse de qualité doit préserver les informations, les contacts et les règles nécessaires pour jouer.
- Trois chapitres, dix héros disponibles au départ et un héros secret ; profils locaux, export/import, anciennes reprises et archives à conserver.
- Étendre explicitement le niveau de fabrication et de jouabilité de la Lame aux dix autres personnages, avec identité visuelle, gestuelle et pouvoirs propres.
- Direction de la Lame déjà approuvée. Univers noir/ambre, monumental et drapé ; les références artistiques guident une production originale. Leur niveau de qualité est la cible, sans le déclarer acquis à ce stade.

## Production et preuves

- Chaque passe doit améliorer un défaut perceptible de cohérence, lisibilité, sensation ou jouabilité. Davantage de particules, de polygones ou de ressources ne suffit pas.
- Conserver une source éditable, un export reproductible et la provenance/licence des ressources. Vérifier le résultat dans le jeu et l’atelier lorsqu’ils sont concernés.
- Comparer avant/après à vitesse normale depuis la caméra réelle du jeu. Distinguer concepts générés, captures du moteur et mesures techniques ; ne pas substituer une illustration à une preuve du rendu.
- Après toute modification du rendu ou de sa boucle, lancer un démarrage avec **requestAnimationFrame natif**, menu sans campagne → défilement/sélection → partie. Vérifier erreurs, progression du temps et pixels réellement rendus sur formats PC et téléphone. Les captures à boucle figée ne couvrent pas ce parcours.
- Exécuter les régressions appropriées au changement. Les tests GPU sont séquentiels dans cet environnement. Un test réussi ne valide ni l’esthétique, ni le plaisir, ni la durée humaine d’un niveau.
- Mesurer la cadence et les ressources sur un PC et un téléphone identifiés avant de revendiquer une performance matérielle. Un navigateur simulé ou WebGL logiciel ne prouve pas les performances d’un iPhone.
- Mettre à jour le suivi avec les axes et contenus couverts, les preuves réelles, les limites et le prochain travail. Garder la cible de qualité sur l’ensemble du jeu, y compris les héros, familles ennemies et zones encore provisoires.
- Évaluer chaque domaine selon les critères d’acceptation, avec jeu réel à vitesse normale, revue artistique, essais humains et mesures sur appareils identifiés. Ne pas inventer de score AAA, de pourcentage de parité ou de performance matérielle non mesurée.

Le skill `design/skills/quality-pass/SKILL.md` est une procédure locale réutilisable. Sa présence ne crée pas de connecteur cloud et ne forme pas le modèle.
