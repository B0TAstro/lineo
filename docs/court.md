# Court détecté

Comment l'app trouve le court toute seule, en **v0.8**, sans modèle de vision : OpenCV pour les pixels, de la géométrie en TypeScript pour le reste. La recherche part quelques secondes après le début du match, puis à chaque point tant qu'aucun court n'est placé. Elle donne les mêmes 4 points que le calibrage manuel, que le joueur peut ajuster dans « Calibrer ». Les réglages et leurs mesures sont dans [`CLAUDE.md`](../CLAUDE.md#court-détecté-v08).

![Suivre la balle et le court, sans IA](images/slides/vision.png)

Image pour les slides : [`images/court.png`](images/court.png) (`npm run docs:images -- court` la regénère depuis ce fichier).

```mermaid
%%{init: {'theme':'base','flowchart':{'wrappingWidth':460},'themeVariables':{'fontFamily':'Helvetica, Arial','fontSize':'15px','primaryColor':'#FFFFFF','primaryTextColor':'#0A0A0A','primaryBorderColor':'#161816','lineColor':'#0A0A0A','clusterBkg':'#F5F6F4','clusterBorder':'#161816'}}}%%
flowchart TB
  MATCH["🎬 <b>Match en cours</b> · aucun court placé<br/>un fichier vient d'être écrit :<br/>3 s après le début, puis à chaque point"]
  TERRAIN["🎾 <b>Terrain de la session</b><br/>lieu + surface + format → réglages<br/><i>courtConfig</i>"]

  subgraph LIRE["1 · Lire quelques images · module natif clip-frames · native/ClipStills"]
    direction LR
    L1[("Fichier .mp4<br/>qui vient d'être écrit")]
    L2["<b>9 images</b> réparties<br/>sur sa durée<br/>1280 px de large, RGB"]
    L1 --> L2
  end

  subgraph MASQUE["2 · Trouver les pixels de ligne · OpenCV · native/OpenCvLineMask"]
    direction LR
    M1["<b>Top-hat</b> sur le gris :<br/>ce qui est plus clair<br/>que le sol autour<br/>et plus fin que 17 px"]
    M2["<b>Vote</b> sur les 9 images :<br/>les joueurs bougent,<br/>les lignes non"]
    M3["Retirer les zones denses :<br/>public, grillage, mur"]
    M4(["<b>Masque des lignes</b><br/>+ droites de Hough<br/>les plus fortes"])
    M1 --> M2 --> M3 --> M4
  end

  subgraph LIGNES["3 · Une droite par ligne peinte, en deux directions · TypeScript pur · logic/paintedLines, lineFamilies"]
    direction LR
    P1["<b>paintedLines</b><br/>chaque droite est réajustée<br/>sur ses pixels, réduite à<br/>sa peinture continue,<br/>puis prend ses pixels"]
    P2["<b>lineFamilies</b><br/>les lignes parallèles au sol<br/>visent un même point<br/>de l'image"]
    P3(["<b>Deux directions</b><br/>en travers du court<br/>et le long du court"])
    P1 --> P2 --> P3
  end

  subgraph MODELE["4 · Ajuster le modèle du court · TypeScript pur · logic/fitCourt, refineCourt"]
    direction LR
    F1["Chaque paire de lignes<br/>est essayée comme<br/>chaque paire de lignes<br/>du court réel"]
    F2["<b>Tamis</b> : une 3e ligne<br/>confirme, les 4 croisements<br/>tournent dans le bon sens,<br/>le court est vu du dessus"]
    F3["<b>Score</b> : la peinture<br/>du modèle qui tombe<br/>sur des pixels de ligne"]
    F4["<b>refineCourt</b><br/>une homographie<br/>par tous les croisements"]
    F5(["<b>Court</b> ou rien :<br/>60 % du tracé sur la peinture,<br/>5 lignes sur 9"])
    F1 --> F2 --> F3 --> F4 --> F5
  end

  subgraph APP["5 · Dans l'app · CourtFinder, CourtCalibration, ui/CalibrationLayer"]
    direction LR
    A1["<b>Trouvé</b> : les 4 points<br/>sont posés, les lignes<br/>s'affichent sur l'aperçu<br/>et le replay"]
    A2["« Calibrer » :<br/>le joueur glisse<br/>les points à la main"]
    A3["<b>Pas trouvé</b> : nouvel essai<br/>au point suivant,<br/>message 3 s dans Infos"]
    A1 ~~~ A2 ~~~ A3
  end

  MATCH --> LIRE --> MASQUE --> LIGNES --> MODELE --> APP
  TERRAIN -.-> MASQUE
  TERRAIN -.-> LIGNES
  TERRAIN -.-> MODELE

  NOTE["<b>Pas de modèle de vision, pas de couleur.</b><br/>Une ligne est une bande fine plus claire que le sol<br/>des deux côtés : terre battue, dur et gazon<br/>donnent le même masque.<br/>L'app ne devine pas : sans court sûr, elle ne pose rien."]
  APP ~~~ NOTE

  classDef step fill:#FFFFFF,stroke:#161816,stroke-width:2px,color:#0A0A0A
  classDef result fill:#F6FCDC,stroke:#0A0A0A,stroke-width:2px,color:#0A0A0A
  classDef ui fill:#0A0A0A,stroke:#0A0A0A,color:#FFFFFF
  classDef note fill:#FFFFFF,stroke:#0A0A0A,stroke-dasharray:4 3,color:#0A0A0A
  class L1,L2,M1,M2,M3,P1,P2,F1,F2,F3,F4,A1,A2,A3 step
  class M4,P3,F5,TERRAIN result
  class MATCH ui
  class NOTE note
```

