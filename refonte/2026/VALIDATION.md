# Validation · séquence 5 · monde et caméra

Cette passe traite les limites de plateforme peu lisibles et la caméra brusquement rapprochée par les poteaux. Elle conserve les commandes, les quatre créatures, les gestes, les sauvegardes et les issues de la séquence 4. Le périmètre reste la Lame et le Passage des noms ; autres héros, chapitres, bot et LAN historiques restent dans la 1.10. Aucun agent n’a été utilisé.

## Résultat fabriqué

- **Caméra distincte de la physique du personnage** : volume lié au plan proche, FOV constant, léger décalage d’épaule, contrôle final de la position interpolée. Les vrais murs, portes de progression et sols restent des obstacles de caméra. Le retour après dégagement attend 0,22 s et se limite à 2,6 m/s, pour éviter un saut immédiat vers la distance complète.
- Poteaux, petits éléments et architecture décorative entre caméra et héros ont un masque de premier plan dans les géométries regroupées. Le corps reste lisible sans raccourcir le bras devant chaque poteau. **L’estompage conserve la collision des objets et leurs ombres** ; le couvert devant le héros et les sols ne sont pas effacés.
- **Limites tirées des vrais supports** : garde-corps continus sur les bords exposés, ouvertures conservées vers refuge, rampe, escaliers, pont et détour ; flancs de rampe/marches et soubassements maçonnés. Quand le pont est brisé, le dernier palier reçoit une barrière visuelle et physique correspondante. Les fondations ne restaurent pas son support.
- La scène garde **24 maillages regroupés** dans le contrôle de fabrication. Le traitement ne crée pas un matériau transparent ou un appel de rendu par poteau. Cela ne constitue pas une mesure de FPS sur appareil physique.

## Preuves

Les [reproductions avant](preuves/camera-world/avant.json) et [après](preuves/camera-world/apres.json) utilisent le même niveau, des positions prescrites, le rendu du vrai moteur, PC 1100×750/DPR1 en Léger et des angles connus. Devant le poteau d’entrée, la distance de l’œil à la caméra passe de **0,91 m à 8,20 m**. Au refuge, elle passe de **1,48 m à 8,20 m**. Le léger décalage d’épaule fait partie de la nouvelle caméra ; ce n’est ni un benchmark d’images ni une mesure matérielle. Une revue finale ajoute les piliers décoratifs du Carillon.

Les [sept suites CPU](preuves/integration-cpu.json) couvrent : reproduction sur le vrai poteau, collision du personnage conservée, mur réel, retour borné, orbite et volume de projection ; frontières physiques et refuge ouvert ; support du pont réellement absent ; seize cas de physique ; deux routes et douze marches ; géométrie/collisions communes ; vingt cas de combat ; premier plan limité au héros, sols opaques et programme shader conservé.

Les [contrôles natifs](preuves/browser-all.json) de la dernière fabrication sur PC 1100×750, portrait 390×844/DPR3 et paysage 844×390/DPR3 passent : RAF, pixels, mouvement/attaque/caméra à deux pouces, annulation et pause/reprise. L’intégration contrôlée atteint les deux issues du serment, la reprise, les trois familles et la conclusion au Carillon, avec positions placées et vrais contacts, sans PV assignés. La revue caméra finale couvre aussi les piliers décoratifs du Carillon, sans erreurs. Les empreintes des modules examinés correspondent à la fabrication finale déterministe. Les shaders sont contrôlés dans Chromium WebGL logiciel, avec collecte des erreurs de compilation de console ; ces essais ne certifient pas Safari physique.

## Références et limites

Documentation officielle consultée le 3 décembre : [Spring arm / plan proche et volume balayé](https://github.com/godotengine/godot-docs/blob/master/tutorials/3d/spring_arm.rst) et [Three.js r160 Material.onBeforeCompile](https://github.com/mrdoob/three.js/blob/r160/docs/api/en/materials/Material.html). Le site de documentation Godot refusait l’accès ; le miroir officiel a été lu. Ces principes sont appliqués au moteur existant, sans migration.

Les murs peuvent encore nécessiter un rapprochement réel ; une caméra ne traverse pas arbitrairement un volume fermé. Les détails d’architecture, les déformations des personnages, la durée et difficulté humaines, les performances et la chauffe sur PC/téléphone identifiés restent ouverts. Le fond monumental conserve des formes procédurales. La parité AAA n’est pas déclarée par ces contrôles.

[Archive gelée de la séquence 4](historique/2.0-sequence-4/ARCHIVE.md). Publication vérifiée le 4 décembre : [relevé](PUBLICATION.json), workflow **47298867694** réussi pour `388c050`. Les **102 fichiers** publics et les six modèles historiques contrôlés sont conformes ; scène et commandes natives publiques passent. La livraison est gelée ; les deux fabricants refusent de réécrire ses ressources.
