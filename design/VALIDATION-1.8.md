# Validation de la candidate 1.8-rc1

Clôture reprise le 29 novembre 2026. La production a commencé le 26 ; la dernière livraison publique était 1.7. Tests CPU et Chromium logiciel ne valident ni qualité AAA, ni appareils physiques, ni durée humaine de partie.

## Production et contrôles ciblés

- `render_pipeline_v18` : vrais octets des quatorze atlas, correction ciblée/idempotente, cartes de données intactes, sortie native et restauration d’état.
- `motion_attack_direction` : onze rigs, 99 cas, 30/60/120 Hz ; zéro frame directionnelle fautive et zéro bascule d’appui parasite après correction. La baseline et les limites sont dans `MOUVEMENT-1.8.md`.
- `quality_integration_v18` : quatorze vrais acteurs dans le moteur, outils/focus, rendu neutre Haute/Léger cohérent et compilation HDR.
- `interface_quality_v18` : vrais modules DOM sans GPU, 24 configurations, focus et cibles tactiles.
- `combat_audio_v18` : six PCM distincts, stéréo, une voix par contact, garde bornée, cap 16, pause/silence/nettoyage.
- `pages_publication` : artefact public borné, chemins et octets stables, aucune exposition des sources/ZIP, refus de symlink et d’écrasement.

Les douze suites de clôture passent le 29 novembre : `camera_direction_v16`, `interface_quality_v18`, `encounter_presentation_v16`, `combat_audio_v18`, `combat_feedback_integration`, `complete_campaign`, `render_complete`, `session_actors`, `lan_game`, `input_settings`, `interaction_visibility` et `story_sound`. Elles couvrent cadrage, 24 parcours DOM, signal audio, contacts réels, trois conclusions, formats et shaders, onze kits en duel, réseau simulé, remappage et fresques/colonnes. Les valeurs et limites sont conservées dans [CONTROLES-1.8.json](CONTROLES-1.8.json).

Sur la référence neutre réelle, les sorties Léger et Haute donnent toutes deux RGBA `(133,133,133,255)` ; Haute utilise trois passes et une cible HDR, Léger zéro post-passe. Ce résultat isole la conversion de sortie et ne mesure pas une égalité artistique des scènes avec bloom.

Les captures `r8` comprennent le jeu en Haute/Léger, l’atelier, portrait/paysage tactile et une courte séquence de tir en déplacement. Les rapports avant/après conservent empreintes et conditions. Les vidéos sont des simulations à pas fixe lues à vitesse normale, sans son ; aucune nouvelle écoute physique n’est annoncée.

Le test du paquet passe : deux constructions identiques, manifeste de chaque fichier contrôlé, workflow et sources inclus, secret et créatures chargés en autonome sans requête GLB. Les anciennes archives et les onze modèles de héros restent inchangés. La préparation réelle du site public passe également, sans ZIP/sources Blender et avec les anciens chemins HTML. Le relevé distant sera ajouté après déploiement, sans réécrire cette archive.

## Limites

Cible AAA ouverte, familles/boss et animations complètes encore à produire, géographie plane et présentation narrative à approfondir. Les PCM ne remplacent pas l’écoute ; les captures ne mesurent pas les FPS. Synchronisation LAN testée en mémoire, connexion native et téléphones non validés. Les sources et binaires des quatorze acteurs restent inchangés : la compatibilité d’encodage corrige leur lecture, pas la précision déjà perdue de certains atlas 8 bits.

Le paquet courant conserve les médias de revue historiques. Son plafond interne est de 101 000 000 octets, avec marge sous la limite GitHub de 100 Mio (104 857 600 octets) ; il ne faut pas confondre Mo décimaux et Mio. Les anciennes archives ne sont pas réécrites.

## Publication du 30 novembre

Code et workflow envoyés. Le contrôle strict des fichiers publics a passé HTML, modèles et médias, puis échoué sur `publication.json` (404) à cause du déploiement legacy concurrent. La migration allégée n’est donc pas validée. Le refus API de configuration (403) impose une action de l’administrateur ; le suivi et `PUBLICATION-1.8.json` distinguent cette étape des contrôles du jeu.
