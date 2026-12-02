# Paquet éditable 1.10

Le ZIP courant conserve le jeu jouable, les vingt exports GLB (une copie identique sous `docs/assets/`), toutes les sources Blender, scripts, licences, provenances, preuves 1.10 et tous les médias de la galerie de revue. La restauration des exports canoniques absents reste automatique au build, comme décrit dans [PACKAGE-1.9.md](PACKAGE-1.9.md).

Pour rester sous la limite GitHub de 100 Mio (104 857 600 octets), seuls les anciens PNG de démarrage `docs/previews/r191-*.png` et `design/preuves/1.9.1/**/*.png` sont exclus du **ZIP courant**. Aucun fichier du dépôt, aucune archive ni preuve historique n’est supprimé ou réécrit. Ces images restent accessibles dans le dépôt, son archive GitHub complète et sur Pages ; le manifeste `PAQUET.json`, champ `omissions`, conserve pour chacune chemin, taille, SHA-256 et URL GitHub brute/Pages.

Le plafond interne du ZIP est **104 000 000 octets**. Les archives antérieures restent intactes. `tests/package_materialization.py` vérifie la portée exacte de l’exclusion sur fixture sans construire le jeu ; `tests/package_release.py` vérifie le paquet final, les fichiers préservés, les vingt GLB, les omissions et leurs empreintes, ainsi que l’autonomie du HTML. Une estimation de compression ne remplace pas la vérification du ZIP effectivement produit.
