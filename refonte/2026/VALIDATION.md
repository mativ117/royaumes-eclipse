# Validation · 2.0-sequence-6

Fabrication gratuite du 6 décembre 2026 : **La porte qui oublie**. La cible AAA du jeu entier reste ouverte. Cette passe produit une ouverture, une sculpture et une partition cohérentes ; elle ne termine ni les trois chapitres ni les onze héros. La Lame et les quatre créatures réemploient leurs modèles de référence déjà conservés.

## Changement perceptible

- La porte n’est plus un bloc : sculpture originale, gravures, couronne, deux panneaux et source Blender. La physique conserve un seuil central et des montants solides.
- Iria rejoint la porte, tend le bras vers son véritable point de contact et reçoit un refus. Le fil rejoint visuellement l’attache du gardien. Le joueur conserve ses commandes ; pause et reprise respectent le temps de simulation.
- Délier libère physiquement la porte. Lise descend réellement la rampe et contourne les montants pour la franchir ; briser conserve la porte fermée. Le pont et ses deux issues restent ceux des règles déjà produites.
- Le menu est cadré autour du vrai lieu. Une lumière réfléchie originale filtrée au premier choix Détaillé modèle les métaux et silhouettes ; ciel, matières et masses lointaines sont repris.
- Une partition de chambre originale remplace les anciennes nappes : violoncelle, cordes, harpe, piano, cors graves et timbales, échantillonnés via GeneralUser GS/FluidSynth hors ligne. Trois stems synchronisés, appels/refus, mécanisme et Carillon locaux. Banque, partition, licence et provenance sont conservées hors du téléchargement du jeu.
- L’entrée en partie n’attend plus tout l’audio. Les appels et avertissements chargent en priorité ; la musique démarre dès que ses trois pistes sont prêtes. Une rencontre réactive tension/percussion après une libération.

## Vérifications

| Contrôle | Résultat et preuve | Limite |
|---|---|---|
| 18 suites CPU/DOM | PASS : `preuves/integration-cpu.json`. Règles, contacts, ciblage, commandes, caméra, frontières, physique, navigation, acteurs, porte et cycle audio. Interface sur six tailles, GPU désactivé. | Ni esthétique, ni plaisir ou cadence matérielle. |
| Main d’Iria | PASS sur le rig réel : test `acteurs.mjs`, écart main/point de porte inférieur à 0,13 m ; pose civile, pas de garde d’arme imposée. | Doigts/visage et déformations finales non produits. |
| Trajet de Lise | PASS : `narrative-physics.mjs`. Cour/rampe/supports, détour des montants, blocage porte fermée et passage libéré. | Parcours automatique ; revue humaine et foule non couvertes. |
| Audio exporté | PASS : 31 fichiers, 2 449 661 octets, décodés avec FFmpeg sans écrêtage. `assets/audio/VALIDATION.json`. | Pas d’écoute sur sortie physique ou d’orchestre live. |
| Audio progressif / mix | PASS CPU sur un effet retenu : les stems démarrent et les avertissements restent utilisables. Reprise des stems à la rencontre suivante testée. | Validation de ressources/états, pas jugement musical. |
| Boucle native PC/portrait/paysage | PASS : `preuves/browser-all.json`. Formats 1100×750/DPR1 détaillé, 390×844/DPR3 détaillé, 844×390/DPR3 léger. Pixels, temps, deux pouces, regard, annulation, focus visible, vraie pause, audio et erreurs. | Chromium/WebGL logiciel ; aucune cadence iPhone revendiquée. Le dernier ajustement de mix est revérifié au CPU et dans les parcours finaux. |
| Contacts et conclusion | PASS dans le même rapport : parades, libération, rupture, collisions du pont, sauvegarde/reprise puis gardiens/boss/conclusion par vrais contacts. | Positions placées et ennemis isolés pour le contrôle ; pas une mesure de difficulté humaine. |
| Parcours tactile de l’ouverture au combat | PASS : `preuves/prise-en-main/first-encounter.json`. Un fichier audio est volontairement retenu jusqu’après les commandes natives. | Pas de téléportation dans ce parcours ; WebGL logiciel, pas Safari physique. |
| Comparaison et conséquences de l’ouverture | PASS : `preuves/ouverture-apres.json`, images `ouverture-*` dans `preuves/media/`. Deux parades et vraie libération, puis retour de Lise par la simulation réelle. | Revue placée, PC Détaillé 1100×750/DPR1 ; avant en Léger sans reflets, même pose/format. Pas temps réel matériel ou jeu humain. |

## Préservation et publication

Les sources/sortie complètes 5 restent dans `388c050`, les métadonnées dans `e6080c2`, les preuves sont copiées dans `historique/2.0-sequence-5/`. La 1.10, ses onze héros, chapitres, bot, LAN et sauvegardes sont préservés. Empreintes du HTML 1.10, ZIP, modèle Lame et VERSION racine confirmées : `preuves/preservation.json`. Le constructeur historique n’a pas été exécuté.

Les contrôles locaux et distants passent. Publication vérifiée le 6 décembre : commit `28aeec4`, workflow **47632159647** réussi, **119 fichiers** publics et six modèles partagés conformes. Démarrage tactile natif sur le lien public : scène, horloge, deux pouces, regard, annulation, focus visible, pause/reprise et audio passent sans erreur ou fichier manquant. Les fabricants refusent de reconstruire cette livraison et les ressources restent inchangées. Voir `PUBLICATION.json`. L’artefact public de 617 345 821 octets inclut les versions historiques ; la banque instrumentale et les sources Blender en sont exclues.

La fabrication finale est déterministe et correspond aux empreintes réellement testées. Les réglages Détaillé/Léger conservent le même contenu ; Léger évite le shader de reflets filtrés. Les contrôles logiciels ne sont pas un benchmark physique.

## Écarts et prochain chantier majeur

L’environnement demeure modulaire et plusieurs volumes sont sommaires. Anatomie, mains, visages, déformations, transitions et gestes de combat restent très en deçà des références. Les autres héros/chapitres et modes ne sont pas encore portés ici. La scène brisée ne produit pas encore le sauvetage interactif complet du scénario de référence. Ni voix d’acteurs, orchestre live, durée humaine de 10–15 minutes, performances physiques, fonctionnement LAN natif ou parité AAA ne sont démontrés.

Prochain chantier majeur : produire le corps, le rig et le jeu d’animation de la Lame en cohérence avec la caméra et les contacts, puis étendre cette fabrication. Les [outils gratuits réellement utilisés](OUTILS-GRATUITS.md) sont disponibles ; ajouter un connecteur ne fabrique pas ces ressources.
