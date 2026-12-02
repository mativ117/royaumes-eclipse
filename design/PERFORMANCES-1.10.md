# Budget du rendu — 1.10

Source : `src/render-budget-v110.js`. Références techniques réutilisées : Three.js r160 Shadows, Optimize Lots of Objects et la distinction CPU/GPU du référentiel ; le `RoyaumesReflector` vendored désactive déjà le recalcul d’ombre pendant sa passe. Aucun outil, serveur, ressource ou coût nouveau.

## Travail retiré du rendu

Le bassin de l’Atrium relançait un rendu complet de la scène à chaque image Haute. Le module conserve sa dernière texture valide et programme ses mises à jour : plafond nominal 30 Hz sur pointeur fin, 20 Hz sur pointeur grossier, environ 12 Hz sous pression observée. Le shader de rides continue à chaque image. La première vue, une réorientation importante, un déplacement de caméra et un changement de taille/qualité invalident le cache. Sur pointeur grossier ou sous pression, deux mises à jour du miroir sont espacées d’au moins deux frames, y compris si la cadence principale est déjà basse. Le miroir ne devient ni vide ni un faux plan lorsqu’une mise à jour est sautée.

Les sous-arbres visuels des créatures authored sont écartés seulement au-delà de 18 unités du joueur et entièrement hors du frustum agrandi. Un volume conservateur tient compte de la taille de l’acteur. Le retour dans le champ ou la bande de combat restaure le corps avant la frame. Les corps mourants et les acteurs retirés sont rendus à leur propriétaire de cycle de vie. Le module ne modifie **jamais** `e.root.visible`, les racines logiques, les PV, les cibles, les collisions, les marqueurs/traits de préparation ou les sprites de santé. Les racines supportées sont `authoredFamily.root`, `authoredBoss.root`, `authoredEnemy.root` et `creatureReference.root`.

## Résolution et qualité

La qualité Haute conserve les modèles, matières, lumières et règles. La résolution peut varier par paliers de 0,125 entre DPR 1 et le maximum demandé (plafond 1,5), après une période active stabilisée d’au moins 2,5 s et un signal durable de cadence lente. Une cadence rapide durable restaure les paliers plus lentement, avec hystérésis. Menu, pause, chargement, onglet masqué, contexte perdu et interruption longue réinitialisent la mesure. Le réglage Léger garde sa résolution 1 et les mêmes informations de gameplay ; aucune qualité Léger n’est imposée ou enregistrée automatiquement sur téléphone.

Ces intervalles RAF servent à piloter un budget de rendu. Ils ne mesurent pas seuls le temps GPU, ne certifient pas un débit sur iPhone et ne constituent pas une mesure de performance sur un appareil identifié. Les seuils restent à éprouver humainement, notamment le reflet en mouvement et la netteté sur téléphone.

## Intégration et preuves

Initialiser après `initPresentation()` et les objets de scène. Après caméra, occlusion et préparation de scène, avant le dessin :

```js
updateRenderBudgetV110(rawElapsed);
beginRenderBudgetFrameV110();
try { renderPresentation(); }
finally { endRenderBudgetFrameV110(); }
```

`renderBudgetSummaryV110()` expose le travail cumulé de **toute la frame**, y compris reflets, ombres et post-traitement. `renderer.info.autoReset` est désactivé entre begin/end, puis restauré à sa valeur antérieure. Il ne faut pas utiliser uniquement les compteurs de la passe composite finale. `disposeRenderBudgetV110()` restaure le callback du miroir et les visibilités dont le module est propriétaire.

Pour les captures à temps virtuel fixe : appeler `setRenderBudgetReviewV110(true)`. Cela suspend l’adaptation de résolution sans désactiver le miroir programmé ni le culling. Le ratio courant est retourné pour être consigné ; garder le même ratio avant/après. Réactiver via `setRenderBudgetReviewV110(false)` avant les essais RAF natifs. Le flag interne `renderBudgetV110.adaptive` peut également être désactivé dans un protocole technique, sans changer l’interface produit.

`python tests/render_budget_v110.py` contrôle les vrais calculs Three.js de frustum et la propriété des racines, avec un renderer CPU comptable : 120 frames produisent 46 rafraîchissements du miroir, 2 480 appels modélisés contre 3 960 sans programmation ; sur 20 frames lentes à pointeur grossier, 10 reflets. Cette réduction structurelle est une **simulation de comptage**, pas une mesure GPU, un FPS matériel ou une validation artistique. Les tests contrôlent aussi les coupes de caméra, redimensionnement, absence de mutation de gameplay, reprise de visibilité, décès/nettoyage, hystérésis DPR, exclusions et mode de revue.

L’intégration dans le vrai moteur, les comptes de frame réels avant/après, la revue du reflet, la durée de session et les appareils physiques restent à vérifier par la clôture racine. Aucune parité AAA ni fluidité matérielle acquise n’est annoncée.

## Mesure réelle du moteur — 2 décembre

Dix-huit images complètes par scène, caméra préparée identiquement,960×540, DPR1, Standard, seed1010, horodatage1/60s contrôlé. Les compteurs incluent reflets, ombres et post-traitement. La version1.9.1 est comparée à la1.10 dans le même Chromium SwiftShader.

| Scène | Appels moyens avant → après | Triangles moyens avant → après |
|---|---:|---:|
| Atrium |660 →444 (−32,7 %) |422592 →315095 (−25,4 %) |
| Nef |211 →171 (−19,0 %) |298139 →212651 (−28,7 %) |

Le reflet de l’Atrium reste dessiné périodiquement :341 à650 appels par image selon son rafraîchissement. Les nouveaux modèles peuvent coûter davantage par acteur proche ; la diminution totale vient de la cadence des reflets et du travail visuel évité hors champ. Les résultats restent propres aux scènes et réglages documentés. Aucune cadence matérielle n’en est déduite. Rapports : `RENDER-WORK-1.10-before.json`, `RENDER-WORK-1.10-after.json`, `preuves/1.10/render-comparison.json`.
