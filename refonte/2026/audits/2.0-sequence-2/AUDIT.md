# Audit de prise en main · séquence 2

Tests du 2 décembre 2026, sur la version publiée **2.0-sequence-2**, code `cec37c9`. Aucun agent utilisé. Aucun changement de jeu, de sauvegarde ou de publication effectué pendant cet audit. Les corrections ci-dessous restent à fabriquer après le retour de l’utilisateur.

## Conclusion de travail

La stabilité des commandes ne suffit pas à rendre ce jeu confortable. Plusieurs gestes valides se concurrencent, et le premier combat demande une compréhension que l’interface transmet mal. La priorité est de simplifier la boucle **voir la menace → choisir sa cible → se déplacer → attaquer ou se protéger → comprendre le résultat**, avant d’ajouter des détails ou des niveaux.

## Défauts et frictions reproduits

| Priorité | Observation | Preuve et portée | Correction candidate |
|---|---|---|---|
| P1 | À deux pouces, maintenir Frapper empêche ce même pouce de tourner la caméra. Le glisser du bouton reste capturé par celui-ci ; un troisième doigt sur le décor fait tourner la vue. | Interface native sur portrait/paysage et vrai moteur mobile simulé. Déplacement et attaque restent actifs ; regard nul avec le doigt d’action. | Concevoir une commande réellement utilisable à deux pouces : recadrage/verrouillage stable ou glisser de regard pendant l’action. Essayer une rencontre complète avec deux contacts maximum. |
| P1 | Un toucher d’attaque **annulé** peut déclencher un coup. | `touchCancel` produit `attack-release`. Dans le vrai moteur, une charge devient `attack3` après annulation, sans relâchement volontaire. | Distinguer annulation et relâchement ; annuler la préparation et libérer les captures sans lancer de coup. |
| P1 | Après l’approche du gardien, celui-ci passe derrière le joueur. La caméra continue à regarder devant. Les appuis rapides sur Frapper ne reprennent pas correctement la cible dans ce scénario. | Parcours natif sans téléportation : après huit appuis, gardien à **150 PV / 60 posture**, joueur passé de **150 à 50 PV**. Les coordonnées et états sont consignés. Ce résultat porte sur ce scénario scripté, sans réorientation manuelle ; il ne signifie pas que tous les coups sont défectueux. | Revoir ensemble prise de cible, orientation au déclenchement et cadrage. L’appui/release peut arriver entre deux mises à jour d’assistance, car celle-ci ne tourne le héros que pendant le maintien. Cette cause issue du code doit être isolée selon la durée d’appui. |
| P1 | L’instruction précise de l’objectif est masquée en paysage et tronquée en portrait. | En 844×390 : `display:none`. En 390×844 : texte de 289 px dans 266 px, sans accès direct à la version complète de cet objectif. La capture native montre « Sorel connaît ses faib… ». | Montrer une action courte exploitable, donner accès au texte complet et rendre le prochain interlocuteur reconnaissable sans chercher hors champ. |
| P1 | Remapper Esquive sur **Z** déclenche aussi Avancer. | La fenêtre accepte `KeyZ` ; une seule pression produit `moveZ=-1` et l’événement `dodge`. L’alias ZQSD de déplacement reste actif. | Résoudre les conflits entre touches explicites, alias et commandes réservées. Une action remappée doit produire son intention sans commande parasite. |
| P2 | Le geste « Parer » ne distingue pas assez maintien de garde et parade au bon moment. | Sur deux capsules Rapier réelles : **30 s**, **8 blocages**, **0 parade**, posture du gardien toujours **60**. La garde maintenue protège mais ne progresse pas vers la libération. C’est une règle, pas une panne du moteur ; son apprentissage reste opaque. | Introduire un apprentissage sûr, montrer la posture et expliquer le résultat d’un blocage, d’une parade et d’une ouverture. Faire ensuite un essai humain. |
| P2 | Les explications de Sorel se trouvent dans une zone où le gardien peut déjà attaquer. | Parcours CPU prescrit par les escaliers : arrivée à 12,83 s, préparation à 12,86 s, premier dégât à 14,12 s. Par la rampe, la menace commence aussi avant l’arrivée. Ces temps appartiennent à cette fixture, pas à une partie humaine. | Prévoir une respiration sûre pour apprendre, ou une première explication réellement protégée. Ne pas imposer lecture et apprentissage des défenses sous la même pression. |
| P2 | Plusieurs appuis pendant un mouvement engagé sont rejetés sans explication immédiate. | Scénarios de taps sur le vrai noyau, sans ennemi : à 0,2 s d’intervalle, 40 demandes produisent 12 départs d’attaque en 8 s. La récupération engagée est intentionnelle ; l’impression d’absence de réponse est à examiner. | Conserver le poids du combat, mais rendre le tampon, l’indisponibilité et le prochain départ compréhensibles. Éviter de résoudre ce problème uniquement en supprimant toutes les récupérations. |
| P2 | Sur PC, cliquer la scène ne capture pas automatiquement la souris. | `pointerLockElement` reste nul ; l’API facultative existe mais l’hôte ne l’emploie pas. La vue dépend du déplacement d’un curseur également utilisé pour les menus. | Choisir et présenter clairement un mode souris : capture libérable ou regard au glisser, avec accès simple aux interfaces. |