## Les cinq étapes

**1 · Lire quelques images.** La recherche ne touche pas à la caméra : elle lit les fichiers que l'enregistreur écrit déjà. Trois secondes après le début du match, la caméra ferme un court fichier (le premier point a alors deux fichiers, joués l'un après l'autre) ; ensuite, chaque point qui finit donne un nouveau fichier, donc un nouvel essai. Neuf images sont lues, réparties sur la durée du fichier, en 1280 px de large : la taille des clips, et celle où les réglages ont été mesurés.

**2 · Trouver les pixels de ligne.** Aucune couleur : une ligne peinte est une bande fine plus claire que le sol des deux côtés, quel que soit le sol. Le top-hat garde ce qui est plus clair que son entourage et plus fin que son noyau (17 px). Un pixel doit être « ligne » sur 60 % des images : un joueur debout sur une ligne ne la cache que sur certaines. Enfin les zones denses sont retirées : autour d'un pixel de ligne, presque tout est du sol, alors qu'un public ou un grillage allume des zones entières, où n'importe quel court « collerait ».

**3 · Une droite par ligne peinte, en deux directions.** Les droites de Hough sont prises de la plus forte à la plus faible. Chacune est réajustée sur ses pixels (moindres carrés), réduite à sa plus longue portion de peinture continue, puis prend ses pixels : les droites plus faibles sur la même peinture ne trouvent plus rien. Les lignes parallèles au sol visent toutes un même point de l'image (leur point de fuite) : le groupe qui porte le plus de peinture est une direction du court, le suivant est l'autre. Les lampadaires et les poteaux n'y entrent pas.

**4 · Ajuster le modèle du court** (Farin et al., 2004). Un court a 4 lignes en travers et 5 dans sa longueur, à des distances connues. Chaque paire de lignes trouvées est essayée comme chaque paire de lignes du modèle ; les 4 croisements donnent une homographie, et le court qui met le plus de peinture sur des pixels de ligne gagne. Trois tamis évitent de tout calculer : une troisième ligne doit confirmer la paire, les 4 croisements doivent tourner dans le sens d'un court vu du dessus, et le court doit être devant la caméra. Le gagnant est affiné sur tous les croisements de lignes à la fois. Il n'est gardé que si 60 % de son tracé est sur la peinture et que 5 lignes sur 9 sont là.

**5 · Dans l'app.** Un court trouvé devient les mêmes 4 points que le calibrage manuel : les lignes s'affichent sur l'aperçu et le replay. La première ouverture du panneau Infos dit 3 secondes « Court détecté » : des lignes à vérifier, pas un verdict. « Calibrer » s'ouvre sur ces points, que le joueur glisse à la main. Si les coins du double sortent de l'image, les points sont ceux du simple ou des carrés de service : le plus grand rectangle dont les 4 coins sont visibles. Sans court sûr, rien n'est posé : l'essai suivant vient au point suivant, et le panneau Infos dit 3 secondes de calibrer à la main.

## Quand ça ne marche pas

