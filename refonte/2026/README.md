# Le Passage des noms

**2.0-sequence-2 — séquence jouable de référence pour la refonte.**

**Audit de prise en main après livraison :** [cas reproduits, limites et ordre de correction](audits/2.0-sequence-2/AUDIT.md). Les essais à deux pouces montrent des défauts qui ne sont pas couverts par la réussite technique à trois doigts. L’audit n’a modifié ni le jeu publié ni les sauvegardes ; les travaux suivants attendent le retour de l’utilisateur.


Cette passe corrige la pause déclenchée par le joystick sur une perte de focus visible. Elle ajoute une zone neutre précise, les gestes simultanés vérifiés, des transitions de jambes stables, des enchaînements moins tardifs, des avertissements cohérents avec les attaques et des sons d’impact différenciés. La résolution s’ajuste progressivement en cas de rendu durablement lent ; aucune cadence sur matériel physique n’est encore revendiquée.


[Ouvrir le Passage des noms](https://mativ117.github.io/royaumes-eclipse/docs/passage-des-noms/) · [Direction de production](REFONTE.md) · [Sources Web](web/) · [Validation](VALIDATION.md) · [Publication vérifiée](PUBLICATION.json) · [Captures et audio](https://mativ117.github.io/royaumes-eclipse/docs/passage-des-noms/fabrication.html)

Avec la Lame d’Éclipse, rejoignez Iria, approchez le gardien de la passerelle et découvrez ce qui retient Lise. Délier le serment pacifie le gardien et conserve le passage ; le briser ferme la passerelle et laisse un détour praticable. La suite associe une rencontre de plusieurs familles au dernier serment du Carillon.

Cette route introduit une physique 3D avec support, marches et pentes, une caméra de troisième personne, des règles de combat séparées du rendu, des conséquences locales et une musique par couches avec effets audio exportés. Elle réemploie les modèles existants et leurs animations ; la fabrication complète des personnages reste à poursuivre.

## Jouer

| Action | PC | Téléphone |
|---|---|---|
| Se déplacer / regarder | ZQSD, WASD ou flèches / souris | Joystick gauche / glisser sur le décor |
| Frapper / charger | Clic gauche ou J ; maintenir pour charger | Frapper ; maintenir pour charger |
| Parer | Clic droit ou K | Parer |
| Esquiver / traverser | Espace / E | Esquive / Traversée |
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
