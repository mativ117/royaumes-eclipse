# Interface 1.8

Trois informations directes : vitalité, objectif/action et disponibilité des gestes. Carte, Repère et Pause restent accessibles. Les outils secondaires passent dans un tiroir sur écran compact ; sur PC large, les accès restent directs et un résumé Héros ouvre les informations annexes. L’affichage détaillé conserve ses informations et son choix d’ouverture après redimensionnement. La vitalité chiffrée est séparée du texte de recharge pour éviter les doublons.

Les boutons d’origine sont déplacés sans remplacer leurs handlers : mêmes IDs, raccourcis et remappage. Les modals existantes gardent leur état et leur pause. Le tiroir bloque les touches de combat seulement lorsqu’il est ouvert, conserve Tab/Espace/Entrée natifs et rend Échap au jeu une fois fermé. Le retour du focus attend la visibilité du HUD après fermeture d’une fenêtre. L’interface ne crée pas de boucle de simulation ou de réseau.

Le test DOM `interface_quality_v18.py` emploie les vrais fragments et modules avec GPU désactivé : 24 combinaisons de dimensions, présentation et pointeur, cibles tactiles de 44 px, focus, remappage, outils, fermetures et limites horizontales. Les vraies scènes et les boutons tactiles sont aussi revus dans le moteur ; aucune ergonomie humaine ou performance mobile n’est déduite du test.
