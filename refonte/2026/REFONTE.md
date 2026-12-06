# Les Royaumes de l’Éclipse — proposition de refonte 2026

2 décembre 2026. Base examinée : `a5797b6`, jeu public 1.10. Statut : **direction de production proposée et premières règles séparées du moteur**, pas nouveau jeu terminé. Le jeu public, ses profils, sources et archives restent conservés. Les choix de support et de liberté sur l’univers ont été soumis à l’utilisateur ; en attendant, les contraintes déjà validées restent la référence.

## Intention

**Ce que vous sauvez décide du monde que vous traverserez.**

Une aventure d’action fantastique dense, tactile et incarnée. Le soleil noir est un ouvrage humain : il a arrêté la disparition des royaumes en fixant les noms des vivants à la pierre. Le nom d’une personne peut encore devenir la clé d’une porte, le rythme d’une cloche ou le soutien d’une route. L’ouvrage fonctionne ; c’est précisément la raison pour laquelle ses gardiens refusent qu’on le défasse.

Les Porteurs cherchent à déplacer les vies que les autres veulent immobiliser ou détruire. Le voyage conserve trois chapitres, dix héros initiaux et un héros secret tant que le périmètre n’est pas changé. La qualité de référence doit s’étendre à tous ces contenus ; le premier lieu ne remplace pas la production finale.

Le titre « meilleur jeu de 2026 » exprime l’ambition. Il ne devient ni une garantie de prix, ni une note automatique. L’acceptation porte sur des parties complètes, des choix compris, des gestes lisibles, des ressources abouties et une cadence mesurée sur les appareils visés.

## Ce que l’audit impose de changer

| Constat réel | Décision de fabrication |
|---|---|
| Le récit 1.9 accompagne des quêtes existantes sans changer leurs règles (`src/lore-v19.js:2`, `src/journey.js:77`). | Une action de combat modifie réellement une personne, un passage et une étape du récit. |
| Sol et collision principalement XZ ; le sol est une union de rectangles (`src/game.js:100–123`, `src/world.js:69`). | Produire relief, support, seuils et navigation avec une physique 3D commune à la scène. |
| Règles, poses, entrées, DOM, son et rendu se rencontrent dans `src/game.js:361–404`. | Un noyau de simulation, un contrôleur d’acteur et des événements ; vues et audio consomment leur état. |
| Certains départs, arrêts et pivots sont tirés d’extraits de garde (`scripts/retarget_roster_animations.py:113–119`). | Fabriquer les transitions manquantes, puis régler les mélanges sur le déplacement réel. |
| Lame :86 136 triangles,26 joints, aucun morph ; Rempart :39 862 triangles, mêmes26 joints. Les doigts et visages ne sont pas articulés, la cape a deux os. | Revoir rig, déformations, prise et LOD selon ce que montre la caméra. Le nombre de triangles n’est pas une preuve de qualité. |
| Aucun WAV/OGG/MP3 sous `assets` ; musique et nombreux sons synthétisés (`src/story-audio.js:32–92`). | Composer et fabriquer des sons/timbres, variantes et silences, puis mixer une scène jouée. |
| Le chargement du héros attend toutes les familles et boss (`src/authored-avatar.js:42`). | Charger l’entrée et le héros choisis ; préparer le contenu suivant par scène. |
| Un état visuel participe à la solidité (`solidActive`, `src/game.js:110`). | La collision appartient à la simulation ; masquer un objet ne change pas sa présence physique. |

Le fixed-step 60 Hz, les GLB éditables, les contacts de lame, les profils validés, les contrôles de démarrage et le protocole LAN borné constituent de vraies bases à reprendre. Le renderer, le contrôleur ou les quêtes ne sont pas conservés par obligation s’ils empêchent cette production.

Les captures 1.10 examinées montrent aussi une architecture périphérique, de vastes surfaces répétitives et des silhouettes sombres peu modelées par la lumière. Une refonte du cadrage et de la composition doit accompagner celle des assets. Les captures des boss des chapitres II/III sont historiques 1.9, leurs ressources étant conservées en1.10 ; elles ne prouvent pas une nouvelle fabrication.

## Univers et dramaturgie

Trois forces défendent des besoins incompatibles :

- **Le Conservatoire** maintient villes et refuges en vie. Ses agents sacrifient des personnes à des fonctions permanentes ; ils savent aussi qui mourrait si le système s’arrêtait.
- **Les Déliés** rendent leurs noms aux vivants. Ils acceptent de perdre des lieux pour libérer ceux qui les soutiennent ; des habitants leur en veulent réellement.
- **Les Porteurs**, nos héros, refusent ce choix présenté comme inévitable. Ils tentent d’emporter les vies et les liens sans effacer leur prix.

