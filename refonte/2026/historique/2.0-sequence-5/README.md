# Le Passage des noms

**2.0-sequence-5 · caméra et limites du monde.**

[Entrer dans le passage](https://mativ117.github.io/royaumes-eclipse/docs/passage-des-noms/?v=2.0-sequence-5) · [Validation et limites](VALIDATION.md) · [Comparaisons du moteur](https://mativ117.github.io/royaumes-eclipse/docs/passage-des-noms/fabrication.html) · [Direction complète](REFONTE.md).

Les terrasses ont des limites continues et des soubassements. Les poteaux au premier plan s’estompent sans faire plonger la caméra sur le héros ; les vrais murs gardent leur collision, avec un retour progressif à la distance normale. Les obstacles devant le personnage restent visibles et solides.

Quatre créatures de cette route possèdent des sculptures et animations propres : gardien fermé, Oracle voilé, Porte-Ancre à six appuis et Carillonneur à couronne brisée. Les jambes continuent leur déplacement pendant l’engagement de lame ; impacts, blocages et parades produisent des réactions corporelles différentes.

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

Depuis la racine du dépôt, utiliser uniquement le nouveau constructeur :

```sh
python3 refonte/2026/scripts/build.py
python3 -m http.server 8765 --directory docs --bind 127.0.0.1
```

La route locale est `http://127.0.0.1:8765/passage-des-noms/`. Les sources de `web/`, `core/`, `vendor/` et `assets/` produisent `docs/passage-des-noms/`. La version de cette route est définie dans [VERSION](VERSION), indépendamment de celle de l’aventure historique. Les contrôles et les règles de travail figurent dans [AGENTS.md](AGENTS.md).

## Périmètre

Cette référence est jouable avec **la Lame uniquement**. Les trois chapitres, les autres héros, le duel contre bot et le LAN expérimental restent accessibles dans [l’aventure 1.10](https://mativ117.github.io/royaumes-eclipse/?v=1.10-rc1) ; ils ne sont pas encore portés dans cette nouvelle route. La référence ne réduit pas le périmètre final du jeu.

Les contrôles CPU, DOM et navigateur étayent les règles, les contacts, les parcours et le démarrage. La durée d’une partie humaine, les performances sur téléphone physique, le fonctionnement LAN natif et la parité artistique avec les références AAA restent à valider. Les captures logicielles ne prouvent pas ces résultats.
