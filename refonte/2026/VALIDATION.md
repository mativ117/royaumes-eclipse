# Validation · séquence 3 · prise en main

Cette passe applique les corrections de l’[audit de la séquence 2](audits/2.0-sequence-2/AUDIT.md). Elle concerne la Lame et le Passage des noms. Les trois chapitres, onze héros, bot, LAN expérimental et profils historiques restent dans la 1.10 ; leur refonte n’est pas déclarée achevée. Production sans agents selon la consigne de session. Les preuves ne certifient pas une parité AAA.

## Changements effectivement intégrés

| Problème | Réponse fabriquée | Contrôle |
|---|---|---|
| Trois doigts nécessaires | Le doigt qui maintient Frapper ou Garde peut aussi glisser pour regarder ; le joystick reste sous l’autre pouce. | Touches natives CDP en portrait/paysage et vrai moteur. |
| Coup après annulation | Annuler un toucher émet une annulation de charge ; aucune attaque n’est créée. Pause/retour à l’entrée neutralisent également charge, garde et intentions tamponnées. | DOM, noyau, parcours natif. |
| Mauvais angle après un tap | La cible est choisie avant le geste ; la direction accompagne aussi une attaque tamponnée. La sélection reste stable, exclut les acteurs inactifs/libérés et n’acquiert pas à travers un obstacle. | [Ciblage](tests/targeting.mjs), vrais contacts du noyau, rencontre native. |
| Ennemi hors du cadre | Le verrouillage accompagne la caméra ; un regard manuel garde la priorité pendant 1,4 s. La fiche de cible ou la touche remappable permettent de libérer/reprendre la cible. | Damping à 30/60/120 Hz, caméra et rencontre natives. |
| Objectif invisible ou coupé | Une action courte reste visible en paysage ; le bouton Objectif et aide ouvre les consignes complètes en pause. | Six formats DOM, clavier et tactile. |
| Alias en conflit | Une touche explicite est prioritaire sur les alias ZQSD et les flèches. L’ajout de la commande de cible conserve les anciennes touches personnalisées. | Remappage Z sans déplacement parasite et migration d’anciens paramètres. |
| Apprentissage sous attaque | Le premier gardien attend une confirmation explicite. Les consignes se lisent sans progression du temps ; le combat ne démarre qu’après le bouton Commencer. | Approche native à 150 PV, gardien inactif avant confirmation, horloge arrêtée dans les consignes. |
| Garde/parade/libération opaques | Fiche avec vie et attache, retours de blocage/parade/contact/manqué, fenêtre de libération visible. La fiche et le bouton contextuel permettent de délier à portée. | États DOM, deux parades et vraie libération dans l’intégration. |
| Souris PC peu claire | Mode glisser par défaut ; capture facultative dans les réglages, libération/pause avec Échap et repli explicite si la capture est indisponible. | Capture native, Échap et reprise éprouvés dans le navigateur DOM. |

Sans direction, l’esquive recule ; Traversée reste une percée vers l’avant. Les esquives directionnelles et leurs contacts restent propriétaires du combat. Les durées, dégâts et ressources validés sont conservés ; la passe ne résout pas la difficulté en rendant les ennemis inoffensifs une fois le combat commencé.

## Résultat observable de la première rencontre

Le [parcours de prise en main](preuves/prise-en-main/first-encounter.json) utilise la boucle native, les commandes tactiles ordinaires, des destinations prescrites, aucun repositionnement, PV forcé ou ennemi isolé. L’essai local final de séquence 3 confirme l’annulation sans coup, l’esquive arrière distincte de Traversée, l’approche d’Iria puis du gardien sans dégâts avant confirmation, et des contacts/postures réellement affectés après le début du combat. Les empreintes des six fichiers de commande/combat correspondent à la fabrication finale.