La première rencontre est **Iria**, apprentie du Carillon, qui sait entretenir la Cathédrale mais ne parvient plus à faire reconnaître le nom de sa sœur à une porte. Elle marche, travaille, se défend et réagit. Son aide et ses erreurs doivent se voir avant d’être expliquées. **Sorel**, un conservateur, protège un refuge dont il connaît chaque habitant ; il n’est pas un obstacle anonyme destiné à fournir un monologue de méchant.

Les noms et biographies nouveaux restent une proposition. La Lame conserve sa direction approuvée ; les onze héros offrent des points de vue et des méthodes dans un même voyage. Une intrigue commune ne justifie pas des répliques et animations indifférenciées, et n’exige pas onze campagnes séparées.

Les trois chapitres posent trois questions :

| Chapitre conservé, recomposé | Enjeu incarné | Conséquence à produire |
|---|---|---|
| I · Cathédrale vivante | Qui soutient les lieux où l’on se croit en sécurité ? | Délier une personne change le rôle d’un passage et la voix du Carillon. |
| II · Chasse aux Souverains | Que rendre à ceux que l’on a appris à craindre ? | Les traces révèlent ce que les protecteurs défendaient ; leur résolution modifie l’aide obtenue au départ. |
| III · Convoi de l’Impossible | Que peut-on emporter ensemble ? | Les liens sauvés deviennent personnes, soutiens et responsabilités pendant le transport final. |

Chaque conséquence est locale, lisible et fabriquée. Les variantes rejoignent des étapes communes ; aucune promesse de monde intégralement simulé ou de milliers de branches.

## Mécanique commune : délier un serment

Un lien physique relie certains gardiens à une fonction et une personne. La préparation de leur attaque révèle où se placer ; une interruption ou une déviation réussie ouvre une fenêtre pour délier ce lien. La capacité existe pour tous les héros. Leurs armes déterminent comment créer cette ouverture. La libération redistribue la charge dans les contrepoids du lieu ; apprendre à préparer ce transfert explique pourquoi une rupture brutale peut détruire un passage.

La Lame gagne un angle par déviation ; le Rempart tient une ligne ; la Tisseuse déplace l’approche ; le Colosse engage une interruption lourde. Les autres kits doivent posséder leur propre intention. Réutiliser une explosion de zone avec une autre couleur ne termine pas leur fabrication.

Dans la rencontre de référence, deux issues sont jouables :

- **Délier** : le gardien est pacifié, la personne retrouve son nom et une passerelle demeure sûre. Cette résolution exige proximité, ouverture et engagement ; elle ne se déclenche pas depuis un menu distant.
- **Briser** : le gardien meurt, l’attache cède et la passerelle devient impraticable. Le détour reste accessible ; la personne en danger crée une réaction et une étape de sauvetage locale.

Le modèle ne désigne pas toute libération comme le choix toujours supérieur : temps, risque, occasion et intention des personnes doivent être réglés dans la séquence réelle. Il n’existe pas de jauge morale abstraite. Les coûts sont montrés avant un choix irréversible, et l’information essentielle reste accessible avec sous-titres ou son coupé.

## Combat et mouvement

Les commandes communes couvrent déplacement, attaque/charge, défense/déviation, esquive, pouvoir de classe et interaction. Les gestes de maintien et les dispositions tactiles évitent d’accumuler des boutons ; clavier, souris, manette et remappage restent pris en compte.

Chaque action utilise une définition unique : préparation, engagement, marqueur de contact, réaction, récupération et fenêtres d’annulation. Le déplacement vient d’une seule autorité : le contrôleur reçoit l’intention du geste et la physique corrige ce qui est réellement possible. L’animation et les sons reçoivent le déplacement et le contact résolus. Une fenêtre d’invulnérabilité explicite remplace les règles dispersées qui confondent parfois durée d’esquive et protection.

La locomotion doit inclure de vrais départs, arrêts, demi-tours, pas arrière et latéraux. Les pieds et la prise de l’arme se jugent sans particules, à vitesse normale. La cape accompagne le corps ; elle ne sert pas à cacher une transition ratée. Les héros lourds, rapides, tireurs et lanceurs disposent de transferts de poids et récupérations propres.

Les rencontres sont composées en petits effectifs finis. La Sentinelle ferme une ligne et engage sa masse ; l’Oracle maintient une attache ; le Porte-Ancre déplace le centre de la rencontre. Leur coopération crée un problème spatial. Les boss réinterprètent des gestes appris, avec intentions et contre-jeu propres ; l’augmentation des PV ne remplace pas une nouvelle phase.

