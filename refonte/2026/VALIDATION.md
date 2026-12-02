# Validation locale — Passage des noms

Version : **2.0-sequence-2**. Relevé du 2 décembre 2026. Cette livraison fabrique une première séquence de la refonte dans une route distincte, `docs/passage-des-noms/`. La 1.10, ses trois chapitres, onze héros, modes, profils et archives demeurent conservés. Le présent relevé distingue les systèmes intégrés, leurs contrôles et les productions encore ouvertes ; il ne certifie pas une parité AAA.

## Correction et amélioration de cette passe

Le défaut du joystick est reproduit avant correction : le `blur` de fenêtre injecté pendant deux touches natives effaçait le maintien et ouvrait la pause. [Reproduction avant correction](preuves/focus-reproduction.json). L’interface ignore maintenant ce signal lorsqu’un navigateur tactile reste visible, distingue un `blur` d’élément, confirme la perte de focus PC et conserve la vraie pause d’arrière-plan. Le test six formats couvre aussi tremblement central, annulation et libération des touches. Le moteur au format téléphone ajoute **trois doigts simultanés** : déplacement, attaque et regard, avec `blur` visible. C’est une reproduction contrôlée de la condition, sans essai physique Safari.

L’inertie de marche se vide pendant esquive/pouvoir et suit la vitesse réellement résolue après collision. Les rotations sont interpolées, la visée de caméra amortit les marches et sa position finale reste contrôlée contre les murs. Les jambes gardent une phase en sortie de transition ; les seuils marche/course et latéraux évitent les bascules au moindre tremblement du joystick. La charge utilise une préparation tenue du clip existant. Ce ne sont pas de nouveaux clips ou une fabrication mocap.

Les intentions d’attaque sont tamponnées pendant 250 ms avant la récupération légale. L’esquive peut être préparée dans les 160 dernières millisecondes d’un contact engagé, sans l’annuler avant sa fin. Les effets commencent au vrai démarrage de l’esquive. Une attaque lourde préparée ne recommence plus toute sa préparation au relâchement ; aucun dégât n’est appliqué pendant le maintien. Les ennemis espacent leurs engagements de 280 ms et gardent au plus une menace de mêlée, avec un Oracle éventuellement simultané. La difficulté humaine reste à éprouver.

Les avertissements du Porte-Ancre et du boss sont centrés sur leur corps, conformément à leur zone de dégâts ; celui de l’Oracle reste sur sa cible mémorisée. La Sentinelle annonce une direction de charge. Les menaces disparaissent après parade, libération, mort ou expiration. Le nettoyage immédiat de toutes les préparations interrompues par un coup lourd reste à étendre. Sons légers/lourds, contact par matière, garde/parade et avertissements par famille utilisent des variantes, filtres et registres distincts, à partir des mêmes médias. Une source n’annule plus le son d’une autre frappant au même instant. Six cents états d’auditeur fixes ne réécrivent pas leurs paramètres.

Les ombres suivent une projection calée sur les texels. Le décor possède une seule Éclipse, sans disque ajouté en doublon par l’hôte. Les ombres statiques sont réutilisées hors partie et le volume audio ne recrée plus leur carte. La résolution diminue seulement après ralentissement durable et remonte avec une temporisation plus longue. Géométrie, textures, contacts et informations restent présents. Les bornes et l’hystérésis sont éprouvées en CPU ; cela ne prouve ni gain de FPS ni latence sur un iPhone.

Les [tests de présentation](tests/presentation.mjs) couvrent départ/freinage/inversion à 30/60/120 Hz, absence d’élan gardé après esquive ou mur, hystérésis de résolution et projection des ombres. Les [tests d’effets](tests/effects.mjs) couvrent direction réelle, remplacement/annulation/expiration des menaces et capacité fixe de 96 particules. Les anciennes preuves et sources de la séquence 1 sont [conservées](historique/2.0-sequence-1/ARCHIVE.md).

## Changement effectivement intégré

Le Passage des noms possède désormais une scène 3D jouable : approche du Carillon, cour basse, rampe vers une cour à trois mètres de hauteur, douze marches, refuge, passerelle, détour occidental et confrontation finale. Les volumes de collision proviennent de la définition de cette même scène ; ils ne dépendent pas de la visibilité des meshes. Le contrôleur de capsule Rapier 0.21.0 traite support, pentes, marches, glissement et chute. La simulation fixe et la présentation interpolée sont séparées.

La Lame est le personnage de référence. Attaques, charge, garde/parade, esquive et pouvoir ont des phases, contacts et fenêtres propres. Les contacts d’arme utilisent les points du maillage skinné lorsqu’ils sont fournis, avec contrôle du couvert. L’invulnérabilité d’esquive ne couvre pas toute sa durée. Les ennemis ont des intentions différentes ; leur mémoire conserve la dernière position vue, sans suivre un déplacement occulté. Le Carillonneur reste physiquement ancré : sa ressource n’a pas de locomotion à revendiquer. Il alterne coupe et onde, puis ajoute un écho en seconde phase.