Dans l’audit précédent, huit appuis après l’approche avaient laissé le gardien à 150 PV / 60 d’attache et le joueur à 50 PV. Dans l’essai final de séquence 3, huit appuis aboutissent à la mort du gardien, le joueur étant encore à 50 PV. **Les conditions d’approche et de début de combat ont changé volontairement.** Ces résultats décrivent les deux parcours ; ils ne sont ni un benchmark de dégâts, ni une validation humaine d’équilibrage. Le joueur doit encore apprendre à se défendre.

Les destinations de marche sont connues du script : ce n’est pas une preuve de découverte naturelle. Le navigateur logiciel affecte le temps des entrées. Aucun gain de FPS, latence matérielle, plaisir ou confort sur iPhone physique n’est déduit de ces résultats.

## Vérifications et préservation

- **20 tests du combat** : fenêtres, couvert, vrais contacts, invulnérabilité, garde/parade, groupes, boss, préparation tenue, angle au relâchement et neutralisation des entrées. [Source](tests/combat.mjs).
- Ciblage stable/occlusion/regard manuel ; locomotion et résolution ; capacité/annulation des effets ; six GLB réels et instances indépendantes ; seize cas de physique ; deux routes et douze marches ; dix groupes de règles de serment ; cycle audio et publication. [Résultats CPU](preuves/integration-cpu.json).
- Six formats d’interface, cibles tactiles, focus, annulation, deux pouces, remappages, migration, objectif complet, fiche de combat et capture PC. [Contrôle](tests/interface.py), [rapport](preuves/interface-dom.json).
- Démarrage avec RAF natif, scène/pixels, mouvement, audio et pause sur PC 1100×750, portrait 390×844 et paysage 844×390, en qualités Détaillée/Légère. [PC](preuves/browser-desktop.json), [portrait](preuves/browser-phone.json), [paysage](preuves/browser-landscape.json).
- Deux issues du gardien, pont solide ou retiré, reprise du refuge, rencontres finies et conclusion au Carillon. [Intégration](preuves/browser-contact.json). Cette fixture place les acteurs et isole les adversaires ; elle ne remplace pas le court parcours natif ci-dessus ni une partie humaine.

Les fichiers et rapports des [séquences 1](historique/2.0-sequence-1/ARCHIVE.md) et [2](historique/2.0-sequence-2/ARCHIVE.md) sont conservés, avec leurs commits de fabrication. Les anciennes archives, le HTML 1.10 et les six modèles partagés restent inchangés. Le checkpoint de séquence conserve son schéma 2 et ses clés séparées de la campagne historique ; les réglages personnalisés existants sont repris.

## Écarts et prochaine revue

Les P1 de l’audit ont une correction fabriquée et des cas reproductibles. Leur **confort humain reste à éprouver**, notamment la caméra automatique, le regard simultané à la charge, les affrontements groupés et la lecture de la fenêtre de libération. Les refus d’actions sont expliqués, mais la cadence des enchaînements reste une revue de sensation. La sûreté du premier apprentissage ne vaut pas validation de la difficulté entière.

Le modèle de la Lame, les six ressources réemployées, les animations, décors, musique synthétisée hors ligne, récit et dialogues textuels restent les fabrications déjà documentées ; cette passe n’ajoute ni mocap, sculptures finales, orchestre ou doublage. Les 10–15 minutes humaines par chapitre, la cadence et la mémoire sur appareils identifiés, Safari physique et le LAN natif restent à mesurer. La cible AAA du jeu entier reste ouverte.

Publication vérifiée le 3 décembre : [relevé](PUBLICATION.json), workflow **47072502761** réussi pour `6ecd7ca`. Les **76 fichiers** de la route et **six modèles partagés** sont identiques aux ressources testées ; le HTML 1.10 est inchangé. Le démarrage public en portrait confirme scène, horloge native, deux pouces, focus visible, annulation et pause/reprise. [Intégrité distante](preuves/public/integrity.json) · [commandes publiques](preuves/public/browser-public.json). Les 12 captures comparatives chargent sans débordement sur PC et téléphone. Les captures et rapports publics sont séparés des médias locaux gelés ; le constructeur refuse désormais de réécrire cette version publiée.
