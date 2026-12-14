# Le Passage des noms

**2.0-sequence-6 · La porte qui oublie.**

[Entrer dans le passage](https://mativ117.github.io/royaumes-eclipse/docs/passage-des-noms/?v=2.0-sequence-6) · [Validation et limites](VALIDATION.md) · [Comparaisons du moteur](https://mativ117.github.io/royaumes-eclipse/docs/passage-des-noms/fabrication.html?v=2.0-sequence-6) · [Direction complète](REFONTE.md).

Iria essaie réellement de faire reconnaître Lise à une porte sculptée. Elle approche, tend la main, reçoit un refus ; le nom remonte vers le gardien par un fil visible. Le joueur conserve ses commandes. Délier le serment ouvre la porte et permet à Lise de redescendre physiquement la rampe pour la franchir ; briser le serment la laisse fermée.

Le menu est composé autour de ce vrai lieu. La porte possède un GLB original et sa source Blender. L’éclairage réfléchi, les métaux, le ciel et les silhouettes lointaines sont repris. Une partition de chambre originale remplace les anciens timbres : violoncelle, cordes, harpe, piano, cors graves et timbales, fabriqués hors ligne avec une banque gratuite licenciée. Les pistes et sons restent locaux, sans API.

Les garde-corps, soubassements, occultations de premier plan et protections de caméra de la séquence 5 restent conservés. Les quatre créatures gardent leurs ressources originales de la séquence 4 ; leur anatomie et les animations de combat ne sont pas annoncées comme nouvellement refaites par cette passe.

La caméra peut se glisser depuis Frapper ou Garde avec le même pouce. Les annulations ne frappent plus ; les touches remappées ne conservent pas un ancien alias de déplacement. Une cible stable suit le combat, avec sa vie et son attache visibles. L’objectif complet se consulte en pause. Le premier gardien attend que vous ayez lu et choisi de commencer.

## Jouer

| Action | PC | Téléphone |
|---|---|---|
| Se déplacer / regarder | ZQSD, WASD ou flèches / souris au glisser ou capturée | Joystick gauche / glisser sur le décor, Frapper ou Garde |
| Frapper / charger | Clic gauche ou J ; maintenir pour charger | Frapper ; maintenir pour charger |
| Garde / parade | Maintenir clic droit ou K / presser au bon moment | Garde |
| Esquiver / traverser | Espace / E ; sans direction, esquive vers l’arrière | Esquive / Traversée |
| Cible / recentrer | R, remappable | Fiche de cible |
| Parler, examiner, délier | F près d’une interaction | Bouton contextuel |
| Pause et réglages | Échap ou Pause | Pause |

Le clavier se remappe dans **Commandes et réglages**. Qualités Détaillée/Légère, volume et réduction des effets y restent accessibles. Les paroles courtes peuvent être ouvertes en lecture complète.

Un refuge est enregistré après la première résolution du serment. **Reprendre** utilise ce point ; **Recommencer depuis l’entrée** réinitialise seulement cette séquence. Le point de reprise (`eclipse.passage.checkpoint.v2`) et les réglages disposent de leurs propres clés ; les sauvegardes 1.10 restent conservées.

## Construire et vérifier

La `2.0-sequence-6` est publiée et gelée. Pour la lancer depuis la racine du dépôt, servir les fichiers déjà construits :

```sh
python3 -m http.server 8765 --directory docs --bind 127.0.0.1
```

La route locale est `http://127.0.0.1:8765/passage-des-noms/`. Pour une nouvelle fabrication, conserver les preuves précédentes et incrémenter d’abord `refonte/2026/VERSION` ; le constructeur refuse de réécrire la version publiée. Utiliser alors uniquement le nouveau constructeur :

```sh
python3 refonte/2026/scripts/build.py
```

Les sources de `web/`, `core/`, `vendor/` et `assets/` produisent `docs/passage-des-noms/`. La version de cette route est définie dans [VERSION](VERSION), indépendamment de celle de l’aventure historique. Les contrôles et les règles de travail figurent dans [AGENTS.md](AGENTS.md).

## Périmètre

Cette référence est jouable avec **la Lame uniquement**. Les trois chapitres, les autres héros, le duel contre bot et le LAN expérimental restent accessibles dans [l’aventure 1.10](https://mativ117.github.io/royaumes-eclipse/?v=1.10-rc1) ; ils ne sont pas encore portés dans cette nouvelle route. La référence ne réduit pas le périmètre final du jeu.

Les contrôles CPU, DOM et navigateur étayent les règles, les contacts, les parcours et le démarrage. La durée d’une partie humaine, les performances sur téléphone physique, le fonctionnement LAN natif et la parité artistique avec les références AAA restent à valider. Les captures logicielles ne prouvent pas ces résultats.