Le serment relie le gardien, une personne et le passage. **Délier** pacifie le gardien et conserve la passerelle ; **briser** le lien ferme cette route et laisse le détour accessible. La position réelle du gardien met à jour la portée d’interaction. Ces états proviennent des règles du jeu et changent la représentation et les colliders ensemble. Les paroles d’Iria et de Sorel, le choix et la résolution du Carillon sont présentés dans la séquence.

Les six sources GLB sont réemployées depuis la fabrication publiée en 1.10 : Lame, Bergère pour les variantes de personnages, Sentinelle, Oracle, Porte-Ancre et Veilleur pour le Carillonneur. Elles ne constituent pas six nouvelles sculptures ou de nouveaux rigs. Les anciennes règles colorimétriques des héros sont traitées dans l’adaptateur ; les familles récentes conservent leurs atlas sRGB.

L’audio utilise maintenant des fichiers locaux : trois stems originaux de 48 secondes et vingt et un effets/variantes. Les timbres sont synthétisés **hors ligne**, avec partition/données, script et provenance conservés. Aucun orchestre, comédien ou enregistrement extérieur n’est annoncé. Les stems se synchronisent ; les avertissements sont prioritaires, les volumes et la pause restent pilotables.

## Contrôles effectués et portée

| Domaine | Contrôle réel | Preuve / limite |
|---|---|---|
| Serment | **10 groupes** : contacts à l’horloge, exposition, expiration, portée 3D, deux résolutions, immutabilité et suivi de la position réelle du gardien. | [Tests du noyau](core/serment.test.mjs). Ce contrat ne résout pas lui-même collision ou animation. |
| Combat | **17 tests** : fenêtres des clips, contact unique, balayage et couvert, déplacement à 30/60/120 Hz, invulnérabilité bornée, garde/parade, posture, mort, perception, rôle des ennemis, boss et ancrage. La garde et la charge sont aussi éprouvées avec deux capsules Rapier réelles. | [Tests de combat](tests/combat.mjs). L’échantillonnage contrôlé ne mesure pas le plaisir ou l’équilibrage humain. |
| Physique | **16 cas** dans le vrai WASM : sol, porte fermée/ouverte, marches, rampe, chute et propriété des requêtes/réinitialisation. | [Rapport](preuves/physics-cpu.json), [test](tests/physique.mjs). Les cadences simulées ne sont pas des FPS matériels. |
| Navigation | Capsule parcourant la définition réelle du lieu, à la bonne hauteur, avec passerelle libérée ou détour après rupture ; support de la passerelle testé dans les deux états. Les douze marches sont parcourues séparément. | [Test du parcours](tests/navigation.mjs). Ce sont des routes pilotées, sans mesure de durée humaine. |
| Acteurs | Vrais GLB et clips : chargement différé, instances/skins indépendants, couches haut/bas, déplacements latéraux/arrière, esquives, pouvoir, points d’arme, matrices finies, matière et libération. | [Test des acteurs](tests/acteurs.mjs). La conformité du fichier ne certifie pas sa finition artistique. |
| Interface | **Six formats DOM**, cibles d’au moins 44 px, HUD compact, absence de chevauchement avec commandes, clavier, remappage, focus, sous-titres, réglages, reprise et réessai. Des touches natives simulées exercent joystick et attaque, perte de focus visible, zone centrale, annulation, vraie visibilité et perte de focus PC. Le moteur ajoute le regard avec un troisième doigt. | [Test DOM](tests/interface.py), [rapport conservé](preuves/interface-dom.json). GPU désactivé ; contexte tactile simulé, pas téléphone physique. |
| Démarrage natif | Menu → chargement → partie, pixels réellement dessinés, temps et déplacement, pause/reprise, absence d’erreur et de ressource manquante. RAF conservé natif. | [PC](preuves/browser-desktop.json), [portrait](preuves/browser-phone.json), [paysage](preuves/browser-landscape.json). Chromium/SwiftShader. |
| Conséquences et fin | Vrais contacts, exposition puis libération ; nouvelle partie et rupture par dégâts ; support/collision de la passerelle ; reprise du checkpoint ; rencontres finies jusqu’au Carillonneur et interaction finale au Carillon. | [Scénario de contacts](preuves/browser-contact.json), [source du contrôle](tests/browser.py), [image de résolution](preuves/media/resolution.jpg). Les poses de départ sont placées et les autres adversaires isolés pour contrôler les contacts. Aucun PV n’est assigné pour forcer une victoire. Ce parcours n’est pas une partie d’équilibrage naturelle. |
| Audio | Exports réellement décodés : durées, crêtes, RMS et empreintes. Dans le navigateur, les 24 ressources sont décodées et le contexte démarre après interaction ; les événements du jeu déclenchent les sons. | [Validation des médias](assets/audio/VALIDATION.json), [fabrication et limites](assets/audio/README.md), rapports navigateur. Une analyse numérique et des nœuds actifs ne remplacent pas une écoute du mix. |

Les [résultats CPU groupés](preuves/integration-cpu.json) et le [contrôle de préservation](preuves/preservation.json) complètent ces relevés.