| Ce qu'on voit | Ce que ça veut dire |
|---|---|
| Message « Court pas encore trouvé » à chaque ouverture d'Infos | Aucun court sûr dans les fichiers lus : lignes peu visibles, court coupé par le cadrage, ou moins de 5 lignes dans l'image |
| Les lignes sont posées mais décalées près du téléphone | Les lignes proches sont plus épaisses que 17 px (téléphone très près d'une ligne) : ajuster les points dans « Calibrer » |
| Les lignes collent devant, pas au fond | Filmé bas, le fond lointain est caché par le filet : il est déduit de la moitié proche |
| Les lignes sont celles du court voisin | Le court voisin porte plus de peinture visible que le sien : recadrer, ou calibrer à la main |

## Limites connues

- Mesuré sur 11 photos et 2 vidéos d'un seul lieu ; aucun clip filmé par l'app sur un vrai court.
- Le filet n'est pas détecté : il est seulement ignoré dans le score.
- Un coin du double qui passe derrière la caméra fait refuser le court trouvé.
- Pas de correction de la distorsion de l'objectif.
- Le calcul prend de une à plusieurs secondes ; il est découpé en tranches pour ne pas figer l'app.

## Calibrage manuel (v0.7)

Le secours du court détecté, et l'outil pour ajuster les 4 points trouvés. Maquette « Match · Calibrer ».

- **Sur le flux en direct, plein écran** : dans le panneau Infos, « Calibrer » agrandit l'image caméra en plein écran (la même `Camera`, jamais remontée : l'enregistrement continue), passée de `cover` à `contain` : on voit toute l'image, comme le clip enregistré, et un point placé est une fraction de cette image (en `cover`, l'aperçu rogne et un tap tomberait à côté).
- **`ui/CalibrationLayer`** : ✕ en haut à gauche (quitte sans rien changer) ; la pastille « CALIBRAGE MANUEL · Touchez les 4 coins du court n / 4 », puis « Glissez chaque coin sur l'angle des lignes » ; en bas « Annuler » (retire le dernier point), « Pivoter » et « Valider » (seulement une fois les 4 points posés : un coin peut se trouver sous ces boutons). Toucher place un point, dans n'importe quel ordre ; toucher un point et glisser le déplace (les gestes et les 4 points : `useCornerPlacement`).
- **Loupe** (`ui/components/Loupe`) : en maintenant un point, une loupe ×3 apparaît en haut à gauche (le doigt cache le point), avec l'image en direct, une croix et les lignes. La caméra la dessine avec les images que sa sortie d'images reçoit déjà (`useFrameRenderer` de VisionCamera), sans sortie de plus.
- **Rectangle visé** : le court double pour des points posés à la main. Un court détecté peut reposer sur le simple ou les carrés de service quand les coins du double sortent de l'image : « Calibrer » garde ce rectangle tant que le joueur ne retire pas un point (« Annuler » revient au double).
- **Maths** (`logic/`, TS pur) : `courtModel.ts` (2377 × 1097 cm, simple 823 cm, ligne de service à 640 cm du filet, les 10 lignes du court) ; `homography.ts` (homographie exacte à 4 points, comme `getPerspectiveTransform`) ; `orderCorners.ts` (points triés autour de leur centre, en partant du plus proche du haut à gauche).
- **« Pivoter »** décale les coins d'un quart (`turned` : 0 = caméra derrière le fond proche, 1 et 3 = sur le côté) : la symétrie du court ne se lit pas sur l'image (constat du POC, à ne pas défaire).
- **Où elle vit** : `CourtCalibration` (objet + `Store`), créé par `MatchScreen`, en mémoire pour ce téléphone et ce match. Ni dans le journal ni dans `settings.json` : chaque téléphone a son angle. Effacée quand on change de caméra.
- **Lignes du court** (`ui/components/CourtLinesOverlay`, citron) : sur l'aperçu du panneau Infos en `cover` (toujours là : c'est là qu'on vérifie un court détecté, et qu'on voit un téléphone qui a bougé) ; sur le replay en `contain`, dans `ZoomableView`, avec le suivi de balle, si le paramètre « Le suivi de balle montre » est sur « La balle et le terrain ». Pas sur les vidéos test.
- **Limites** : rien ne détecte un téléphone déplacé (on recalibre) ; la calibration vaut pour tous les clips du match, même filmés avant ; pas de correction de la distorsion de l'objectif ; précision moindre au fond du court ; l'aperçu est supposé en 16:9.
