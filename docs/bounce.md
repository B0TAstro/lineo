# Rebond et lecture assistée

Comment l'app lit un rebond dans le replay, en **v0.9**, sans modèle de vision : la trajectoire de la balle donne le rebond, le court calibré donne les centimètres, et la carte « Lecture assistée » dit à quel point la balle a des chances d'être dehors. Elle ne tranche jamais : c'est une probabilité avec sa marge d'erreur, les joueurs décident. Les réglages et leurs mesures sont dans [`CLAUDE.md`](../CLAUDE.md#rebond-et-confiance-v09).

![Le rebond : quand la trajectoire casse](images/slides/bounce.png)

![La lecture assistée : dedans ou dehors ?](images/slides/reading.png)

Image pour les slides : [`images/bounce.png`](images/bounce.png) (`npm run docs:images -- bounce` la regénère depuis ce fichier).

```mermaid
%%{init: {'theme':'base','flowchart':{'wrappingWidth':460},'themeVariables':{'fontFamily':'Helvetica, Arial','fontSize':'15px','primaryColor':'#FFFFFF','primaryTextColor':'#0A0A0A','primaryBorderColor':'#161816','lineColor':'#0A0A0A','clusterBkg':'#F5F6F4','clusterBorder':'#161816'}}}%%
flowchart TB
  REPLAY["🎬 <b>Replay d'un point</b> · interrupteur « Tracking » allumé"]
  COURT["🎾 <b>Court de ce téléphone</b><br/>trouvé ou placé à la main<br/><i>Calibration</i>"]
  FORMAT["👥 <b>Format de la session</b><br/>simple ou double<br/><i>formatOf(terrain)</i>"]

  subgraph POINT["1 · Le point entier, gardé · ReplayBallTracker, PointTracks"]
    direction LR
    P1["Lire autour du temps à l'écran,<br/>seulement ce qui n'est pas connu"]
    P2["En pause : lire le reste<br/>du point"]
    P3(["<b>Trajectoire du point</b><br/>gardée pour le match :<br/>éteindre le Tracking<br/>ne jette rien"])
    P1 --> P2 --> P3
  end

  subgraph REBOND["2 · Rebonds probables · TypeScript pur · logic/findBounces"]
    direction LR
    R1["Un vol finit,<br/>le suivant commence :<br/>la balle a touché<br/>quelque chose"]
    R2["Elle descendait<br/>et repart en montant"]
    R3["Sauf frappe :<br/>renvoyée vers l'autre fond<br/>(elle grossissait, elle rétrécit),<br/>bien plus vite, ou dans l'autre sens"]
    R4["Position : là où<br/>les deux paraboles<br/>se rejoignent"]
    R5(["<b>Rebond probable</b><br/>+ « entendu » si un pic<br/>sonore tombe à 0,08 s"])
    R1 --> R2 --> R3 --> R4 --> R5
  end

  subgraph MESURE["3 · Lire sur le court · TypeScript pur · court/logic/assistedReading"]
    direction LR
    M1["<b>pictureToCourt</b><br/>image → centimètres<br/>au sol"]
    M2["<b>readBounce</b><br/>distance à la ligne<br/>la plus proche :<br/>fond ou côté"]
    M3["<b>Marge</b> : erreur en pixels<br/>× centimètres par pixel<br/>à cet endroit"]
    M4(["<b>Lecture</b><br/>4 cm à l'extérieur<br/>ligne de côté · ± 9 cm<br/>70 % dehors"])
    M1 --> M2 --> M3 --> M4
  end

  subgraph CARTE["4 · La carte, 3 états · replay/ui/components/AssistedReading"]
    direction LR
    C1["<b>En cours</b><br/>pastille, tant que<br/>le point n'est pas lu<br/>jusqu'au bout"]
    C2["<b>Ouverte</b><br/>pourcentage, jauge,<br/>rebond, ligne, marge"]
    C3["<b>Repliée</b><br/>pastille « 70 % dehors »"]
    C1 --> C2 --> C3
  end

  REPLAY --> POINT --> REBOND --> MESURE --> CARTE
  COURT -.-> MESURE
  FORMAT -.-> MESURE

  NOTE["<b>L'app ne tranche pas.</b><br/>Le sol n'est jamais filmé : à 30 images par seconde<br/>la balle fait jusqu'à 1 m entre deux images.<br/>Le rebond est déduit, sa marge est affichée,<br/>et le pourcentage s'arrête à 1 % et 99 %."]
  CARTE ~~~ NOTE

  classDef step fill:#FFFFFF,stroke:#161816,stroke-width:2px,color:#0A0A0A
  classDef result fill:#F6FCDC,stroke:#0A0A0A,stroke-width:2px,color:#0A0A0A
  classDef ui fill:#0A0A0A,stroke:#0A0A0A,color:#FFFFFF
  classDef note fill:#FFFFFF,stroke:#0A0A0A,stroke-dasharray:4 3,color:#0A0A0A
  class P1,P2,R1,R2,R3,R4,M1,M2,M3,C1,C2,C3 step
  class P3,R5,M4,COURT,FORMAT result
  class REPLAY ui
  class NOTE note
```

## Les quatre étapes

**1 · Le point entier, gardé.** Le suivi de balle lit autour du temps à l'écran, mais seulement ce qu'il ne connaît pas encore, et garde tout : les candidats de chaque image et les portions de chaque fichier déjà lues. Quand le replay est en pause, il lit ce qui reste du point. Ce savoir est rangé par fichier, pour tout le match (un point annulé récupère le fichier du suivant, rien n'est relu) : éteindre le Tracking masque le tracé sans rien jeter, et revenir sur un point le retrouve tel quel.

**2 · Rebonds probables.** La trajectoire est une chaîne de vols, chacun une parabole. Là où un vol finit et où le suivant commence (à moins de 0,45 s d'écart), la balle a touché quelque chose : le sol ou une raquette. C'est un rebond probable si elle descendait dans l'image et repart en montant, sauf si elle repart nettement plus vite (plus de 1,3 fois) ou dans l'autre sens sur le côté, ce qui signe une frappe. Le rebond est placé là où les deux paraboles se rapprochent le plus, entre deux images. Un pic sonore à moins de 0,08 s le confirme ; sans son, la marque s'affiche quand même, plus pâle.

**3 · Lire sur le court.** Le point de l'image devient des centimètres au sol par la calibration, à l'envers. C'est valable pour un rebond et seulement pour lui : une balle en vol n'est pas au sol. La distance est prise à la limite la plus proche : les deux lignes de fond, et les lignes de côté du simple ou du double selon la session. La balle est bonne si elle touche la ligne. La marge d'erreur additionne trois erreurs en pixels (le centre de la balle, la position des lignes, l'écart entre les deux vols) et les convertit en centimètres par l'échelle du court à cet endroit. Le pourcentage est la probabilité que la vraie distance soit dehors.

**4 · La carte.** Tant que le point n'est pas lu jusqu'au bout, une pastille dit « Lecture assistée en cours ». Ensuite la carte s'ouvre ; le joueur peut la replier en pastille. Le rebond lu est celui dont la marque est à l'écran : ce sont les joueurs qui le choisissent, avec les boutons ◀ ▶ qui sautent d'un rebond au suivant. Une frappe prise pour un rebond se voit sous sa lecture. Sans lecture possible, la carte dit pourquoi (court non placé, aucun rebond trouvé) au lieu d'un chiffre.

## Lire la carte

| Ce qu'on voit | Ce que ça veut dire |
|---|---|
| « Lecture assistée en cours… » qui ne finit pas | Le point n'est pas lu en entier : laisser le replay en pause quelques secondes, Tracking allumé |
| « Court non placé » | Aucun court pour ce téléphone : le calibrer dans Infos |
| « Aucun rebond trouvé sur ce point » | La balle n'a pas été suivie avant et après un rebond, ou le rebond était dans la moitié lointaine |
| Une marque de rebond sur une raquette | Une frappe prise pour un rebond : l'image seule ne les distingue pas à coup sûr |
| Un pourcentage proche de 50 %, « incertain » | La balle est à moins d'une marge de la ligne : la lecture ne peut pas dire |
| Une grande marge sur une ligne de fond | Normal : vu de derrière, un pixel vaut 4 à plus de 20 cm en profondeur, contre 1 à 2 cm en largeur |

## Limites connues

- Un téléphone ne lit que sa moitié de court : dans la moitié lointaine, la balle fait 1 à 2 px derrière le filet et n'est pas suivie.
- Frappe et rebond ne se distinguent pas à coup sûr depuis l'image : sur 9 marques vérifiées, 6 vrais rebonds, 1 caché par le filet, 2 frappes.
- Les valeurs de départ de la marge (1,5 px pour la balle, 3 px pour le court, prudent) ne sont pas mesurées : voir « Mesurer la marge » ci-dessous.
- Les carrés de service ne sont pas jugés : la limite d'un service dépend de qui sert et de quel bout, ce que l'image ne dit pas.
- Testé sur 5 captures d'écran de matchs à environ 30 images par seconde, sans son, et sur un clip en intérieur avec son (un rebond entendu). Aucun clip filmé par l'app.

## Mesurer la marge

C'est le point le plus fragile de la lecture : les 1,5 px (centre de la balle) et 3 px (position des lignes du court) sont des valeurs de départ. Une marge trop petite rendrait les pourcentages trop affirmatifs. À faire sur un vrai court, avec l'app :

1. Poser des balles immobiles à des distances connues d'une ligne de fond et d'une ligne de côté : sur la ligne, 5 cm, 10 cm, 20 cm dehors et dedans, près et loin de la caméra.
2. Filmer avec l'app depuis sa place habituelle, calibrer le court.
3. Pour chaque balle, comparer la distance lue (`readBounce` sur le centre de la balle) à la distance mesurée au mètre.
4. L'écart type de ces erreurs, ramené en pixels par l'échelle du court à cet endroit, remplace 1,5 px + 3 px.
5. Puis des rebonds réels lâchés sur une marque à la craie, pour l'erreur du rebond lui-même (`miss`).
