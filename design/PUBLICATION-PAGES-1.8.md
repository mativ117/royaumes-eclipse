# Publication Pages 1.8

Le dépôt 1.7 contient environ 927 Mo de fichiers suivis. Ajouter une nouvelle archive complète et son HTML autonome ferait dépasser la limite publiée d’environ 1 Gio. La publication doit utiliser un artefact public distinct du dépôt éditable.

`scripts/prepare_pages.py` copie `docs/`, `design/`, les adresses d’entrée et les HTML historiques, avec octets et chemins inchangés. Les ZIP, sources Blender, tests, caches et fichiers d’environnement ne font pas partie de l’artefact. Tous les ZIP et sources restent dans GitHub ; leurs liens raw et le ZIP généré du dépôt sont conservés. Le manifeste `publication.json` indique les empreintes et la taille publique. L’outil refuse liens symboliques, écrasement et sortie dans les dossiers sources ; limite locale de 600 Mo.

Le workflow `Publish game` est déclenché seulement par un push sur main ou manuellement, avec checkout restreint, identifiants non persistés et quatre actions officielles épinglées par SHA. Permissions limitées à lecture du contenu et au déploiement Pages/OIDC. Il publie les fichiers de build contrôlés, sans télécharger de dépendance de jeu et sans réécrire les binaires. Les adresses racine et `/docs/` restent identiques.

Le test CPU `pages_publication.py` vérifie l’allowlist, les octets, les chemins anciens et les refus de symlinks/écrasement. La configuration distante et le déploiement ne sont annoncés comme réussis qu’après leur contrôle dans `PUBLICATION-1.8.json`.

## État constaté le 30 novembre

Le code `aa1efba` et le workflow sont dans GitHub. Le workflow dédié réussit, mais la source est encore `legacy`, `main`, `/` ; le déploiement automatique concurrent a aussi réussi et a supprimé le manifeste public `publication.json`. L’API de modification renvoie 403 « Resource not accessible by integration ». L’administrateur doit sélectionner GitHub Actions dans Settings → Pages → Build and deployment → Source ; le workflow dédié pourra ensuite republier. Ce point reste ouvert tant que le réglage et les octets publics n’ont pas été vérifiés.
