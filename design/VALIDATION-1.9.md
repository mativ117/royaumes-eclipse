# Validation de la candidate 1.9-rc1

Production le 30 novembre 2026, clôture le 1er décembre. La cible AAA concerne l’ensemble du jeu et reste ouverte. Les preuves techniques sont séparées de la revue artistique, du plaisir, de la durée humaine et des performances sur matériel identifié.

## Production intégrée

- Trois boss originaux, six clips chacun, atlas sRGB conformes, sources Blender et export reproductible. Leurs contacts suivent l’IA native, avec une erreur CPU maximale observée de 26,7 ms à 30/60/120 Hz. Les réactions n’annulent pas les préparations et la mort conserve son clip plutôt que l’ancien fade de 0,8 s.
- Quarante-quatre nouvelles esquives, quatre par héros, six familles gestuelles. Cent trente-deux scénarios physiques à 30/60/120 Hz : dérive d’appui maximale 1,62 mm, semelle interpolée minimale −0,625 mm, prise du fusil et endpoints contrôlés. Comparaison indépendante à l’archive 1.8 : corps, matériaux, images, UV, rig et anciennes pistes exactement préservés.
- Nouvelle composition du lancement, vrai héros 3D plus grand, trois lieux et onze promesses ; paroles et conclusions liées aux événements. Sept formats de menu et cinq formats de studio contrôlés en DOM, cibles 44×44 ; commandes natives et focus conservés.
- Piles cannelées, lanternes minérales, voiles/racines/côtes propres aux chapitres. Nouvelles compositions hors navigation, mêmes colliders, suppression des volumes du colosse qui traversaient le pont.
- Contacts métal/pierre/vide propres aux trois boss, un propriétaire sonore par impact et plafonds conservés. Contrôle PCM/stéréo, sans écoute physique revendiquée.

Le [dossier de preuves](preuves/1.9/) retient les rapports CPU, DOM, PCM, moteur et LAN simulé. Les commandes, résultats et périmètres sont consolidés dans [CONTROLES-1.9.json](CONTROLES-1.9.json). Les nouveaux gestes sont vérifiés techniquement ; cela ne valide pas la finition artistique de tous les personnages.

## Revue depuis le jeu réel

Les captures avant/après r9 montrent la page de départ, l’arrivée, le Jardin, le Convoi et les trois boss avec le même héros, la même caméra et le réglage Léger. Les vidéos de deux secondes sont des simulations à 120 Hz relues à 24 images/s, sans son, avec invulnérabilité de contrôle : comparaison d’une préparation/attaque/esquive, pas une partie humaine ni une mesure de FPS. La capture du menu rend explicitement son vrai studio après chargement ; la vue téléphone est une sélection après défilement, décrite dans son relevé.

[Avant](CAPTURES-PRODUCTION-1.9-before.json) · [Après](CAPTURES-PRODUCTION-1.9-after.json) · [Comparatifs publics](https://mativ117.github.io/royaumes-eclipse/docs/gestes-et-creatures.html?v=1.9-rc1).

Revue visuelle du responsable : les trois boss ont des masses et visages distincts ; l’ancien assemblage conique disparaît. Le raccord tête/pont était incorrect et a été corrigé après inspection. Le studio accordait trop de place aux commandes et a été recadré. Les sols restent visiblement répétitifs, les arbres/huttes et certains ennemis sommaires, les drapés peu vivants. Les nouveaux modèles constituent une fabrication stylisée intermédiaire, pas une équivalence aux références AAA.

## Régressions et limites

Les contrôles portent sur les trois chapitres/conclusions, onze kits, reprises, secret, atelier, interactions de fresque, collisions de colonnes, remappage, bot et LAN simulé. Les anciens tests qui supposaient les réglages toujours dépliés ou forçaient directement un état de lancement ont été adaptés aux contrôles réels et au propriétaire de chargement ; les assertions de sécurité et de sauvegarde sont conservées.

Les fichiers historiques, les sources éditables et licences sont conservés. Le paquet courant stocke un seul exemplaire des GLB identiques et restaure les exports de travail manquants au build. La validation du paquet contrôle ses octets, sa reconstruction déterministe et son mode autonome sans requête de modèle.

Non acquis : revue humaine de l’expérience complète avec/sans son, durée de 10–15 minutes par chapitre, mesures PC/téléphone identifiés, natif WebRTC entre téléphones, musique finale et parité AAA. Le renderer logiciel vérifie des shaders et des comportements, pas la cadence d’un appareil. Les données `renderer.info` du relevé représentent sa dernière passe, pas un total de frame.

La [couverture par domaine](COUVERTURE-1.9.md) et l’[audit de production](AUDIT-PRODUCTION-1.9.md) gardent les écarts et le prochain chantier majeurs.

Clôture du paquet : deux archives identiques reconstruites, octets du manifeste et intégrité des anciennes versions contrôlés. Le vrai HTML autonome charge les onze héros (secret inclus), les deux créatures distantes et les trois boss embarqués sans requête GLB. Le test de préparation publique passe. Les captures finales PC/téléphone et leurs empreintes sont conservées ; la vérification distante est publiée séparément dans `PUBLICATION-1.9.json`.

## Publication vérifiée le 1er décembre

Le commit de jeu `bd1a478` est publié. HTML, onze modèles de héros, six modèles de créatures/boss, dix-sept médias r9 et ZIP correspondent aux octets locaux. Le ZIP gelé fait 85 858 702 octets ; son SHA-256 est conservé dans `PUBLICATION-1.9.json`. Aventure publique, atelier 27 clips et duel/bot avec lobby LAN non appairé passent. Le contrôle de texte du smoke public vise désormais la nouvelle ouverture affichée. Les rapports distants et cet ajustement de QA suivent le paquet gelé, sans le réécrire.

Les deux déploiements ont réussi, mais le legacy a ensuite supprimé le manifeste de l’artefact allégé. Le jeu reste vérifié ; la migration Pages vers **GitHub Actions** reste ouverte et nécessite le réglage administrateur décrit dans le relevé. Aucun fonctionnement LAN natif ni appareil physique n’est déclaré validé.
