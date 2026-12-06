# Consignes — route de refonte 2026

Ces consignes complètent les instructions de la racine du dépôt pour le dossier `refonte/2026/` et sa route générée `docs/passage-des-noms/`.

## Versions et préservation

- Lire `README.md`, `REFONTE.md`, `VERSION`, les preuves courantes et le code avant de reprendre. Distinguer une intention de la fabrication et des contrôles réellement présents.
- La route courante est `2.0-sequence-6`, définie dans `refonte/2026/VERSION`. Le `VERSION` de la racine décrit l’aventure 1.10 gelée ; il ne sert pas au constructeur de cette route. Après publication, une nouvelle fabrication doit incrémenter la version de la refonte avant construction ; les rapports de publication seuls ne reconstruisent pas la livraison gelée.
- **Ne pas exécuter `scripts/build.py` ni `scripts/package_release.py` pour fabriquer cette séquence.** Ils concernent la livraison historique et pourraient reconstruire des fichiers gelés. Ne pas réécrire les ZIP ou HTML autonomes publiés de la 1.10 et des versions antérieures.
- Conserver `docs/index.html`, les sources et exports partagés 1.10, les licences, provenances et sauvegardes. Une copie de personnage ou de matériau destinée à une nouvelle fabrication doit être distincte de son export gelé.
- Les trois chapitres, dix héros initiaux, le héros secret, le bot local et le LAN expérimental restent dans le périmètre final. Leur accès historique doit rester disponible tant que leur port n’est pas fabriqué et vérifié. La nouvelle séquence ne les présente pas comme déjà portés.

## Sources et construction

Le seul constructeur de cette route est :

```sh
python3 refonte/2026/scripts/build.py
```

Il assemble `web/index.html` avec le moteur fourni par le dépôt, conserve les modules Web séparés, copie les ressources et écrit un manifeste dans `docs/passage-des-noms/`. Modifier les sources ; ne pas corriger à la main leur sortie générée. Vérifier les URLs relatives et le chargement des ressources avec la route complète `/docs/passage-des-noms/`.

`core/serment.mjs` possède les résolutions et leurs conséquences. `web/combat.mjs` possède phases, contacts, posture et dégâts. `web/physics.mjs` possède support et collisions. Les adaptateurs d’acteurs, effets, son et interface consomment les états et événements ; une décision de visibilité ne modifie pas la solidité. Conserver l’autorité unique de chaque règle.

Les données d’animation suivent le déplacement et les contacts résolus. Une nouvelle animation annoncée doit être réellement distincte et examinée en jeu. Les anciens atlas ont un traitement colorimétrique particulier : conserver la distinction entre héros hérités et nouvelles créatures, sans retaguer les cartes de données.

Les paramètres et le point de reprise de la séquence utilisent leurs espaces de stockage propres. Ne jamais écraser ou migrer silencieusement les profils 1.10. Conserver les validations, la reprise après erreur et le lien vers l’ancienne aventure. Aucun serveur, compte, appel API ou service payant supplémentaire n’est implicite.

## Contrôles

Exécuter les contrôles pertinents selon les modifications ; les commandes ci-dessous partent de la racine du dépôt :

```sh
node refonte/2026/core/serment.test.mjs
node refonte/2026/tests/combat.mjs
node refonte/2026/tests/targeting.mjs
node refonte/2026/tests/presentation.mjs
node refonte/2026/tests/performance.mjs
node refonte/2026/tests/camera.mjs
node refonte/2026/tests/boundaries.mjs
node refonte/2026/tests/occlusion.mjs
node refonte/2026/tests/effects.mjs
node refonte/2026/tests/physique.mjs
node refonte/2026/tests/navigation.mjs
node refonte/2026/tests/acteurs.mjs
node refonte/2026/scripts/test_audio.mjs
python3 refonte/2026/scripts/check_audio.py
python3 refonte/2026/tests/interface.py
```

Les tests d’interface doivent garder le GPU désactivé. Les contrôles de navigateur qui rendent réellement le jeu sont **séquentiels**, sans autre test GPU en parallèle. Servir d’abord `docs` sur le port attendu par le test local :

```sh
python3 -m http.server 8765 --directory docs --bind 127.0.0.1
python3 refonte/2026/tests/browser.py --scenario desktop
python3 refonte/2026/tests/browser.py --scenario phone
python3 refonte/2026/tests/browser.py --scenario landscape
python3 refonte/2026/tests/browser.py --scenario contact
```

Le serveur occupe son propre terminal ou processus. Les scénarios de démarrage conservent le RAF natif et vérifient menu → scène → commandes → pause/reprise, erreurs et pixels. Le scénario de contacts est contrôlé séparément ; il ne remplace pas ces démarrages. Après déploiement, ajouter `--public` à un scénario `desktop`, `phone` ou `landscape` permet le contrôle sur la route publiée. Le scénario `contact` reste un contrôle local distinct.

