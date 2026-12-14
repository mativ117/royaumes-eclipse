# Publication GitHub Pages

- Dépôt : `mativ117/royaumes-eclipse`.
- Publication active : **GitHub Actions**, avec [`.github/workflows/pages.yml`](../.github/workflows/pages.yml), sur les envois vers `main` ou par déclenchement manuel.
- Le workflow exécute `scripts/prepare_pages.py` puis déploie `.pages-site`. Il publie les fichiers déjà construits, sans reconstruire le jeu. Le dossier `docs/` reste présent dans les adresses publiques ; il ne s’agit plus d’une source Pages `main /docs` ou `main /`.
- Séquence courante : [Le Passage des noms · 2.0-sequence-6](https://mativ117.github.io/royaumes-eclipse/docs/passage-des-noms/?v=2.0-sequence-6), [publication vérifiée](../refonte/2026/PUBLICATION.json).
- Campagne conservée : [1.10-rc1](https://mativ117.github.io/royaumes-eclipse/?v=1.10-rc1), [publication vérifiée](PUBLICATION-1.10.json). L’adresse principale redirige vers `docs/index.html`.
- Ancien lien conservé : https://mativ117.github.io/royaumes-eclipse/cathedrale-v03.html

L’artefact conserve `docs/`, `design/`, les redirections racine et les anciens HTML de `historique/`. Les sources éditables et les ZIP restent accessibles dans GitHub, hors de cet artefact.

## Mise à jour du jeu

Les versions 1.10 et 2.0-sequence-6 sont **publiées et gelées**. Ne pas reconstruire ou écraser leurs HTML autonomes, ressources ou ZIP. Pour une nouvelle fabrication :

1. Conserver les archives et preuves de la livraison précédente et changer la version concernée avant construction.
2. Pour Le Passage des noms, modifier `refonte/2026/web/`, `refonte/2026/core/` ou les ressources concernées ; suivre son [README](../refonte/2026/README.md) et utiliser uniquement `python3 refonte/2026/scripts/build.py`. Le constructeur refuse de réécrire sa version publiée.
3. Pour une nouvelle livraison de l’aventure historique, modifier ses sources `src/` et employer `python3 scripts/build.py` après changement du `VERSION` racine. Ce constructeur ne fabrique pas la route de refonte.
4. Vérifier le site localement et exécuter les contrôles pertinents, puis envoyer les sources et les pages générées ensemble sur `main`.
5. Vérifier la réussite du workflow, les fichiers réellement servis et le manifeste de la route concernée : `docs/passage-des-noms/version.json` ou `docs/version.json`. Consigner la publication et ses limites.

Ne pas éditer directement les sorties générées, dont `docs/index.html` et `docs/passage-des-noms/` : une prochaine construction remplacerait ces modifications.

## Ajouter une page indépendante

Un fichier `docs/exemple.html` devient accessible à `https://mativ117.github.io/royaumes-eclipse/docs/exemple.html`. Aucun changement du réglage Pages n’est nécessaire.

Les dossiers publiés sont publics. Ne jamais mettre de secret ou de donnée personnelle dans le dépôt.

## Archives

`historique/` conserve les anciens jeux et livraisons. Les ZIP restent dans [GitHub](https://github.com/mativ117/royaumes-eclipse/tree/main/historique/livraisons-zip). `design/GITHUB-INITIAL.md` conserve les anciennes instructions de création ; utiliser cette page pour la publication actuelle.
