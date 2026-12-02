# Parcours

Le parcours de la **v1.0**, écran par écran, tel qu'il est construit. En pointillé : ce qui n'est pas construit (l'écran de connexion et placement : on arrive directement sur le match, et la correction du score plus loin en arrière : le − en tient lieu). Le détail de chaque écran est dans [`design.md`](design.md).

Image pour les slides : [`images/parcours.png`](images/parcours.png) (`npm run docs:images -- parcours` la regénère depuis ce fichier).

```mermaid
%%{init: {'theme':'base','themeVariables':{'fontFamily':'Helvetica, Arial','fontSize':'15px','primaryColor':'#FFFFFF','primaryTextColor':'#0A0A0A','primaryBorderColor':'#0A0A0A','lineColor':'#0A0A0A'}}}%%
flowchart TB
  E0["<b>ÉCRAN 0 · Premier lancement</b> (une fois par téléphone)<br/>━━━━━━━━━━━━<br/>Filmé et lu sur ce téléphone, jamais envoyé<br/>Vidéos supprimées en fin de match<br/>Prénoms seulement<br/>[ Nous sommes d'accord ] → caméra, puis micro"]

  E1["<b>ÉCRAN 1 · Accueil</b><br/>━━━━━━━━━━━━<br/>Posez votre téléphone · Jouez · Un doute ? VAR<br/>[ Créer une session ]<br/>[ Rejoindre une session ]<br/>⚙️ Paramètres"]

  E2A["<b>ÉCRAN 2a · Créer</b> (3 étapes, tout pré-rempli)<br/>━━━━━━━━━━━━<br/>1 · Simple ou double · 3 ou 5 sets<br/>super tie-break · avantage ou point décisif<br/>2 · Intérieur ou extérieur · surface<br/>3 · Les joueurs, ou les deux équipes<br/>et le premier serveur de chacune<br/>[ Créer ]"]
  E2B["<b>ÉCRAN 2b · Rejoindre</b><br/>━━━━━━━━━━━━<br/>Scanner le QR code de l'hôte<br/>ou taper sa phrase de session"]

  E3["<b>ÉCRAN 3 · Connexion et placement</b><br/><i>pas construit</i><br/>━━━━━━━━━━━━<br/>on arrive directement sur le match ;<br/>le QR code s'ouvre depuis le match"]

  E4["<b>ÉCRAN 4 · Score</b> (pendant tout le match, en paysage)<br/>━━━━━━━━━━━━<br/>− JOUEUR A + &nbsp;&nbsp; 30 &nbsp;&nbsp; 4 · 3 &nbsp;&nbsp; 15 &nbsp;&nbsp; − JOUEUR B +<br/>pastille sur le joueur qui sert<br/><i>identique sur tous les téléphones (1 à N)</i><br/>━━━━━━━━━━━━<br/>[ VAR ] · Pause · Terminer<br/>rail : Infos · QR · caméra · voix"]

  INFO["<b>Infos</b> (panneau du match)<br/>━━━━━━━━━━━━<br/>Aperçu caméra et lignes du court<br/>Calibrer (4 coins, loupe)<br/>Liens Bluetooth et Wi-Fi · cadence"]

  E5["<b>ÉCRAN 5 · Replay</b><br/>s'ouvre sur TOUS les téléphones de la session<br/>━━━━━━━━━━━━<br/>Chacun montre ses propres clips, son angle<br/>Ralenti · image par image · zoom · sons marqués<br/>Tracking : balle, lignes, rebonds probables<br/>Lecture assistée : « 70 % dehors · ± 9 cm »<br/>━━━━━━━━━━━━<br/>[ Point Joueur A ] [ Point Joueur B ] [ Point rejoué ] → Valider<br/>ou ← Retour au score sans changement"]

  E6["<b>ÉCRAN 6 · Corriger plus loin</b><br/><i>pas construit</i><br/>━━━━━━━━━━━━<br/>le − retire le dernier point"]

  VOIX(["🎙️ <b>Annonce du serveur</b><br/>« trente quinze »<br/>━━━━━━━━━━━━<br/>Vosk sur chaque téléphone :<br/>voix → texte → point<br/>L'hôte garde une seule version<br/>et l'envoie à tous"])
  TAP(["👆 <b>+ ou − tapé</b><br/>compté tout de suite,<br/>listé en fin de match"])

  E7["<b>ÉCRAN 7 · Fin de match</b><br/>━━━━━━━━━━━━<br/>Vainqueur · score de chaque set<br/>Points revus au VAR · points à la main<br/>✓ Vidéos supprimées<br/>[ Terminer ]"]

  E0 --> E1
  VOIX -- "score mis à jour<br/>sur tous les écrans" --> E4
  TAP -- "score mis à jour<br/>sur tous les écrans" --> E4
  E1 -- "Créer" --> E2A
  E1 -- "Rejoindre" --> E2B
  E2A --> E4
  E2B -- "QR scanné ou phrase tapée" --> E4
  E3 -.- E4
  E4 <--> INFO
  E4 -- "VAR (depuis n'importe quel téléphone)" --> E5
  E5 -. "résultat choisi par les joueurs" .-> E4
  E5 -. "Retour au score<br/>sans changement" .-> E4
  E6 -.- E4
  E4 -- "Balle de match jouée" --> E7
  E7 --> E1

  classDef home fill:#161816,stroke:#161816,color:#FFFFFF
  classDef match fill:#0A0A0A,stroke:#D4F53C,stroke-width:3px,color:#FFFFFF
  classDef var fill:#D4F53C,stroke:#0A0A0A,color:#0A0A0A
  classDef std fill:#FFFFFF,stroke:#0A0A0A,color:#0A0A0A
  classDef later fill:#FFFFFF,stroke:#9AA39E,stroke-width:2px,stroke-dasharray:5 4,color:#6B716D
  classDef input fill:#EEF0EC,stroke:#161816,stroke-width:2px,color:#0A0A0A
  class E0,E1 home
  class E4 match
  class E5 var
  class E2A,E2B,E7,INFO std
  class E3,E6 later
  class VOIX,TAP input
```
