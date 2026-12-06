# Séquence 6 · une ouverture jouée et une identité sonore

Production sans agents, maintien de la consigne de session. Budget confirmé : entièrement gratuit. La séquence 5 est gelée et conservée dans `historique/2.0-sequence-5/` ; sources complètes dans `388c050`, métadonnées et preuves distantes dans `e6080c2`. Ne jamais reconstruire la 1.10 ou les versions précédentes.

Fabrication : porte sculptée originale (`scripts/author_portal.py`, Blender éditable, GLB local), lumière d’environnement filtrée en une seule fabrication GPU au démarrage, ciel/matières/silhouettes repris ; Iria approche et touche la porte, appel/refus/incitation joués au temps de simulation ; conséquence physique du serment sur la porte et vrai retour de Lise par la rampe. Menu recomposé autour du vrai lieu. Les commandes et la caméra restent libres pendant l’ouverture.

Musique : partition originale à violoncelle, cordes, harpe, piano, cors graves et timbales ; rendu hors ligne avec FluidSynth et GeneralUser GS 2.0.3. Banque vérifiée, partition détaillée et licence dans `source/audio/`. Pas d’API ou synthèse instrumentale côté navigateur. Ne pas revendiquer les échantillons comme CC0 : seule la composition/les effets originaux le sont. Sons propres à l’appel, au refus, au mouvement de pierre et au Carillon.

Sources actives : `opening.mjs` possède les seuls événements de présentation ; `world.mjs` retourne les changements de collision ; l’application les applique à Rapier. `portal.mjs` anime les panneaux sans posséder la physique. `actors.mjs` résout le bras d’Iria après la pose ; aucun nouvel os ou morph facial n’est annoncé. La banque d’instruments et le Blender ne sont pas inclus dans le téléchargement du jeu.

Contrôles et publication : voir `VALIDATION.md`, `preuves/` et `PUBLICATION.json` ; ne pas confondre un ancien rapport 5 avec la publication 6. Les trois chapitres, onze héros, bot, LAN et sauvegardes de l’ancienne aventure restent accessibles. Le prochain chantier majeur demeure la fabrication du corps, des déformations et du jeu d’animation de la Lame, puis son extension aux autres personnages : une nouvelle connexion seule ne fabrique pas ces ressources.

Régression découverte et traitée : le lancement attendait toute la bibliothèque audio. Le jeu prend maintenant la main pendant le chargement, les sons d’entrée passent en priorité et les trois stems démarrent dès qu’ils sont prêts. Un fichier d’effet retenu ne bloque pas la partition ; un fichier retenu dans le parcours tactile ne doit pas bloquer les commandes. Une nouvelle rencontre réactive aussi tension/percussion après une libération.

Le mode Léger évite les reflets filtrés (shader d’environnement), avec mêmes géométrie, directions/couleurs, ombres, informations et règles. La PMREM est fabriquée une seule fois à la première demande de Détaillé, puis conservée. Le coût observé dans le navigateur logiciel n’est pas une mesure de cadence sur téléphone physique.

Publication vérifiée et gelée : `28aeec4`, workflow 47632159647, 119 fichiers conformes, commande tactile publique passée. Les quatre fabricants refusent l’écrasement. Passer à une nouvelle valeur de VERSION pour la prochaine fabrication.