## Premier lieu de référence : le Passage des noms

Dix minutes **visées**, à mesurer humainement. Une personne et un conflit sont introduits dans la première minute. Le parcours possède une approche, un refuge habité, un franchissement, un détour et une arène ; les différences de hauteur n’entrent en jeu qu’avec support, collision, caméra et navigation produits.

| Temps visé | Action et mise en scène | Preuve recherchée |
|---|---|---|
| 0–1 | Sous un voile monumental, Iria essaie de faire reconnaître sa sœur par une porte. Une note s’interrompt à chaque refus. | Le joueur peut expliquer qui a besoin de lui et voir son prochain geste. |
| 1–2 | Approche du Carillon, changement de niveau, petit geste réparateur. | Déplacement, appuis et interactions cohérents, aucune fenêtre de cours imposée. |
| 2–3 | Une Sentinelle seule : lecture du bouclier, engagement, récupération. | Comprendre une ouverture sans suivre un cercle clignotant. |
| 3–4 | Première libération du serment ; la personne et la passerelle réagissent ensemble. | La règle centrale possède une conséquence réellement jouée. |
| 4–5 | Détour intime ou raccourci défendu, puis réunion des routes. | Choix compris sans flèche permanente ; chaque route a une raison d’exister. |
| 5–6 | Refuge, travail quotidien, échange avec Sorel et Iria. | Comprendre pourquoi des habitants défendent le Conservatoire. |
| 6–8 | Sentinelle, Oracle et Porte-Ancre combinent leurs rôles. | Placement, priorité et maîtrise plutôt que vagues de remplissage. |
| 8–9 | Le Carillonneur défend le dernier serment. | Les changements de phase prolongent l’apprentissage et modifient une intention. |
| 9–10 | Résolution incarnée ; un nom, un passage et le motif musical changent. | Une conséquence mémorable donne une nécessité au chapitre suivant. |

Ce plan ne prouve aucune durée réelle. Les 10–15 minutes visées par chapitre restent la contrainte de départ. La référence est le premier outil de fabrication ; elle ne réduit pas le périmètre final aux personnages ou au lieu qu’elle contient.

### Ouverture : fabrication partielle depuis la séquence 6

Le refus de la porte est maintenant joué : déplacement d’Iria, main vers le vrai point de contact, appel puis refus sonore et lumineux, fil visible vers la passerelle. La libération ouvre la porte sculptée et Lise retourne la franchir par la rampe. Le menu et la partition instrumentale sont intégrés. Les voix, visages, sauvetage interactif de la branche brisée et jeu d’acteur complet ci-dessous ne sont pas tous produits ; ce texte reste leur scénario de fabrication.

### Scénario de référence

Le joueur prend la main sous le voile ; Iria est déjà occupée à une action, pas placée face à la caméra en attente d’un dialogue.

1. Iria pose une main sur la porte. Une note commence puis s’interrompt. « Lise. C’est son nom. Hier, elle l’ouvrait. » La porte reste fermée ; le nom de Lise est lié à son mécanisme et le fil remonte vers le gardien de la passerelle. Iria montre le contrepoids qui pourrait reprendre la charge.
2. Le joueur peut approcher et examiner l’attache. Sorel, visible au refuge : « Ne coupe pas. Ce fil tient aussi le pont. » Le coût existe dans la scène avant le premier choix.
3. L’approche de l’attache engage la Sentinelle. Iria se met à couvert par une route sûre. Le bouclier et le pas d’engagement expriment la menace avant tout avis d’interface.
4. À la libération, le gardien abandonne sa garde, la porte reconnaît un nom et la note peut finir. Iria regarde le gardien : « Tu peux le poser. » La passerelle demeure praticable.
5. À la rupture, le mécanisme de la passerelle cesse de répondre. Sorel montre le détour : « En bas ! Le contrepoids va céder. » Iria se déplace vers la personne menacée ; la nouvelle étape consiste à la rejoindre et la sauver, avec un chemin toujours disponible.

Ce texte est un scénario de fabrication. Voix, gestuelle, déplacements et mécanismes ne sont pas encore des scènes produites. Les paroles doivent pouvoir être relues et sous-titrées ; les conséquences ne reposent pas exclusivement sur l’écoute.

## Bible de fabrication commune

**Image.** Conserver noir, ambre, drapés, mystère et monumentalité. Donner aux matières une lumière qui révèle leurs volumes. Le ciel incandescent devient un point de composition ; il ne lave pas tous les plans. La Cathédrale associe pierre claire usée, fer sombre et lumière traversante ; le jardin oppose humide/végétal à des restes cérémoniels ; le convoi montre textile, attaches, gestes de maintenance et échelle du vivant. Chaque lieu possède avant-plan, espace d’action et horizon ; les détails utiles guident les routes.

