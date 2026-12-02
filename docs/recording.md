# Enregistrement

Comment chaque téléphone filme le match, en **v1.0** : un fichier vidéo par point, une mémoire comptée en points et non en secondes, et rien qui reste après le match. Tout est dans `features/recording` (la caméra, l'enregistreur, la file des clips) et `features/device` (la chauffe et la place libre). L'ensemble de l'app est dans [`architecture.md`](architecture.md).

![Le replay : un buffer qui se compte en points](images/slides/buffer.png)

Image pour les slides : [`images/recording.png`](images/recording.png) (`npm run docs:images -- recording` la regénère depuis ce fichier).

```mermaid
%%{init: {'theme':'base','themeVariables':{'fontFamily':'Helvetica, Arial','fontSize':'15px','primaryColor':'#FFFFFF','primaryTextColor':'#0A0A0A','primaryBorderColor':'#161816','lineColor':'#0A0A0A','clusterBkg':'#F5F6F4','clusterBorder':'#161816'}}}%%
flowchart LR
  START(["🎬 <b>Début du match</b><br/>place libre vérifiée<br/>(points gardés + 1) × 75 Mo + 200 Mo"])

  subgraph REC["Pendant un point · ClipRecorder"]
    direction TB
    R1["La caméra filme en continu<br/>60 i/s (30 si le téléphone chauffe)<br/>avec le son si le micro est autorisé"]
    R2{"Le point<br/>est compté ?<br/>+ tapé ou<br/>annonce reconnue"}
    R1 --> R2
  end

  CUT["✂️ <b>Le fichier est coupé</b><br/>iOS : le suivant démarre avant<br/>Android : petit trou entre deux points"]

  subgraph BUF["Mémoire · ClipBuffer"]
    direction TB
    B1["Point en cours"]
    B2["2 points précédents<br/>(1 à 3 dans les Paramètres)"]
    B3["🗑️ Le plus ancien<br/>est supprimé"]
    B1 --> B2 --> B3
  end

  VAR["⏸️ <b>VAR</b><br/>clips verrouillés<br/>caméra en pause<br/>replay de ses propres clips"]
  END(["🏁 <b>Fin du match</b><br/>toutes les vidéos supprimées<br/>(et au lancement suivant<br/>après un crash)"])

  START --> R1
  R2 -- oui --> CUT --> B1
  CUT --> R1
  B1 -.-> VAR
  VAR -. retour au score .-> R1
  BUF --> END

  classDef key fill:#F6FCDC,stroke:#0A0A0A,stroke-width:2px,color:#0A0A0A
  classDef ui fill:#0A0A0A,stroke:#0A0A0A,color:#FFFFFF
  class CUT,VAR key
  class START,END ui
```

## Un point = un fichier = un replay

- La caméra (`react-native-vision-camera`, `.mp4` sur les deux OS) enregistre en continu ; le fichier n'est coupé qu'**à la fin du point** : quand un + est tapé ou qu'une annonce vocale est reconnue, au plus près de la vraie fin de l'échange.
- **Pourquoi un fichier par point** : sur Android, CameraX n'accepte qu'un enregistrement à la fois, donc chaque coupe laisse un petit trou ; avec un fichier par point, ce trou tombe entre deux points, jamais pendant l'échange. Le replay lit aussi un seul fichier, sans recollage. Sur iOS, le fichier suivant démarre avant que le précédent s'arrête : aucune image perdue.
- **Un point retiré** (−, ou « point rejoué » au VAR) : le fichier déjà coupé est rattaché au point qui continue, qui a alors deux fichiers, joués l'un après l'autre (`logic/timeline`).
- **Garde-fou** : sans point marqué pendant 5 minutes (oubli, changement de côté), un nouveau fichier démarre.
- **Court détecté** : 3 s après le début du tournage, tant qu'aucun court n'est placé, un court fichier est fermé pour que la recherche du court ait des images tout de suite (voir [`court.md`](court.md)).

## Une mémoire comptée en points

- Par défaut, l'app garde **3 points** : celui en cours et les 2 précédents (de 1 à 3 précédents dans les Paramètres). Dès qu'un point sort de cette fenêtre, son fichier est supprimé (`logic/ClipBuffer`).
- Le tampon fixe de 30 s du prototype perdait l'image d'un point contesté tard ; compter en points garde toujours le point entier.
- Le **VAR** verrouille les clips concernés le temps du litige, et met l'enregistrement en pause pour soulager le téléphone. Il reprend au retour au score.
- **Pause** (barre sous le score) : l'enregistrement et la voix s'arrêtent sur ce téléphone, l'horloge du match aussi. C'est local, pas un événement du journal.

## Tenir une heure

- **Chauffe** : `DeviceHealth` lit l'état thermique toutes les 15 s (module `thermal-state`). Quand le téléphone chauffe fort, l'écran le dit et la caméra passe à 30 i/s **au point suivant**, jamais au milieu d'un point.
- **Batterie** sous 15 %, hors charge : l'écran propose de brancher le téléphone.
- **Stockage** : à l'ouverture du match, s'il manque de la place, l'app le dit avant de filmer.
- **Orientation** : le match et le replay sont en paysage ; l'enregistrement suit l'orientation physique du téléphone.
- **Caméra** : chaque téléphone choisit l'arrière (meilleure image) ou l'avant (les joueurs voient le score). Pas de miroir : le replay montre le court tel qu'il est.

## Rien ne reste

- Toutes les vidéos sont supprimées **en fin de match**, et au lancement suivant si l'app s'est fermée pendant un match. L'écran de fin attend la dernière suppression pour afficher « Vidéos supprimées ».
- Aucune vidéo ne quitte le téléphone qui l'a filmée : le VAR ouvre sur chaque téléphone **ses propres** clips.
- Le seul fichier gardé entre deux lancements est `settings.json` : les réglages et l'accord du premier lancement, sans vidéo ni prénom.
