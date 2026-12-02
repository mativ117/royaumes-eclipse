# Validation — 1.10-rc1

## Changement effectivement fabriqué

La 1.9.1 publique est la référence gelée. Cette passe remplace les anciens cônes Oracle/Sentinelle/Porteur par trois familles skinnées originales, allonge les esquives des onze héros à 2,5–3,2 unités et ajoute un geste de pouvoir propre à chacun. Elle remplace les grandes bulles/anneaux visuels d’action par des formes liées aux acteurs, tirs et effets réellement présents. Les dangers de sol et interactions gardent leurs signes de gameplay.

Le HUD mobile est réduit à environ121 px, le sous-titre automatique à54 px. Les détails, avis complets, commandes remappables et relectures restent accessibles. Les animations ennemies reçoivent le vrai delta ; les modèles Oracle et Porteur suivent aussi leurs coordonnées lors d’une approche/repoussement.

Le reflet, les sous-arbres visuels hors champ et la résolution sont désormais budgétés. Les règles, PV, contacts, cooldowns et sauvegardes restent natifs ; l’échappée d’esquive est volontairement augmentée, son invulnérabilité demeure plafonnée à0,30 s.

## Contrôles

- Mouvements CPU stricts :44 esquives,11 pouvoirs,132 déplacements à30/60/120 Hz,99 cas de portes/limites ; conservation de l’art/rig/anciennes pistes et du préfixe binaire1.9.1, export reproductible. Voir `preuves/1.10/motion-cpu.json`.
- Familles CPU : atlas/UV/provenance réels, semelles skinnées, contacts natifs, neuf cycles de création/pose/dégâts/mort/nettoyage, anciennes silhouettes masquées et géométries partagées préservées. Régressions des boss et autres familles. Voir `preuves/1.10/familles-source/` et `familles-hooks-cpu.json`.
- Interface :14 cas compacts et24 dispositions historiques, focus, boutons44 px, remappage, sous-titre/Lire/Réponse, retraite et relecture. Ce sont des contrôles DOM, sans note artistique.
- Effets : onze kits, neuf formes persistantes, vrais tirs, poussière liée au mouvement, budgets et nettoyage ; deux lots graphiques au maximum par rendu de scène.
- Rendu : comptages complets du vrai moteur avec tous les passages ; voir `RENDER-WORK-1.10-before.json` et `RENDER-WORK-1.10-after.json`. Les horodatages contrôlés et SwiftShader ne mesurent pas les FPS d’un appareil physique.
- Comparatifs : images et vidéos sur `docs/gestes-et-creatures.html`, conditions et empreintes dans `CAPTURES-COMBAT-1.10-{before,after}.json`. Les PV du fixture sont400/500, les quatre secondes sont rejouées à vitesse1×, sans son ; ce n’est ni une mesure d’équilibrage ni une écoute du mix.

La clôture locale et la publication sont consignées ci-dessous après exécution. Aucun échec non résolu ne doit être reformulé comme un succès.

## Limites de qualité

Les ressources demeurent procédurales et le drapé, les transitions, la manipulation fine, les réactions et le poids demandent encore une revue de chaque héros/famille en partie humaine. Cette passe ne refait ni les trois chapitres, ni le lore, ni le mix. Cadence et latence sur PC/téléphone identifiés, Safari physique, durée humaine des chapitres et appairage LAN natif entre téléphones restent à vérifier. Les tests ne certifient pas la parité AAA. Voir `COUVERTURE-1.10.md` pour le travail restant par domaine.
