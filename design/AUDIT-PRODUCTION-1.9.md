# Reprise et production — 1.9

Référence d’entrée : `df7dd95`, VERSION `1.8-rc1`. Reprise le 30 novembre 2026 à partir du code, du suivi, des critères d’acceptation et des preuves 1.8. La cible reste la parité AAA sur le jeu entier ; elle n’est pas démontrée. La procédure locale `design/skills/quality-pass/SKILL.md` est appliquée, avec réemploi des sources Three r160/Blender du référentiel.

## Écarts retenus et production effective

| Impact vu par le joueur | État constaté | Fabrication 1.9 | Limite après cette passe |
| --- | --- | --- | --- |
| Confrontation centrale peu crédible | Trois boss reprenaient le même assemblage conique, tête sphérique et bras rigides | Trois corps skinnés originaux, six clips chacun, matières propres ; attaque mappée sur le vrai contact, récupération et mort conservées | Gestes et matière restent stylisés, phases/règles anciennes ; pas de validation artistique humaine |
| Esquive générique | Gauche/droite souvent réorientations de la même piste ; inclinaison du groupe entier et IK de marche résiduelle | Quatre nouvelles pistes par héros, impulsion/appuis/réception, six familles ; retrait des corrections contradictoires | Transitions et animation complète des onze héros restent à revoir à vitesse normale |
| Entrée et histoire mal hiérarchisées | Explications, sélections et réglages accumulés | Composition dédiée au voyage et au héros 3D ; promesses, trois étapes, paroles liées aux événements, conclusions | Texte en situation, pas de cinématique ou de doublage produit ; conséquences spatiales encore limitées |
| Décors génériques et échelles discordantes | Piles en tonneaux, lampes sphériques et parcours peu composés | Piles cannelées, lanternes minérales, voiles/racines/côtes hors parcours ; tête du colosse replacée sous le pont | Sol plan, anciennes huttes/arbres, répétitions et raccords encore provisoires ; aucune nouvelle physique de relief |

Ces changements sont intégrés dans la séquence menu → arrivée → exploration/rencontre → boss, pour les trois chapitres. Ils ne constituent pas une refonte achevée des trois niveaux ni une validation de durée humaine de 10–15 minutes.

## Base réellement conservée

Onze kits jouables, profils locaux, reprises/import-export, secret, duel à bot sans API et LAN WebRTC expérimental. La lecture colorimétrique corrigée des anciens atlas, les jambes orientées pendant les tirs, les contacts physiques d’armes, l’interface remappable et les impacts sonores 1.8 restent en place. Le bot local n’exige ni serveur ni connexion. Le LAN natif entre appareils reste non démontré.

Les anciens maillages, matériaux, rigs et pistes des héros sont comparés octet par octet avec l’archive 1.8 : seul l’ajout de pistes/metadata modifie les exports actuels. Les modèles approuvés ne sont pas présentés comme de nouveaux personnages fabriqués. Les anciennes archives restent identiques. Le ZIP courant déduplique les exports identiques avec restauration automatique avant build, sans effacer les sources Blender.

## Travaux toujours ouverts par domaine

- **Personnages/animation** : peau, mains, visages/masques, drapés, transitions des attaques/pouvoirs et expressivité des onze héros ; oracle, porteur et sentinelle encore de l’ancienne fabrication.
- **Combat/game design** : variété des intentions, interactions entre familles, meilleur contre-jeu des phases, niveaux de difficulté et essais humains. Les nouvelles silhouettes ne remplacent pas ce travail.
- **Niveaux/physique** : lieux authored cohérents sur toute leur géographie, relief réellement collisionné, caméra/contacts et rythme de 10–15 minutes à mesurer humainement.
- **Narration/audio** : scènes jouées et conséquences plus riches, musique enregistrée/production sonore, variations et écoute sur appareils. Les trois motifs synthétiques et timbres PCM restent une base.
- **Rendu/interface** : qualité des matières, détails, ombres en mouvement, composition et lecture en situations denses ; revue des menus et réglages sur appareils physiques.
- **Technique** : mesures PC/téléphone identifiés (chargement, mémoire, p50/p95/p99, chauffe), LAN natif et sécurité en conditions réseau réelles. Les tests logiciels ne les remplacent pas.

Prochain chantier majeur : remplacer les rencontres génériques par une rencontre intégralement mise en scène, avec créatures restantes produites, transitions d’attaque/réaction, composition du terrain et paysage sonore, puis étendre cette méthode aux autres zones. Conserver la couverture des trois chapitres et onze héros ; aucune réduction du périmètre final.