## Ce qui a fonctionné dans ces essais

- Approche tactile d’Iria, interaction, montée par la rampe et arrivée au premier lieu de combat dans le vrai moteur.
- Aucun message d’erreur JavaScript dans ce court parcours natif.
- Les parcours CPU prescrits par rampe et escaliers atteignent le lieu de Sorel. La chute du gardien hors du monde n’est **pas reproduite** dans ces deux scénarios.
- Trois doigts font bien fonctionner déplacement, attaque et regard. Ce succès technique ne répond pas au besoin d’ergonomie à deux pouces.
- Les fichiers du jeu et leurs empreintes sont restés identiques.

## Méthodes et limites

[Parcours natif](native-journey.json) : Chromium avec WebGL logiciel, portrait 390×844/DPR 2, qualité Légère, `requestAnimationFrame` natif, URL publique. Seuls les contrôles tactiles ordinaires sont envoyés. Les objectifs de marche sont prescrits à partir des coordonnées connues ; ce n’est donc pas une preuve de découverte naturelle. Aucun `review`, repositionnement, PV forcé ou ennemi isolé n’est utilisé. Huit appuis sont réalisés après l’approche, sans correction manuelle du regard. Le temps de leur exécution est affecté par le navigateur logiciel ; il ne représente pas la vitesse d’un téléphone physique. Ce parcours court ne termine pas le niveau.

[Interface](interface-diagnostics.json) : vrais événements CDP sur l’interface de production, callbacks de jeu inertes et GPU désactivé ; portrait, paysage et PC. [Règles et chemins](rules-and-paths.json) : vrais modules de physique, combat et locomotion, capsules et collisions ; les scénarios isolés sont déclarés dans leurs données.

Ces diagnostics ne sont ni un essai humain, ni une mesure Safari/iPhone, ni une certification de plaisir, difficulté, durée ou qualité AAA. Ils apportent des cas reproductibles au problème exprimé par l’utilisateur.

[Capture après Iria](native-Iria.jpg) · [Capture après la montée](native-first-encounter.jpg) · [Préservation](preservation.json).

## Ordre de travail à reprendre après le retour de l’utilisateur

1. Commandes à deux pouces, annulations sans attaque et conflits de remappage.
2. Cible, orientation et caméra du premier combat, avec appuis de durées variées et vrais contacts d’arme.
3. Objectifs lisibles et apprentissage de garde/parade/libération dans un espace sûr.
4. Partie humaine courte, puis seulement ajustements de rythme et extension de la méthode au reste du jeu.

Les agents ne sont pas démarrés pour cette suite. Les futurs critères doivent vérifier une séquence jouée avec les entrées ordinaires et limiter chaque pouce à un contact, puis demander une revue humaine du confort.

Les scripts `audit-*` sont des **diagnostics liés à la séquence 2**, pas des critères d’acceptation qui considéreraient ces défauts comme un comportement à préserver.
