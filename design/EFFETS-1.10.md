# Effets d’action · production 1.10

Source éditable : `src/action-fx-v110.js`. Deux lots de géométrie dynamique, sans création d’un mesh, d’une lumière, d’une géométrie ou d’un matériau par particule. Les anciennes règles, collisions, dégâts, fenêtres d’attaque, invulnérabilités et sons de contact restent propriétaires de la mécanique.

## Langage visuel

- **Tir** : départ bref depuis le vrai socket, petit cœur cuivre/ivoire et fumée faible ; le trait suit le projectile réel. Les tirs hostiles et contacts de dégâts restent dans le feedback 17, sans doubler leurs impacts.
- **Esquive** : poussière minérale basse liée à la distance réellement parcourue, impulsion et reprise d’appui. Aucun cercle de magie horizontal ; le module ne déplace jamais le héros.
- **Bastion** : douze traits segmentés sur les flancs et épaules, centre du visage et de l’arme ouvert. Le blocage accentue brièvement les arêtes. Pas de sphère remplie ; l’état réel `shield` reste inchangé.
- **Voltigeur/Lame/Colosse/Cendres** : départ ascendant, coupe suivant la traversée réelle, intention descendante et réception minérale, puis braises verticales. La coupe ne traverse pas fictivement une porte : ses extrémités suivent les positions réellement atteintes.
- **Tisseuse** : deux fissures verticales aux vraies entrée/sortie. **Voleur** : contour drapé d’écho au vrai double. **Bergère** : trois voix fines en orbite. **Néant** : fragments verticaux froids au centre réel. **Éclipse** : trois coutures obliques et marques extérieures discontinues. **Accordeur** : accents verticaux déclenchés par le vrai changement de `pulses`. **Incarnation** : couronne ouverte, distincte de l’esquive. Les blocs de couverture du Colosse restent visibles et conservent leurs vrais colliders.

## Intégration par le responsable

1. Charger le nouveau module avant le démarrage du jeu ; `initActionFxV110()` est idempotent. Appeler `updateActionFxV110(elapsed)` après les mises à jour d’acteurs et pouvoirs, idéalement après la caméra et avant le rendu. Le menu sans acteur est accepté ; les effets se figent en pause.
2. À la vraie libération d’un projectile ami : `actionFxLaunchV110(projectile,owner)` ; utiliser son retour `true` pour remplacer seulement le départ visuel historique. L’origine est le vrai `projectile.x/y/z` calculé depuis le socket et l’orientation vient du vrai `dx/dz`.
3. Après déplacement/collision du projectile : `actionFxProjectileV110(projectile,oldX,oldZ,oldY)` ; s’il retourne `false`, garder `combatFeedbackProjectileV17`. Les tirs ennemis retournent toujours `false`. Ne pas supprimer `combatFeedbackContactV17` ou les sons déclenchés par les vrais dégâts.
4. À la fin de `beginPowerVisual`, **après** l’incrément du numéro de pouvoir mais **avant** le déplacement : `emitActionFxV110('power',actor,{id,heading})`. Le module observe aussi les numéros répliqués pour les invités. `emitActionFxV110('block',actor)` ajoute seulement une réponse visuelle de garde ; `emitActionFxV110('land',actor)` accompagne une vraie réception.
5. L’esquive et les effets persistants sont synchronisés automatiquement depuis les acteurs et `classEffects`. `syncClassFxV110(fx)` est aussi disponible. Seuls les anciens visuels des neuf types connus sont masqués, puis restaurés au nettoyage ; les objets restent disponibles à la mécanique. Les racines de couverture restent visibles.
6. Masquer l’ancienne bulle de bouclier dans le rendu du joueur **et des compagnons** lorsque le nouveau module est actif ; conserver `actor.shield`. Retirer les appels de cercle purement visuels dans esquive, traînée, pouvoir Rempart/Voltigeur, `classBurst`, réception et double. **Garder les télégraphes de danger et les interactions**, dont les rayons ont une signification de gameplay.
7. `clearActionFxV110()` restaure les visibilités héritées et vide les lots. Les changements de héros/monde sont aussi détectés automatiquement. `disposeActionFxV110()` libère seulement les deux matériaux et géométries possédés.

## Coût et contrôles

Les capacités sont fixes : 384 traits / 80 poussières et 176 enregistrements de particule, plafonds actifs plus bas selon Haute/Léger/effets réduits. Au maximum **deux drawcalls par rendu de scène pour ces effets**, sans signifier que le jeu entier utilise deux appels. `forceSinglePass` évite le double passage implicite des matériaux transparents à deux faces ; les rendus secondaires du moteur sont à compter séparément. Les tirs amis abandonnent leur petit mesh visuel au profit du lot partagé. Les couleurs de particule et buffers sont réutilisés ; les ressources du personnage et les textures ne sont jamais libérées par ce module.

`python tests/action_fx_v110.py` passe en CPU avec Three réel : onze casts, neuf formes persistantes distinctes, poussière liée au mouvement sous 0,5 unité, couloir ouvert du Bastion, vrai projectile ami et repli ennemi, phase/règles immuables, budgets Haute/Léger/réduit, premier événement conservé et nettoyage idempotent. Rapport : `/tmp/action-fx-v110-report.json`.

La compilation des matériaux et la lisibilité à vitesse normale dans le moteur doivent être vérifiées à l’intégration. Ces contrôles CPU ne certifient ni apparence AAA, ni cadence téléphone, ni qualité du mix. Les formes sont procédurales originales et ne nécessitent aucune connexion, API, ressource ou licence payante.
