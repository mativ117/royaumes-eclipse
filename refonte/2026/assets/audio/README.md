# Les noms dans la pierre — source audio du Passage des noms

Composition et fabrication originales pour la séquence de refonte. Les timbres sont **synthétisés hors ligne** par addition de partiels, résonances modales et bruit filtré. Il ne s’agit pas d’un orchestre enregistré, d’un acteur, d’une bibliothèque de voix ou d’échantillons récupérés en ligne.

## Contenu

- Trois stems synchronisables de 48 secondes : `exploration` (tissu grave, souffle et motif incomplet), `tension` (couture harmonique et frottements espacés), `percussion` (peaux sourdes et pulsations avec silences).
- Vingt et un effets et variantes : pas pierre/bois, mouvement de lame, contact métal/pierre, garde, esquive, souffle de réaction, avertissement, pouvoir, interaction et deux résolutions. Les souffles ne contiennent aucune parole.
- `score.json` conserve tempo, notes, accords, intentions, valeurs de mix et graine. Le motif original de trois notes reçoit une réponse dans le cue de résolution.
- Les stems sont disponibles en Ogg et MP3 de repli ; les effets sont en MP3. `manifest.json` conserve durées, canaux, niveauxPCM, tailles et empreintes des fichiers. Les médias représentent environ 1,54 Mo.

## Reproduction

Depuis la racine du dépôt :

```sh
python3 refonte/2026/scripts/author_audio.py
python3 refonte/2026/scripts/check_audio.py
node refonte/2026/scripts/test_audio.mjs
```

Python/Numpy et FFmpeg sont nécessaires. La version FFmpeg effectivement utilisée et l’empreinte du générateur figurent dans `PROVENANCE.json`. Les options bitexact stabilisent les fichiers avec cette chaîne d’outils ; changer de version d’encodeur peut modifier les octets et les empreintes. Aucune connexion externe n’est nécessaire à la reproduction.

## Runtime

`web/audio.mjs` prépare un manifeste local sans créer de contexte audio. L’appel `unlock()` doit partir directement d’un geste utilisateur ; il crée/reprend le contexte, décode les buffers et démarre les trois stems au même instant. `setState()` module les couches, fige le son en pause et transmet la position/orientation de l’auditeur. Les effets ont une limite de 16 voix avec priorité aux avertissements. Leurs positions sont calculées dans le même espace 3D que la scène. Les avertissements et résolutions atténuent brièvement la musique, sans atténuer leur propre bus.

`setState({resolution:'released'|'broken'|'victory'})` joue déjà le cue correspondant une fois ; ne pas le doubler par un appel `play()`. Un retour à `resolution:null` permet une nouvelle résolution après un redémarrage. `setVolume()`, `setMuted()` et `dispose()` gardent leurs propres ressources séparées de la simulation.

## Vérification et limites

`VALIDATION.json` analyse les exports réellement décodés par FFmpeg : durée, empreinte, échantillons finis, crête et RMS. Le test Node vérifie contexte après geste, fichiers locaux et repli MP3, boucles synchronisées, limite de voix, priorité/ducking, résolution unique, position 3D, pause, volume et libération idempotente. Il utilise un faux contexte pour contrôler le cycle de vie ; il ne remplace pas l’écoute du vrai jeu.

L’écoute à vitesse normale dans la scène, au casque et sur téléphone physique, reste à effectuer. Les mesures de crête, de taille et les tests ne certifient ni esthétique AAA, ni orchestration interprétée, ni latence matérielle.

Licence des compositions et médias originaux : **CC0-1.0**, dédicace au domaine public. Sources de référence légale : <https://creativecommons.org/publicdomain/zero/1.0/>. Aucune ressource externe ou performance enregistrée n’est incorporée.