**Personnages.** Proportions adultes, visage ou masque expressif par sa mise en scène, mains adaptées à l’arme, déformations d’épaule/hanche et costume lisible en mouvement. Une référence de rig doit précéder les nouvelles variantes. Les anciens GLB restent les sources de migration, pas des contraintes interdisant d’améliorer leurs mains ou drapés dans de nouvelles copies.

**Caméra.** Tester une troisième personne plus proche et souple, capable d’élargir un combat de groupe ; comparer au cadrage actuel avec les mêmes gestes. Garde-fous : acteur/cible visibles, sol lisible, collision caméra, continuité de la visée, contrôle souris/manette/tactile. La nouvelle caméra n’est pas imposée avant cet essai.

**Son.** Un motif incomplet porte la mémoire ; il se transforme à partir d’une résolution, pas d’une minuterie. Fabriquer thème, ambiances, armes, matières, souffles, présences et avertissements comme des ressources mixées. Les oscillateurs peuvent garder une fonction surnaturelle. Le son d’un vrai contact, d’une garde et d’un raté doit différer ; les avertissements laissent de la place aux paroles. Sources, licences, partitions et stems sont conservés.

**Interface.** Entrée centrée sur la promesse du voyage et le personnage ; réglages et chargement compréhensibles. En jeu : informations hiérarchisées, lecture à la demande, signes dans les lieux, HUD compact. Un menu n’explique pas une conséquence qu’aucun personnage ou objet ne montre.

## Fondation technique et choix de support

Le navigateur PC/téléphone reste la contrainte actuelle en l’absence de réponse la modifiant. Aucun moteur n’est présenté comme garant de la qualité. Godot 4.7.2, Blender 4.3.2, Node 24.22.3 et FFmpeg 7.1.5 sont présents sur cette machine ; aucune migration ou installation n’a été effectuée dans cette reprise.

| Option | Ce qu’elle permet de commencer | Limites et décision |
|---|---|---|
| Navigateur, Three.js + physique3D + scènes/modules | Réemployer le pipeline Web, GLB et profils ; introduire scène hiérarchique, contrôleur3D, chargement par lieu et règles séparées. | Il faut fabriquer les outils et adaptateurs. Rapier est une piste de contrôleur déjà documentée, pas un composant déjà intégré. WebGPU requiert une migration des matériaux et un repli testé. |
| Godot natif et export Web comparé | Éditeur de scènes, physique, navigation et animation déjà disponibles ; même contenu de référence à importer dans un projet séparé. Licence MIT. | L’export Web utilise le renderer Compatibility/WebGL2 ; il n’offre pas le rendu natif Forward+. Export, audio, mobile et sauvegardes doivent être vérifiés. |
| Unreal pour une priorité PC installable | Outils de production et rendu à étudier dans un environnement adapté. | Moteur non installé ici, infrastructure/disque et conditions de licence à valider. Pixel Streaming implique une application sur machine hôte et des serveurs ; ce chemin ne respecte pas le navigateur autonome sans serveur actuellement choisi. |

Recommandation actuelle : comparer une fondation navigateur propre et une petite scène Godot avec les mêmes assets et actions avant une migration globale. Si le navigateur est obligatoire, la décision se prend sur ses exports réels ; si le PC natif devient prioritaire, le renderer natif et ses outils peuvent peser davantage. Aucun nouveau compte, service payant ou coût d’hébergement n’a été engagé.

L’architecture visée possède un contrôleur d’acteur commun à l’aventure, au bot et à la réplique réseau. Le noyau reçoit commandes et vrais contacts ; il émet événements et état. La physique possède support et collisions. Les adaptateurs d’animation, rendu, audio et interface consomment des instantanés interpolés. Les scènes chargent leurs assets et rencontres. Les sauvegardes passent par un schéma versionné et un import explicite des anciens profils ; aucun programme natif ne lit magiquement le localStorage du navigateur.

Attention lors d’un import : les 14 anciens atlas ont un traitement colorimétrique particulier (`src/material-surfaces.js:3–12`). Une nouvelle copie doit normaliser leur encodage et garder une fixture de référence. Leur relecture naïve peut réintroduire l’assombrissement. Les nouvelles ressources doivent déclarer proprement couleur sRGB et cartes de données linéaires.

Le LAN manuel et le bot sans API restent dans le périmètre. Ils gardent leur accès1.10 pendant la migration ; le nouveau noyau n’est pas déclaré compatible avant port et validation. L’appairage natif entre téléphones reste à démontrer. Aucune fonctionnalité inutile n’est réintroduite pour augmenter une liste.