Examiner une séquence entière dans le vrai moteur à vitesse normale, avec et sans son ; employer le ralenti pour le diagnostic. Conserver conditions, captures, version et limites. Une réussite CPU/DOM ou Chromium logiciel ne certifie ni esthétique, ni plaisir, ni durée humaine, ni cadence physique ou connexion LAN native. Mesurer les appareils identifiés avant de revendiquer des performances et garder les écarts de qualité ouverts sur tout le jeu.


## Régression tactile à conserver

Un `blur` de fenêtre visible n’est pas une mise en arrière-plan sur téléphone. Ignorer les événements d’élément et garder le toucher propriétaire ; `visibilitychange` avec `document.hidden` reste une vraie pause. Sur PC, confirmer la perte de focus avant d’arrêter. Les tests doivent couvrir joystick + attaque + regard, `pointercancel`, relâchement, focus visible, vraie visibilité et pause manuelle. Le test Chromium injecte `blur` pendant des touches natives : ne pas le présenter comme une reproduction physique de Safari.

La séquence 1 et ses preuves sont conservées dans `historique/2.0-sequence-1/` avec les commits de fabrication. `presentation.mjs` possède l’inertie de commande et le budget de résolution, sans modifier les règles du combat ou de la physique. Une intention tamponnée d’esquive ne déclenche des effets qu’à son démarrage réel. Garder la synchronisation des avertissements avec leur source et retirer une menace annulée.


## Prise en main à préserver

Conserver le glisser de caméra sur Attaque/Garde, les annulations sans relâchement d’attaque, la neutralisation des entrées lors d’une pause et la priorité des touches explicites sur les alias. Le premier combat reste inactif jusqu’à confirmation après lecture ; ne pas remettre Sorel ou l’apprentissage sous une attaque automatique. Le ciblage ne prend pas de nouvelle cible à travers le couvert et respecte le regard manuel. Une fiche de posture ne promet une libération qu’aux acteurs possédant réellement un serment.

Le test `tests/first-encounter.py` utilise la vraie boucle et les touches ordinaires, sans téléportation. Le lancer localement après le build ; ajouter `--public` seulement après déploiement. Les diagnostics `audit-*` restent volontairement liés à la séquence 2 et sont historiques. Ne pas traiter leurs assertions de reproduction de défauts comme de nouveaux critères d’acceptation.

## Fabrication de la distribution

Les quatre créatures actives de la séquence 4 sont propres à cette route (`assets/cast/`), avec sources Blender dans `source/cast/` et générateur `scripts/author_cast.py`. Ne pas remplacer les anciens GLB partagés. `performance.mjs` ajoute poids et réactions après la pose animée, sans modifier collisions ou dégâts ; chaque pose de base doit être rétablie avant cette couche pour éviter les déformations cumulatives. Les contacts d’animation ennemis se calent sur `attackHitAt` fourni par le combat. Garder les jambes en locomotion dès que le déplacement réel existe, même pendant un engagement de lame.

## Caméra et limites du monde

`camera.mjs` possède la distance et la collision de caméra ; garder le FOV constant, un volume adapté au plan proche, la contraction sûre contre les murs et le retour limité après dégagement. Les exclusions de rôles sont propres à cette requête : elles ne retirent aucune collision de personnage ou de combat.

`occlusion.mjs` est un traitement de premier plan : il doit s’arrêter au plan du héros. Ne jamais rendre invisibles les sols ou la couverture devant lui. Les masques sont portés par les géométries regroupées ; ne pas créer un matériau transparent et un appel de rendu par poteau. Les shaders d’ombre et Rapier restent solides. Contrôler aussi les piliers décoratifs non collidables et le contrepoids.

Les limites des terrasses proviennent des mêmes supports que la physique. Préserver les ouvertures de la rampe, des marches, du refuge et des deux routes. Le garde-corps du pont brisé au dernier palier suit le même état visuel et physique. Les tests de frontières et navigation sont requis après toute modification de ces données. La revue caméra place des poses connues dans le vrai niveau ; elle ne remplace pas le démarrage natif.

## Ouverture, porte et musique — séquence 6

`opening.mjs` consomme le temps fixe de simulation : pas de minuterie murale, caméra imposée, pause ou dégâts. La porte sculptée possède sa source dans `source/environment/`, son fabricant et sa provenance. Ses panneaux se retirent dans les montants ; les changements de collision de `setNameDoorState` sont appliqués par l’application. Garder les montants solides et le détour de Lise devant eux. Exécuter `tests/narrative-physics.mjs` après changement de ces données.

L’environnement lumineux (`lighting.mjs`) se filtre une fois au démarrage. Ne pas recalculer la PMREM par image ou au changement de qualité. Le mode Détaillé reçoit ces reflets ; le mode Léger évite la PMREM et son shader de reflets, en gardant directions/couleurs, géométrie, ombres, informations et règles. La PMREM est fabriquée à la première demande de Détaillé, puis conservée pour les changements suivants.

La partition instrumentale est rendue hors ligne via FluidSynth/GeneralUser GS. Conserver banque, licence, empreinte et partition sous `source/audio/`, hors du téléchargement du navigateur. Les échantillons ne sont pas CC0 ; composition et effets originaux le sont. Le fabricant audio, celui de la porte et le constructeur refusent de reconstruire une version publiée.
