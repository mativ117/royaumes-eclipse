# Acceptation — parité de qualité avec les meilleurs jeux AAA

**Demande précisée le 30 novembre 2026 : « on doit pas être proche d’un triple A, on doit être au même niveau sur tous les aspects ».** Ce document permet d’évaluer cette cible à partir de preuves ; il n’atteste pas qu’elle est atteinte et ne garantit pas une équivalence automatique. Il complète l’[exigence durable](EXIGENCE-QUALITE.md).

## Couverture et décisions

Évaluer les onze héros, toutes les familles ennemies et boss, les trois chapitres et leurs zones, les transitions, les modes conservés et les deux qualités graphiques. Pour chaque critère, consigner dans le suivi le contenu et le commit examinés, la référence de qualité choisie et datée, le résultat observable, les preuves, la personne ayant effectué la revue et les écarts restants. Une scène de référence sert à étendre la méthode ; elle ne valide pas le reste du contenu.

Utiliser les statuts **à évaluer**, **écart documenté** ou **critère démontré sur le périmètre indiqué**. Une preuve absente reste à évaluer. Aucun total, moyenne, score « AAA » ou pourcentage arbitraire ne permet de compenser un domaine insuffisant. La conclusion de parité exige une revue argumentée de l'ensemble des domaines et contenus, fondée sur les comparaisons pertinentes, sans écart majeur restant au regard des critères ci-dessous.

## Critères observables et preuves

| Domaine | Critère de revue | Preuves attendues |
|---|---|---|
| Personnages et art | Identités distinctes et cohérentes ; silhouettes, anatomie intentionnelle, costumes, matières et déformations aboutis depuis la caméra de jeu. Les ennemis et boss ont la même exigence de fabrication. | Séquences du moteur pour chaque personnage et famille, revue artistique comparée aux références ; sources éditables et provenance. |
| Animation et combat | Appuis, poids, transitions et prises d’armes crédibles ; contrôles réactifs ; préparation, trajectoire, collision, dégâts, effets et son concordants. Menaces, réactions et décisions tactiques restent lisibles en partie. | Jeu réel à 1× avec contrôles et son, locomotion et combat dans leurs états pertinents, essais humains et vérifications des contacts ; ralenti réservé au diagnostic. |
| Niveaux et environnements | Chaque zone a une fonction, une composition, une échelle et une finition cohérentes ; navigation, variété, progression et rythme tiennent sur les trois chapitres complets. | Parcours joués à vitesse normale, captures du moteur, revue artistique et essais humains de navigation et de progression ; durée réellement observée. |
| Rendu et lumière | Matières et échelles cohérentes, éclairage composé, ombres et contacts stables en mouvement ; effets et décors préservent la lecture. | Captures et séquences depuis les caméras réelles, scènes représentatives et chargées, revue dans les deux qualités et sur les écrans visés. |
| Récit et mise en scène | Enjeux, motivations et conséquences compréhensibles ; scènes, lieux, textes et réactions portent une progression cohérente et une mise en scène aboutie. | Parcours narratifs réels et retours humains sur la compréhension, l’implication et le rythme ; comparaison artistique contextualisée. |
| Audio | Identité musicale et sonore cohérente ; transitions, variantes, synchronisation, distance et mix servent l’action sans masquer les informations essentielles. | Écoute du jeu à 1× en exploration, combat et menus ; revue audio et essais humains avec les sorties audio indiquées, contrôle des volumes. |
| Interface et accessibilité | Lecture, commandes, retours, focus et navigation fonctionnent sur PC et téléphone ; l’information essentielle reste accessible, sans chevauchement ni dépendance exclusive à une couleur ou un son. | Tâches réellement effectuées à la souris, au clavier et au tactile, écrans et tailles documentés, essais humains sur les parcours concernés. |
| Physique et interactions | Sols, obstacles, armes et objets ont des contacts et réponses cohérents ; les interactions correspondent à leur représentation et restent fiables dans les situations jouées. | Séquences du moteur à 1×, cas de collision et d’interaction reproductibles, essais de jeu ; distinguer les systèmes produits des intentions. |
| Technique et performances | Chargement, stabilité, cadence, mémoire, sauvegardes et reprise permettent une expérience aboutie sur les appareils visés. Le réglage Léger conserve les règles et signes essentiels. | Régressions pertinentes sur le commit indiqué ; mesures de durée, cadence p50/p95/p99 et ressources sur PC et téléphone physiques identifiés, avec navigateur, résolution, qualité et scène. Toute cible chiffrée doit être motivée et évaluée. |
| Cohérence et plaisir de l’ensemble | Aucun héros, chapitre ou système n’est laissé à un niveau de finition inférieur ; choix, rythme, difficulté et sensations résistent à des parties complètes. | Couverture explicite de tout le contenu, parties humaines, retours et défauts consignés ; revue transversale de cohérence avec les références. |

Les tests automatisés étayent la stabilité et les règles ; les concepts générés n’attestent pas le rendu du jeu. Une simulation de téléphone ne prouve pas ses performances physiques. Les comparaisons artistiques et les retours humains doivent décrire leurs conditions et leurs limites ; ils ne deviennent pas une mesure universelle par l’ajout d’un label.

## Contraintes produit et état des livraisons

Conserver le navigateur Web sur PC et téléphone, le solo et les bots hors ligne sans serveur cloud ni API, les trois chapitres, dix héros initiaux et un héros secret, les profils locaux et sauvegardes compatibles, les archives et la direction approuvée de la Lame. Le LAN WebRTC direct avec appairage manuel, y compris téléphone ↔ téléphone sans PC, reste expérimental jusqu’à démonstration de son fonctionnement natif. Ces choix n’abaissent pas silencieusement la cible de qualité.

La 1.8 et toute livraison suivante sont des **candidates à cette exigence** tant que les preuves et revues ne la démontrent pas. Une publication atteste seulement la mise à disposition de son contenu vérifié ; elle ne certifie pas la parité AAA. Tout travail reporté ou annoncé reste ouvert jusqu’à production et évaluation effectives.
