# Synchronisation

Comment une annonce vocale, un + tapé et un VAR passent d'un téléphone à tous les autres, en **v1.0**. Chaque téléphone écoute ; l'hôte garde une seule version et la diffuse, par le Bluetooth ou le Wi-Fi local. Chaque message est chiffré et signé avec la clé de la session. Le protocole et les liens sont décrits dans [`session.md`](session.md).

![La voix : le serveur annonce et Lineo écoute](images/slides/voice.png)

Image pour les slides : [`images/synchro.png`](images/synchro.png) (`npm run docs:images` la regénère depuis ce fichier).

```mermaid
%%{init: {'theme':'base','themeVariables':{'fontFamily':'Helvetica, Arial','fontSize':'15px','actorBkg':'#0A0A0A','actorTextColor':'#FFFFFF','actorBorder':'#0A0A0A','noteBkgColor':'#F6FCDC','noteBorderColor':'#0A0A0A','signalColor':'#0A0A0A','signalTextColor':'#0A0A0A','labelBoxBkgColor':'#EEF0EC','labelBoxBorderColor':'#161816'}}}%%
sequenceDiagram
  autonumber
  participant S as 🎾 Serveur (joueur)
  participant H as 📱 Hôte
  participant I1 as 📱 Invité 1
  participant I2 as 📱 Invité 2 (option)

  rect rgb(232,241,236)
  Note over S,I2: Le score à la voix (le journal en est à l'événement n°41)
  S->>H: annonce « trente quinze »
  S->>I1: (même annonce, entendue de plus loin)
  H->>H: Vosk : voix → texte → 30-15 = point pour le serveur
  H->>H: intention « point annoncé » (entendue après n°41)<br/>acceptée → événement n°42
  I1->>H: intention « point annoncé » (entendue après n°41)
  H->>H: le journal en est à n°42 : copie ignorée
  H-->>I1: événement n°42
  H-->>I2: événement n°42
  Note over H,I2: tous les écrans affichent 30-15<br/>chaque téléphone coupe son clip : le point suivant commence
  Note over H,I2: aujourd'hui la première annonce gagne<br/>plus tard : deux scores différents → la meilleure confiance l'emporte
  end

  rect rgb(238,240,236)
  Note over S,I2: Un + tapé à la main (la voix n'a pas compris)
  I2->>H: intention « +1 Joueur A » (tapée sur le téléphone 2)
  H->>H: validée → événement n°43, avec le téléphone qui l'a tapée
  H-->>I1: événement n°43
  H-->>I2: événement n°43
  Note over H,I2: compté tout de suite, sans validation<br/>l'écran de fin liste chaque + et − et le téléphone qui l'a tapé
  end

  rect rgb(255,246,227)
  Note over S,I2: VAR · Litige sur une balle
  I1->>H: intention « VAR »
  H-->>I1: événement « VAR ouvert »
  H-->>I2: événement « VAR ouvert »
  Note over H,I2: chaque téléphone met sa caméra en pause, coupe la voix<br/>et ouvre SES 3 derniers points, depuis SON point de vue (aucune vidéo échangée)
  Note over H,I2: les joueurs décident ensemble devant n'importe quel téléphone<br/>« Point Joueur A », « Point Joueur B » ou « Point rejoué », puis Valider<br/>la lecture assistée n'est qu'une indication chiffrée
  I1->>H: intentions : résultat (ex. point corrigé) + « VAR fermé »
  H-->>I1: événements, retour au score mis à jour
  H-->>I2: événements, retour au score mis à jour
  end
```