Le démarrage natif couvre : **1100×750/DPR 1 en Haute**, **390×844/DPR 3 en Haute**, **844×390/DPR 3 en Léger**. Le DPR décrit le contexte simulé ; le renderer conserve son plafond de résolution, notamment 1,5 en portrait Haute et 1 en Léger. Ces formats n’identifient ni un PC physique ni un modèle d’iPhone. Les comptages de dessin consignés dans les rapports ne mesurent pas une cadence ou une latence de matériel réel.

Le test de contacts utilise le même noyau, les mêmes acteurs, la même physique et les mêmes règles que la partie. Son pilote avance la simulation et place les acteurs pour rendre les cas reproductibles. La branche de libération, celle de rupture et la fin fonctionnelle sont vérifiées ; le succès technique ne démontre ni difficulté satisfaisante, ni durée de dix minutes, ni plaisir sur le parcours complet.

## Sources et médias conservés

- Scène et définitions physiques : [world.mjs](web/world.mjs), [physics.mjs](web/physics.mjs) ; provenance des matières dans [assets/environment](assets/environment/MATERIAL-PROVENANCE.json), licence et empreintes Rapier dans `vendor/rapier/`.
- Règles et orchestration : [serment.mjs](core/serment.mjs), [combat.mjs](web/combat.mjs), [app.mjs](web/app.mjs). Le gardien, le passage et la personne ne sont pas résolus par une fenêtre de récit indépendante.
- Présentation : [actors.mjs](web/actors.mjs), [ui.mjs](web/ui.mjs), [audio.mjs](web/audio.mjs), [fx.mjs](web/fx.mjs). Les GLB/sources/provenances 1.10 restent conservés.
- Captures du vrai moteur : [PC](preuves/media/desktop-playing.jpg), [portrait](preuves/media/phone-playing.jpg), [paysage](preuves/media/landscape-playing.jpg), [libération](preuves/media/serment-released.jpg), [rupture](preuves/media/serment-broken.jpg). Ce sont des captures de la séquence, pas des concepts générés.
- Composition audio originale et sources : [score](assets/audio/score.json), [provenance](assets/audio/PROVENANCE.json), [manifest](assets/audio/manifest.json). Les dialogues restent écrits et sous-titrés ; aucun doublage n’est fabriqué dans cette livraison.

## Écarts encore ouverts

| Domaine | Travail restant |
|---|---|
| Personnages et gestes | La Lame seule sert de référence jouable. Les corps, prises, déformations, transitions et drapés hérités doivent encore être revus et fabriqués ; les variantes de PNJ ne remplacent pas une direction de personnages achevée. |
| Combat et boss | Éprouver charge, garde, placement, récupération et caméra avec des joueurs. Le Carillonneur est un boss ancré ; une démarche ne doit pas lui être ajoutée sans fabrication et revue de ses appuis. Les rencontres contrôlées ne valident pas leur équilibre en groupe. |
| Univers et récit | Le premier enjeu et ses conséquences sont joués ; les factions, relations, scènes incarnées et trois chapitres complets de la proposition restent à produire. Les dialogues sont textuels. |
| Lieux et rendu | Relief et routes sont réels dans cette scène. Composition, singularité des matières, lumière, détails, occultations et finition restent à évaluer dans toute la traversée. Cette première scène n’atteste pas la fabrication de tous les lieux. |
| Musique et son | Les nouvelles ressources existent et se déclenchent. Écoute à vitesse normale, transitions musicales, lisibilité hors champ, variantes et mix sur casque/haut-parleur/téléphone restent une revue distincte. |
| Technique et accessibilité | Mesurer temps d’image, mémoire, chargement, échauffement, latence et confort sur appareils identifiés ; vérifier Safari physique et les usages tactiles prolongés. Les tests de format ne constituent pas cette mesure. |
| Périmètre et modes | Les onze héros, trois chapitres, duel/bot local et LAN de la 1.10 sont **préservés dans l’ancienne aventure**, mais ne sont pas encore portés intégralement dans la nouvelle architecture. Le navigateur reste le support de référence ; aucun service cloud ou API n’a été ajouté. |

## Prochain chantier majeur

Faire jouer et écouter le Passage des noms dans sa continuité, avec lecture des gestes et des conséquences sans pilote de revue. Utiliser ces retours pour reprendre la locomotion et les réactions de la Lame/Sentinelle, la caméra et le rythme du lieu avec la scène sonore. Étendre ensuite la référence aux autres héros, rencontres et chapitres en conservant une couverture par contenu. Une hausse de détails ou des tests réussis ne clôt pas la cible de qualité du jeu entier.

Publication vérifiée : [relevé courant](PUBLICATION.json), workflow **46990067197** réussi, **71 fichiers** propres à la route et **six modèles partagés** identiques. Le [scénario public natif](preuves/public/browser-public.json) confirme joystick + attaque + regard à trois doigts, focus visible sans pause, annulation et libération, pause/reprise et audio. Les preuves publiques sont séparées des médias locaux gelés. Ces essais Chromium logiciels ne constituent pas une mesure ou un essai physique Safari.
