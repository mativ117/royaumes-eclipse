# Validation — 1.10-rc1

## Changement effectivement fabriqué

La 1.9.1 publique est la référence gelée. Cette passe remplace les anciens cônes Oracle/Sentinelle/Porteur par trois familles skinnées originales, allonge les esquives des onze héros à 2,5–3,2 unités et ajoute un geste de pouvoir propre à chacun. Elle remplace les grandes bulles/anneaux visuels d’action par des formes liées aux acteurs, tirs et effets réellement présents. Les dangers de sol et interactions gardent leurs signes de gameplay.

Le HUD mobile est réduit à environ 121 px, le sous-titre automatique à 54 px. Les détails, avis complets, commandes remappables et relectures restent accessibles. Les animations ennemies reçoivent le vrai delta ; les modèles Oracle et Porteur suivent aussi leurs coordonnées lors d’une approche/repoussement.

Le reflet, les sous-arbres visuels hors champ et la résolution sont désormais budgétés. Les règles, PV, contacts, cooldowns et sauvegardes restent natifs ; l’échappée d’esquive est volontairement augmentée, son invulnérabilité demeure plafonnée à 0,30 s.

## Contrôles

- Mouvements CPU stricts : 44 esquives, 11 pouvoirs, 132 déplacements à 30/60/120 Hz, 99 cas de portes/limites ; conservation de l’art/rig/anciennes pistes et du préfixe binaire1.9.1, export reproductible. Voir `preuves/1.10/motion-cpu.json`.
- Familles CPU : atlas/UV/provenance réels, semelles skinnées, contacts natifs, neuf cycles de création/pose/dégâts/mort/nettoyage, anciennes silhouettes masquées et géométries partagées préservées. Régressions des boss et autres familles. Voir `preuves/1.10/familles-source/` et `familles-hooks-cpu.json`.
- Interface :14 cas compacts et24 dispositions historiques, focus, boutons44 px, remappage, sous-titre/Lire/Réponse, retraite et relecture. Ce sont des contrôles DOM, sans note artistique.
- Effets : onze kits, neuf formes persistantes, vrais tirs, poussière liée au mouvement, budgets et nettoyage ; deux lots graphiques au maximum par rendu de scène.
- Rendu : comptages complets du vrai moteur avec tous les passages ; voir `RENDER-WORK-1.10-before.json` et `RENDER-WORK-1.10-after.json`. Les horodatages contrôlés et SwiftShader ne mesurent pas les FPS d’un appareil physique.
- Comparatifs : images et vidéos sur `docs/gestes-et-creatures.html`, conditions et empreintes dans `CAPTURES-COMBAT-1.10-{before,after}.json`. Les PV du fixture sont 400/500, les quatre secondes sont rejouées à vitesse 1×, sans son ; ce n’est ni une mesure d’équilibrage ni une écoute du mix.

La clôture locale et la publication sont consignées ci-dessous après exécution. Aucun échec non résolu ne doit être reformulé comme un succès.

## Limites de qualité

Les ressources demeurent procédurales et le drapé, les transitions, la manipulation fine, les réactions et le poids demandent encore une revue de chaque héros/famille en partie humaine. Cette passe ne refait ni les trois chapitres, ni le lore, ni le mix. Cadence et latence sur PC/téléphone identifiés, Safari physique, durée humaine des chapitres et appairage LAN natif entre téléphones restent à vérifier. Les tests ne certifient pas la parité AAA. Voir `COUVERTURE-1.10.md` pour le travail restant par domaine.

## Clôture locale du 2 décembre

Les contrôles ciblés passent ; leur liste et leurs limites sont dans `preuves/1.10/CONTROLES.json`. Le démarrage natif local passe en portrait390×844/DPR3 Haute, PC1000×700/DPR1 Haute et paysage844×390/DPR3 Léger : aperçu réellement dessiné, menu sans campagne, temps, pixels du monde, déplacement et pause/reprise. Ce relevé précède le dernier renforcement des arêtes du Bastion ; les captures d’action suivantes utilisent sa fabrication finale. Le parcours public final est à consigner séparément.

Le vrai jeu construit vérifie les quatre nouvelles esquives de la Lame, les trois boss et leurs contacts/récupérations/morts, compilation Haute/Léger et nettoyage ; les interactions avec la fresque passent depuis quatre approches. Export/import, reprises, secret et paramètres sont conservés. Deux contextes de jeu passent aussi les échanges validés hôte/invité avec un transport en mémoire : cette réussite ne valide pas WebRTC natif ou le Wi-Fi.

Les appels complets de dessin moyens passent de660 à444 dans l’Atrium et de211 à171 dans la Nef, même résolution. Les rapports conservent les dix-huit échantillons par scène. Le remplacement des modèles peut coûter davantage par acteur proche ; les chiffres ne constituent pas une mesure de FPS.

Les captures tactiles sont réalisées dans un vrai contexte mobile simulé, scène préparée avant la prise de vue ; les combats utilisent un contexte PC séparé. La référence avant est relue directement depuis le ZIP1.9.1 immuable, y compris ses propres modèles. La trajectoire mesurée du Rempart passe de1,498 à2,8 unités en0,43 s ; cette durée reste celle du geste, pas une fenêtre d’invulnérabilité supplémentaire.

Le client LAN conserve encore certains anciens visuels répliqués de projectiles/effets persistants ; le présent chantier de formes d’action concerne leur propriétaire de simulation. Le bot local et les règles réseau restent utilisables. Cette limite visuelle est un travail ouvert, pas un mode ajouté ni une équivalence artistique annoncée.

## Publication vérifiée

La 1.10 est publiée par le workflow GitHub Actions46807642775, réussi pour `b14107c05c3fc10e7b4ca88abeef01345c234abf`. Le HTML public, les onze héros, les neuf créatures, les pages et dix-huit médias courants correspondent aux octets locaux. L’artefact public fait594481322 octets. Le ZIP éditable déterministe fait102176924 octets, sous la limite GitHub de100 Mio ; les seules omissions sont sept anciens PNG1.9.1 déjà conservés dans le dépôt et sur Pages, tracés dans le manifeste. Toutes les sources Blender, licences, animations et preuves1.10 restent dans le paquet. Les archives antérieures n’ont pas changé.

Le dernier contrôle public avec RAF natif passe en390×844/DPR3 Haute sur le code final : aperçu, scène, pixels, temps, déplacement et pause/reprise. Voir `preuves/1.10/startup-public.json`, `PUBLICATION-1.10.json` et les comparatifs du moteur. Ce navigateur reste Chromium/SwiftShader, et non un iPhone physique. Les écarts artistiques, audio, de réseau natif et de mesure matérielle restent ceux de la matrice.

L’archive1.10 publiée est gelée ; les rapports distants ajoutés ensuite dans le dépôt ne la reconstruisent pas. Une nouvelle fabrication doit commencer par une nouvelle version.
