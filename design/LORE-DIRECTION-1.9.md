# Direction du voyage · candidate 1.9

Le défaut traité est un démarrage qui accumulait explications, galerie, chronique et réglages sans premier geste évident. La nouvelle page réunit identité, vrai personnage 3D, promesse personnelle et départ ; les trois lieux deviennent les étapes d’un même sauvetage. Cette passe produit une composition et des paroles en situation, sans revendiquer la parité AAA ni une durée humaine validée.

## Règle commune

Le soleil noir efface les noms, donc les liens entre les personnes et les lieux. Le Carillon sauve une première voix ; cette voix permet de retrouver les gardiens du jardin ; le jardin rend au colosse la lumière qu’il faut transporter. La victoire garde quelque chose en vie. Elle ne transforme pas les Souverains en trophées.

| Domaine | Règle de fabrication commune aux trois chapitres |
| --- | --- |
| Image | Noir profond, ambre réservé à la mémoire et au passage, ivoire usé. Un foyer visuel utile par arrivée ; le vide donne une échelle. Le danger conserve son code rouge, distinct de l’ambre du récit. |
| Héros | Une silhouette, une arme, un geste et une promesse propres. La Lame garde sa direction approuvée. Les onze promesses du menu décrivent l’intention du joueur, sans inventer une biographie ou un système de quêtes. |
| Architecture | Cathédrale : grande nef et voix absentes. Jardin : anciennes voies cérémonielles retenues par les racines. Convoi : village et attaches sur un être qui porte des vies. Drapés et suspensions doivent montrer poids, usage et échelle ; aucun nouvel obstacle ne coupe un chemin existant. |
| Son | Pierre et note isolée dans la Cathédrale ; pluie, fer et respiration végétale au jardin ; attaches, vent et pulsation grave au convoi. L’avertissement d’un coup prime sur la musique et le récit. Les partitions synthétiques existantes restent provisoires ; les paroles 1.9 sont écrites, sans fausse annonce de doublage. |
| Pouvoirs | La couleur et la forme identifient une fonction jouable : protection, passage, déplacement, chaleur, résonance. La lumière raconte ce qui est préservé ; un ajout narratif ne modifie ni dégâts, ni invulnérabilité, ni prix du serment. |
| Présentation | Grandes lignes, règles et espaces ; un portrait réel du héros, aucun poster présenté comme rendu du moteur. Options par disclosures. Une seule parole courte à l’écran ; le héros reste contrôlable. |

## Proportions et lecture des formes

La Lame approuvée sert de référence adulte : hauteur anatomique 2,114 unités et 7,34 têtes dans sa source. Conserver ce rapport et les articulations lors d’une reprise ; les différences de taille et masse des autres héros doivent rester intentionnelles. Les grands boss se lisent par la répartition des masses et des membres, pas par l’agrandissement d’une figurine. La précision anatomique de tous les acteurs reste à réviser depuis la caméra réelle.

La pierre possède une rugosité diffuse et des joints à échelle stable ; le métal huilé reste plus lisse, le textile reçoit des plis larges et une trame secondaire. Le contraste ivoire/fer sombre révèle masque et articulations. Un nouveau volume décoratif doit respecter les parcours ou recevoir sa collision ; les éléments de plafond ne projettent pas de bandes parasites sur les combattants. La même interprétation colorimétrique s’applique à l’atelier et au jeu.

## Première minute : comprendre puis faire

La page dit en trois phrases ce que l’Éclipse prend et ce que le joueur emporte. Le personnage sélectionné apparaît via l’iframe 3D existante ; son équipement et sa promesse changent avec la sélection, les dix héros initiaux et le secret conservant leurs règles. Le départ reste disponible si l’aperçu ne charge pas.

À l’entrée de la Cathédrale, l’âme dit « Maintenant, même les portes m’oublient. » Le héros répond qu’il la conduira au Carillon. Le journal conserve le premier geste réel : approcher une offrande. Le serment déclenche la réponse de la pierre ; l’approche du premier ennemi déclenche une réaction, et non un chronomètre. Le joueur peut continuer à marcher ou combattre, passer les paroles ou réécouter le lieu. Les commandes configurées restent celles du jeu.

