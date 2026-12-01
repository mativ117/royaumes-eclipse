---
name: royaumes-quality-pass
description: Appliquer une passe de qualité ciblée au jeu Les Royaumes de l’Éclipse, avec recherche primaire, asset éditable, intégration, comparaison à vitesse normale et régressions adaptées.
---

# Passe de qualité des Royaumes de l’Éclipse

Skill local au dépôt. Il doit être lu explicitement par l’agent ; sa présence ne crée pas de connecteur et ne forme pas le modèle. Il ne modifie pas les instructions globales. Les demandes et décisions déjà autorisées par l’utilisateur prévalent ; ne pas demander à nouveau une permission pour un choix couvert par le contexte.

## Activation

Utiliser pour une amélioration de rendu, personnage, animation, combat, niveau, narration, audio ou interface dans ce projet. Lire `design/REFERENTIEL-QUALITE.md` pour l’axe concerné et `design/WORKFLOW-QUALITE.md` pour la procédure complète. Ne pas recommencer une recherche déjà documentée sans raison de version, d’erreur ou de nouvelle question.

La [cible durable de qualité](../../EXIGENCE-QUALITE.md), précisée par l’utilisateur le 30 novembre 2026, exige **le même niveau de qualité que les meilleurs jeux AAA sur tous les aspects du jeu entier**. Une simple proximité ne satisfait pas cette cible. Appliquer les [critères d’acceptation](../../ACCEPTATION-AAA.md) à tous les héros, créatures, niveaux, animations, décors, systèmes, récit, audio et interfaces ; une référence réussie ne vaut pas finition de l’ensemble. Améliorer un défaut perceptible, puis documenter l’extension restante et les preuves réelles. Cette consigne ne garantit pas l’équivalence et ne permet pas de la déclarer à partir de tests seuls.

## Procédure

1. Définir le défaut vu par le joueur, sa référence comparative et un critère de réussite perceptible à vitesse 1×. Préserver Web PC/téléphone, mode léger, solo et bots hors ligne sans serveur cloud ni API, compatibilité des sauvegardes et archives intactes. Conserver les duels avec un bot tactique local et le LAN WebRTC direct expérimental avec appairage manuel entre PC/téléphones sans PC obligatoire ; son fonctionnement natif reste à prouver. Préserver les trois chapitres, les dix héros initiaux et le héros secret. Étendre l’exigence à tous les personnages en conservant la direction approuvée de la Lame.
2. Lire les fichiers responsables. Consulter une source primaire pertinente si le référentiel ne suffit pas ; enregistrer version, URL, date, point retenu et limite. Une source méthodologique d’un autre moteur n’autorise pas sa migration.
3. Capturer l’état réel avant modification. Mesurer le défaut approprié sans annoncer une mesure sur appareil physique à partir d’un navigateur simulé.
4. Produire une ressource source éditable et/ou un correctif ciblé. Vérifier licence/provenance des assets externes et éventuels coûts des outils avant usage. Conserver atlas, rig, durées et contacts à l’intégration ; séparer matériau, mouvement, collision et rendu dans le diagnostic.
5. Tester une référence convaincante avant d’étendre aux autres héros, créatures ou zones. Comparer depuis la caméra du jeu, à 1×, avec et sans son ; ralentir ensuite pour expliquer un défaut. Garder les concepts et les captures réelles clairement distincts.
6. Exécuter seulement les régressions pertinentes. Inclure un démarrage complet avec la boucle `requestAnimationFrame` native (menu sans campagne → sélection/défilement → jeu) dès que le rendu ou ses mises à jour changent ; contrôler le temps de simulation et des pixels réellement dessinés. Un test qui fige RAF ne couvre pas ce cycle. Dans cet environnement, lancer les tests GPU séquentiellement. Vérifier erreurs, ressources, chargements et cycle sélection → jeu → menu si concerné. Mesurer p95/p99 sur matériel identifié avant de revendiquer une cadence mobile.
7. Documenter résultat, sources, fichiers, tests réellement exécutés, revues artistiques et humaines, appareils mesurés, limitations et prochain travail. Mettre à jour la couverture et le statut des critères d’acceptation. La 1.8 et les livraisons suivantes restent des candidates tant que les preuves ne démontrent pas l’exigence ; une étiquette de version ne réalise pas le travail futur. Pour une publication déjà autorisée, terminer build, archive, déploiement et vérification distante ; ne pas laisser une simple proposition à la place du travail.

## Points d’attention

- Un test technique réussi ne valide ni l’esthétique, ni le plaisir, ni une durée humaine de partie.
- Ne pas inventer de score AAA, de pourcentage de parité ou de performance sur matériel non mesuré. Une limite ou une preuve manquante reste explicite ; elle ne devient pas un résultat par reformulation.
- Une augmentation de détails n’est pas un objectif sans fonction de silhouette, matière, composition ou lecture.
- Ne pas substituer une image générée au jeu réel pour prouver un progrès.
- Pour l’ancrage au sol, mesurer les vertices skinnés des semelles en repos et en mouvement dans le jeu et l’atelier. La hauteur de la cheville ne prouve pas le contact ; tenir compte de l’origine du modèle, du socle et des matrices de skin mises à jour comme au rendu.
- Pour les ombres, examiner les contacts et le mouvement. Pour les attaques, aligner intention, pose, trajectoire, dégâts, effets et son. Pour les menus, vérifier focus et méthode d’entrée autant que la disposition.
- Si une décision artistique nouvelle nécessite vraiment une réponse, poser une question précise et continuer le travail indépendant. La revue du résultat ne doit pas créer une approbation obligatoire supplémentaire pour les corrections déjà demandées.