## Ordre de production et critères de passage

1. **Contrat commun + scène de déplacement.** Vérifier capsule, support, pente, marches, porte, caméra et projection d’un même état sur les vues. Les obstacles suivent les collisions, pas l’inverse. Comparaison moteur avec les mêmes données.
2. **Lame + Sentinelle + rencontre.** Fabriquer les transitions et prises manquantes, les vrais contacts et récupérations. Critère : reconnaître geste, impact et contre-jeu sans effet ni HUD, puis avec audio.
3. **Passage des noms complet.** Personnages incarnés, route et détour, libération, conséquence, composition et scène sonore. Critère : un nouveau joueur comprend son enjeu et ses choix, joue jusqu’à la résolution et peut les raconter.
4. **Extension du standard.** Étendre fabrication et règles aux trois chapitres, onze héros, familles, boss et interfaces ; réviser ceux qui n’atteignent pas la référence. Vérifier modes, profils et archives avant remplacement du lien public.
5. **Acceptation globale.** Parties complètes, écoute, accessibilité et mesures de p50/p95/p99, mémoire et chargement sur PC/téléphone identifiés. Conserver les écarts par contenu ; aucun test ou beau plan ne clôt la parité AAA.

Les cibles de cadence, LOD, textures et mémoire sont à établir sur des appareils identifiés. Elles deviennent des budgets mesurés dans les scènes chargées, pas des chiffres universels annoncés à partir de SwiftShader. Les séquences ont une revue artistique et humaine distincte des régressions techniques.

## Ce qui commence maintenant

`core/serment.mjs` est une première règle de jeu indépendante du renderer : fenêtre d’exposition, portée3D, résolution, état du passage et de la personne changent ensemble. Sa démonstration compare deux résolutions ; les tests vérifient horloge, contacts, invalides, absence de mutation et de blocage de progression. C’est une simulation de règles, pas une scène3D, un système réseau ou une preuve de qualité visuelle.

Le scénario, la bible et le contrat de séquence sont des sources éditables. La 1.10 reste gelée et jouable ; cette branche prépare un remplacement cohérent, sans publier un nouveau numéro qui annoncerait une fabrication encore absente.

## Sources primaires consultées le 2 décembre 2026

- [Godot — export Web](https://docs.godotengine.org/en/stable/tutorials/export/exporting_for_web.html) : WebAssembly/WebGL2, renderer Compatibility, export mono-thread et limites audio. Application : comparer le vrai export, conserver un chemin compatible GitHub Pages ; pas de transfert automatique des fonctions du renderer natif.
- [Godot — licence](https://godotengine.org/license/) : MIT et obligations de crédit ; aucun coût d’achat du moteur engagé.
- [Three.js — WebGPURenderer](https://threejs.org/manual/pages/webgpurenderer) : backendWebGPU et repliWebGL2 ; migration des shaders et du post-traitement. Application : prototype séparé, jamais un remplacement de classe non testé ; la documentation signale encore des limites.
- [WebKit — Safari26](https://webkit.org/blog/17333/webkit-features-in-safari-26-0/) : WebGPU disponible dans cette génération. Cela ne démontre ni présence sur tout téléphone ni cadence dans notre jeu ; détection et repli restent nécessaires.
- [RapierJS0.21 — contrôleur](https://rapier.rs/docs/user_guides/javascript/character_controller/) : translations corrigées, pentes, marches et support de plateformes ; rotations/style du geste et cas propres au jeu restent à traiter.
- [GDC2021 — Honoring the Blade, Theodore Fishman](https://www.gdcvault.com/play/1027184/Honoring-the-Blade-Lethality-and) : résumé officiel lu, vidéo non présentée comme visionnée. Retenu : expérience de combat voulue et données d’équilibrage doivent s’accorder sur l’ensemble des rencontres.
- [Epic — Pixel Streaming](https://dev.epicgames.com/documentation/en-us/unreal-engine/getting-started-with-pixel-streaming-in-unreal-engine) et [licence](https://www.unrealengine.com/license) : application hôte/serveur distincts du client navigateur, conditions commerciales à examiner avant adoption. Aucun serveur ni abonnement n’a été lancé.

Les recherches Blender, animation, environnement, audio et accessibilité déjà retenues restent dans `design/REFERENTIEL-QUALITE.md`. L’inaccessibilité du PDFGDC2026 de Ghost of Yōtei par l’outil de lecture n’est pas transformée en conférence visionnée ; aucune règle n’est attribuée à son contenu non examiné.
