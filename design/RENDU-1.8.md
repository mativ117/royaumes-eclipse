# Rendu 1.8 — atlas, lumière de lecture et sortie d’image

Passe du 26 novembre 2026 sur la base publiée **1.7-rc1**. Défaut traité : héros et créatures presque noirs, contraste diffus/spéculaire donnant un aspect plastique, différences de matière entre Haute et Léger. Le critère perceptible est de reconnaître tissu, cuir, armure et anatomie depuis la caméra du jeu, dans les deux qualités, sans augmenter le nombre de lumières ni de rendus d’ombre.

## Diagnostic sur les données réelles

Les générateurs `author_lame_reference.py`, `upgrade_roster_art.py`, `author_creature_reference.py` et `build_enemy_v16.py` appliquent explicitement la fonction de transfert sRGB → linéaire aux palettes avant d’écrire les pixels de leurs atlas. Les **octets effectivement embarqués** dans les onze héros et les trois créatures correspondent déjà à ces valeurs linéaires. Or glTF attend des couleurs de base encodées sRGB ; le chargeur r160 les marque donc correctement `SRGBColorSpace`, entraînant un second décodage de ces exports particuliers. Les textures de rugosité/métal et les normales ne présentent pas ce défaut.

Exemples : médianes des tuiles décodées avec Pillow depuis les images embarquées, puis comparaison avec la palette de la source éditable. Les valeurs sont RGB linéaires normalisées, sauf la colonne d’octets.

| Asset / matière | Octets présents RGB | Valeur linéaire prévue dans la source | Valeur reçue auparavant après second décodage |
|---|---|---|---|
| Lame / lamelles d’obsidienne | 3, 3, 3 | .0108, .0125, .0143 | .0009, .0009, .0009 |
| Lame / bronze patiné | 52, 20, 5 | .2049, .0783, .0174 | .0343, .0070, .0015 |
| Lame / brocart noir | 2, 2, 2 | .0093, .0087, .0079 | .0006, .0006, .0006 |
| Veilleur / laque | 19, 20, 25 | .0684, .0783, .0946 | .0065, .0070, .0097 |
| Veilleur / os de porcelaine | 57, 62, 66 | .2234, .2429, .2633 | .0409, .0482, .0545 |
| Veilleur / membrane | 10, 11, 16 | .0331, .0432, .0593 | .0030, .0033, .0052 |
| Raie / laque | 14, 18, 28 | .0530, .0721, .1089 | .0044, .0060, .0116 |
| Raie / os de porcelaine | 43, 57, 78 | .1697, .2223, .3053 | .0242, .0409, .0762 |
| Raie / membrane | 7, 10, 17 | .0261, .0400, .0679 | .0021, .0030, .0056 |

Le tissu de la Lame perdait ainsi plus d’un ordre de grandeur de lumière diffuse. Modifier la rugosité ou ajouter des sources plus fortes aurait compensé le symptôme. La correction restaure l’interprétation des atlas ; elle conserve les identités et les valeurs PBR de chaque matière.

## Correction et portée

`restoreAuthoredAtlasEncoding(root, assetId)` dans `src/material-surfaces.js` reçoit explicitement la racine d’un asset maison. Il utilise `LinearSRGBColorSpace` uniquement pour la carte de couleur mesurée : `color` pour les onze héros, `base` pour `warden`, `archer_color` pour `archer`, `shade_color` pour `shade`. Un asset inconnu ou une carte photographique garde son espace d’origine. L’opération est idempotente, ne crée aucune texture, et ne change ni les atlas, ni les GLB, ni les couleurs de matériau, ni les UV, ni les cartes ORM/normales. L’intégration aux points de chargement du jeu et de l’atelier appartient à la passe globale 1.8.

Cette compatibilité est volontairement limitée aux exports existants. Lors d’une future régénération, corriger l’écriture des atlas pour exporter de vrais pixels sRGB conformes à glTF, réexaminer les échantillons et retirer la compatibilité pour ces nouveaux exports. Les octets linéaires sur 8 bits ont déjà perdu des nuances dans les noirs : changer leur interprétation ne recrée pas cette précision.

## Pipeline, exposition et ombres audités