| Chapitre | Arrivée et intention | Conséquences montrées aux étapes réelles | Conclusion |
| --- | --- | --- | --- |
| I · Cathédrale vivante | Une âme a perdu jusqu’au souvenir de son nom ; la guider au Carillon. | Premier serment ; première menace ; escorte réellement achevée ; chant du Carillon retrouvé ; réveil du Veilleur. | L’âme peut enfin dire « Je me souviens ». Le passage vers le jardin existe à nouveau. |
| II · Chasse aux Souverains | Des protecteurs ont oublié qui ils défendaient ; lire leurs traces. | Première trace lue ; accords ouvrant l’Observatoire ; réveil du Souverain. La première rencontre conserve une réaction propre. | Les racines s’ouvrent et la lumière peut rejoindre le colosse. |
| III · Convoi de l’Impossible | Le colosse porte un peuple et une lumière fragile ; soutenir ce qui nous porte. | Éveil par la lanterne ; réparation des liens ; route effectivement choisie ; cœur exposé ; réveil du Mange-Aube. | On peut de nouveau nommer le matin. Les lanternes n’ont plus besoin de le remplacer. |

Les textes prolongent `STORY_CHAPTERS` dans `src/story-audio.js`, les titres de `CHAPTERS` et les conditions de `journeyGoals()`. Aucun objectif, ordre de runes, sauvegarde, héros, IA ou condition de victoire n’est changé. La chronique complète reste accessible à la demande.

## Sources, intégration et preuves

Sources éditables originales : `src/lore-v19.js` et `src/opening-experience-v19.js`, sans asset externe ni coût de génération. Réemploi du référentiel local : [narration par l’environnement et interface](REFERENTIEL-QUALITE.md), dont la source primaire GDC *What Happened Here? Environmental Storytelling* (résumé officiel déjà documenté ; pas une nouvelle vidéo visionnée). Les principes retenus sont intention du lieu, conséquences et interprétation active, adaptés aux quêtes existantes.

Intégration : inclure `lore-v19.js`, puis `opening-experience-v19.js` avant les écouteurs d’`input-settings.js`. Appeler `initOpeningExperienceV19()` après les init de galerie, aperçu, sessions, commandes et interface 1.8. Dans la frame, appeler `updateOpeningExperienceV19(elapsed)` après `updateEncounterPresentation(elapsed)` ; l’ancien emplacement textuel est remplacé par le canal unique. `resetOpeningExperienceV19('restore')` peut être appelé après une restauration ; le module détecte aussi les changements d’acteur, de chapitre et d’objet d’épreuves. `finishOpeningChapterV19(won)` ajoute la conséquence au véritable écran de fin. Les pauses, cartes et choix cachent la parole ; aucun timer ne ferme une phrase ou ne bloque le jeu.

Vérification du 30 novembre 2026 : `node --check` sur les deux modules ; `python tests/opening_experience_v19.py` passé avec Chromium, `--disable-gpu --disable-software-rasterizer`. Le test utilise le vrai template, galerie, aperçu, sessions, chronique, commandes et focus, avec progression simulée : conservation des IDs/handlers, onze héros et secret, sept tailles de 320 à 1920 px, cibles d’action ≥44 px, chapitres et modes, activation native Espace sans esquive, priorité avis/interaction/menace, absence de timer forcé, skip/rappel, restauration et réessai. Mesures DOM : `/tmp/opening-v19-dom-layouts.json`. Capture de composition DOM : `/tmp/opening-v19-menu-dom.png`, sans modèle chargé et explicitement sans valeur de preuve du moteur.

Restent à examiner dans l’intégration : cadrage du vrai modèle dans l’iframe, composition depuis la caméra du jeu à vitesse 1×, compréhension de la première minute et des conséquences par une personne qui découvre le jeu, lecture sur téléphones physiques, musique/son et rythme sur toute la traversée. Les dialogues ne remplacent pas le jeu d’acteur, le doublage, les décors ou les animations encore à produire.
