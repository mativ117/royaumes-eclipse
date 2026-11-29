# Audit de qualité du jeu entier · 1.8

Reprise du 29 novembre 2026, base publique 1.7. Références et recherches primaires conservées dans `REFERENTIEL-QUALITE.md` et `COMPARAISON-AAA-1.6.md` ; aucune nouvelle partie complète d’un jeu de référence n’est annoncée. L’audit relie les défauts observables aux sources et à leurs preuves, sans note artificielle vers AAA.

| Domaine | Constat concret et correction de cette passe | Écart restant vers la cible |
|---|---|---|
| Héros et matières | Pixels des atlas déjà linéaires mais décodés sRGB une seconde fois. Compatibilité ciblée sur les onze héros et trois créatures, sans modifier GLB, UV, ORM ou normales. | Réexporter les futurs atlas en sRGB conformes ; les nuances perdues dans les noirs 8 bits ne sont pas recréées. Continuer costumes et déformations. |
| Lumière et sortie | Deux approximations de sortie et extinction du point de lecture avec distance. Chunks natifs r160, HDR linéaire et directionnelle unique sans ombre. | Composer chaque lieu, revoir ombres en mouvement, mesurer coûts matériels. Les deux qualités gardent des post-traitements distincts. |
| Mouvement des onze héros | Tir/attaque forçait les jambes frontales et changeait les appuis. Choix directionnel rétabli avant le filtrage des transitions. | Pas orientés, esquives et drapés entièrement fabriqués par héros ; ne pas confondre correction logique et nouveau mocap. |
| Combat et dégâts | Origines absentes pour d’anciens coups reçus et doublon son réaction/impact. Origines et types transmis, une voix de contact par matière ; garde bornée. | Personnalité des armes, réactions complètes, difficulté et plaisir à éprouver. Invité LAN reçoit un accent neutre faute de type exact de coup. |
| Créatures et boss | Trois familles ont leurs ressources ; plusieurs familles et les boss gardent une silhouette/gestuelle héritée. | Produire leurs anatomies, locomotions, attaques et phases propres ; cette passe ne les remplace pas. |
| Trois niveaux | Routes, objectifs et matières sont présents ; contrôleur plan, répétitions et géométrie encore régulières. | Relief parcourable, séquences situées, détours et rythme humain ; cible 10–15 min non mesurée en partie novice. |
| Histoire et mise en scène | Chronique et courts éléments contextuels portent l’exposition. | Dialogues incarnés, conséquences visibles et scènes composées dans l’ensemble du voyage. |
| Musique et mix | Trois partitions synthétiques adaptatives conservées ; six timbres de contact, spatialisation, silence et limites de voix contrôlés. | Timbres enregistrés, orchestrations et écoute sur appareils ; pas de bande-son orchestrale annoncée. |
| Interface et accessibilité | Barre d’actions sur plusieurs rangées, focus de modals et répétition de vitalité. Hiérarchie et tiroir repris, informations utiles conservées, 44 px et remappage. | Compréhension novice, lisibilité réelle et confort des mains sur plusieurs appareils. |
| Physique et interactions | Contrôleur au sol et collisions/portes existants conservés ; la correction de mouvement ne change pas les volumes. | Pentes, escaliers, corps rigides et revue de chaque seuil ; rejouer collisions et interactions lors de la clôture. |
| Modes et sécurité | Solo, bot local et LAN expérimental sans API conservés. Pages ne doit pas recevoir ZIP/sources ; workflow borné et actions épinglées. | Essais WebRTC natifs et deux téléphones ; aucune garantie anti-triche d’un hôte modifié. |
| Production et preuves | Tests de signal, rigs réels, shader neutre et captures du moteur ; versions précédentes préservées. | Tests humains et mesures PC/téléphone identifiés, p95/p99, chauffe et chargement. Une réussite automatisée ne certifie pas l’esthétique. |

Les résultats effectivement obtenus sont consignés dans `VALIDATION-1.8.md`. Le prochain gros chantier artistique reste la fabrication des familles/boss et des animations de héros, puis la mise en scène et la géographie ; aucune colonne de cette table ne déclare ces travaux terminés.