- **Entrées et espace de travail.** Three.js r160 active la gestion des couleurs. Les couleurs hexadécimales et les photographies Poly Haven sont sRGB ; les normales et ORM restent `NoColorSpace`. L’environnement synthétique est une texture sRGB convertie par PMREM en lumière linéaire. Seuls les atlas maison concernés reçoivent l’exception ci-dessus.
- **Sortie.** Haute employait une approximation ACES différente de celle de Léger, puis `pow(1/2.2)`, une saturation, une teinte et un vignettage additionnels. La composition utilise maintenant les chunks `tonemapping_fragment` et `colorspace_fragment` du runtime, comme le rendu direct. Scène et bloom restent linéaires ; le tonemapping et l’encodage d’affichage s’appliquent une seule fois à la fin. Haute conserve son bloom et son filtre spatial ; une égalité pixel à pixel entre les qualités n’est donc pas recherchée.
- **Repli matériel.** Sans cible HDR flottante, Haute rend directement avec ACES, comme Léger. Elle évite de tronquer les hautes lumières dans une cible linéaire 8 bits avant l’exposition. Aucun post-traitement n’est ajouté à Léger.
- **Exposition et éclairage existants.** Exposition **1.08**, ambiance **.42**, hémisphère **1.15**, soleil chaud **3.2**, directionnelle bleue **.55** et environnement PMREM conservés. Les atlas des héros conservent leur réflexion d’environnement à **.5** ; le relief, la rugosité et le métal restent pilotés par leurs cartes. L’éclairage doit être revu visuellement après restauration du diffus avant de retoucher ces valeurs.
- **Lecture des deux corps.** L’unique point de lecture de 16 cd s’éteignait avec la distance au joueur : à une préparation ennemie distante, son apport devenait très faible. Cette même source devient une directionnelle neutre **.65**, sans ombre. Elle éclaire la paire uniformément, garde une direction stable dans les trois chapitres et se masque au menu. Le cadrage, son hystérésis, les réglages d’effets réduits et la caméra de groupe restent identiques. Il n’y a ni nouvelle source, ni masque par couche, ni passe d’ombre supplémentaire.
- **Contacts.** Haute garde le soleil mobile et sa projection stabilisée de 1024², `normalBias=.014`. Léger garde le contact radial du héros et les contacts instanciés existants des ennemis, y compris les chapitres II/III. Aucun coût d’occlusion ambiante ou de contact supplémentaire n’est introduit. Le déplacement des ombres et l’ancrage restent à examiner à 1× dans les captures réelles de la passe globale.

## Sources et preuves

Réutilisation du référentiel existant, section 5, sources primaires **[R1] Three.js r160, [Color management](https://github.com/mrdoob/three.js/blob/r160/docs/manual/en/introduction/Color-management.html)** et **[R2] [Shadows](https://github.com/mrdoob/three.js/blob/r160/manual/en/shadows.html)**, déjà consultées le 17 novembre 2026. Vérification supplémentaire le 26 novembre dans les sources primaires embarquées de cette version : `vendor/three-addons.js` (`assignTexture` et chargement des couleurs de base), `THREE.ShaderChunk.tonemapping_pars_fragment`, `tonemapping_fragment` et `colorspace_fragment` de `vendor/three.min.js`. Aucune mise à niveau du moteur ou ressource externe nouvelle.

Contrôles exécutés sans navigateur ni contexte WebGL :

| Contrôle | Résultat et limite |
|---|---|
| `python tests/render_pipeline_v18.py` | PASS : trois tuiles réelles sur chacun des 14 GLB ; cinq racines réellement parsées avec le chargeur glTF et une fixture de texture CPU décodée ; défaut d’encodage mesuré, exception locale et idempotente, cartes/valeurs préservées. État du rendu vérifié sur quatre passes, repli Léger/LDR, restauration après erreur de chaque passe. Ne compile pas les shaders GPU. |
| `python tests/camera_direction_v16.py` | PASS : 24 paires de corps projetées en portrait/paysage, hauteurs 2.8/6, convergence à 30/60/120 Hz, hystérésis, effets réduits, caméra de groupe, une seule source sans ombre et direction stable après changement de lieu. |
| `node --check` sur les trois modules sources modifiés | PASS : syntaxe. |

Le relevé détaillé des tuiles est reproductible et écrit dans `/tmp/royaumes-render-pipeline-v18-report.json` par le contrôle CPU. Les captures avant/après Haute/Léger et la compilation GPU sont prises en charge séquentiellement par le responsable de la livraison ; elles ne sont pas déclarées passées par cette note de module avant leur exécution.

## Limites et suite

Ce correctif répare une erreur colorimétrique et rend le traitement de sortie cohérent. Il ne constitue pas une refonte du modelé, du drapé ou des boss. La perception des matières, les contacts en déplacement et l’équilibre des zones doivent être appréciés humainement dans le jeu et l’atelier après intégration. Les créatures encore anciennes conservent leurs matériaux procéduraux. Aucun niveau AAA atteint, gain de FPS ou performance d’un appareil physique n’est annoncé. Le prochain travail d’asset est un export sRGB correct, avec davantage de précision dans les noirs et une revue sous lumière neutre puis artistique.
