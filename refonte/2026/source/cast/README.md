# Distribution · séquence 4

Quatre sources Blender 4.3.2 avec atlas intégrés : sentinel, oracle, porter et bell. Art et animations originaux, CC0-1.0, à partir des bibliothèques de sculpture déjà présentes dans le dépôt. Les fichiers de provenance accompagnent chaque GLB dans `../../assets/cast/`.

Fabrication depuis la racine :

```sh
blender --background --threads 4 --python refonte/2026/scripts/author_cast.py
python3 refonte/2026/scripts/build.py
```

Les deux fabricants refusent de réécrire une livraison publiée sans incrémenter `refonte/2026/VERSION`. Conserver les commits et preuves de la version précédente avant de fabriquer la suivante. Ne pas lancer les fabricants historiques pour cette route. Aucun service externe ou compte n’est nécessaire.

Les contacts, dégâts et collisions appartiennent au jeu ; les clips n’ajoutent aucun déplacement root. Les parties de costume sont regroupées en deux matériaux lors de l’export. Ces ressources restent des sculptures procédurales, avec une revue artistique finale à poursuivre.
