# Architecture

Comment Lineo est construit, en **v1.0** : ce qui tourne sur chaque téléphone, comment les fonctionnalités se répartissent le travail, et pourquoi ces choix. Le détail des mesures et des réglages reste dans [`CLAUDE.md`](../CLAUDE.md) ; chaque grande chaîne a sa page :

| Page | Sujet |
|---|---|
| [`session.md`](session.md) | Hôte et invités, journal d'événements, Bluetooth et Wi-Fi, chiffrement |
| [`synchro.md`](synchro.md) | Une annonce vocale, un + tapé et un VAR, d'un téléphone à tous |
| [`recording.md`](recording.md) | Un fichier vidéo par point, la mémoire de 3 points, la chauffe |
| [`tracking.md`](tracking.md) | La balle suivie dans le replay |
| [`court.md`](court.md) | Le court trouvé dans l'image |
| [`bounce.md`](bounce.md) | Le rebond mesuré sur le court, la lecture assistée |
| [`parcours.md`](parcours.md) | Le parcours écran par écran |
| [`design.md`](design.md) | Le design system et chaque écran |

Image pour les slides : [`images/architecture.png`](images/architecture.png) (`npm run docs:images -- architecture` la regénère depuis ce fichier).

## Vue d'ensemble

```mermaid
%%{init: {'theme':'base','themeVariables':{'fontFamily':'Helvetica, Arial','fontSize':'15px','primaryColor':'#FFFFFF','primaryTextColor':'#0A0A0A','primaryBorderColor':'#161816','lineColor':'#0A0A0A','clusterBkg':'#F5F6F4','clusterBorder':'#161816'}}}%%
flowchart LR
  subgraph A["📱 Téléphone HÔTE · crée la session · suffit seul pour jouer"]
    direction TB
    A_UI["<b>Écrans</b> · app/ (expo-router)<br/>Accueil · Créer · Rejoindre · Match · Replay · Paramètres"]
    A_F["<b>Fonctionnalités</b> · features/<br/>match assemble : session · recording · replay · score · voice<br/>sound-peaks · ball-tracking · court · device · settings · home"]
    subgraph A_CORE["Logique · TypeScript pur · logic/ et sports/tennis"]
      direction LR
      A_S["Score du tennis<br/>simple, double, 3 ou 5 sets<br/><i>sports/tennis</i>"]
      A_J["Journal<br/>d'événements<br/>le score en est dérivé"]
      A_P["Protocole<br/>l'hôte valide et numérote<br/>🔒 chiffré"]
      A_C["Clips<br/>un fichier par point<br/>3 points gardés"]
      A_VO["Voix<br/>texte → score"]
      A_V["Vision<br/>balle, court, rebond,<br/>lecture assistée"]
    end
    subgraph A_NAT["Briques natives · native/ et modules/"]
      direction LR
      A_CAM["Caméra + son<br/>VisionCamera"]
      A_MIC["Voix<br/>Vosk FR, hors ligne"]
      A_CV["Pixels<br/>OpenCV · clip-frames"]
      A_SND["Niveau sonore<br/>sound-levels"]
      A_LINK["Liaison<br/>BLE · lan-link (Wi-Fi)"]
      A_DEV["Téléphone<br/>thermal-state · batterie"]
    end
    A_DISK[("Stockage local<br/>clips .mp4, supprimés<br/>en fin de match<br/>+ settings.json")]
    A_UI --> A_F --> A_CORE
    A_F --> A_NAT
    A_CAM --> A_DISK
  end

  subgraph B["📱 0 à N téléphones INVITÉS · autres angles, facultatifs"]
    direction TB
    B_UI["<b>Écrans et fonctionnalités</b><br/>les mêmes"]
    B_CORE["Logique<br/>copie du journal<br/>envoie ses intentions à l'hôte<br/>(+ et −, annonce entendue, VAR)"]
    B_NAT["Caméra · Voix · Vision · Liaison"]
    B_DISK[("Stockage local<br/>ses propres clips")]
    B_UI --> B_CORE
    B_UI --> B_NAT --> B_DISK
  end

  A_LINK <== "Bluetooth BLE · 🔒 chiffré<br/>intentions → hôte<br/>événements numérotés → tous" ==> B_NAT
  A_LINK <-. "Wi-Fi local · secours automatique<br/>(club ou partage de connexion)" .-> B_NAT

  NOTE["<b>1 téléphone</b> = hôte sans invité, même code.<br/><b>N téléphones</b> = étoile autour de l'hôte,<br/>qui numérote et diffuse les événements.<br/>🔒 Clé dans le QR code ou la phrase de session.<br/>Aucune vidéo dans le protocole, aucun serveur."]
  B ~~~ NOTE

  classDef core fill:#EEF0EC,stroke:#161816,stroke-width:2px,color:#0A0A0A
  classDef nat fill:#F6FCDC,stroke:#0A0A0A,stroke-width:2px,color:#0A0A0A
  classDef ui fill:#0A0A0A,stroke:#0A0A0A,color:#FFFFFF
  classDef note fill:#FFFFFF,stroke:#0A0A0A,stroke-dasharray:4 3,color:#0A0A0A
  class A_S,A_J,A_P,A_C,A_VO,A_V,B_CORE core
  class A_CAM,A_MIC,A_CV,A_SND,A_LINK,A_DEV,B_NAT nat
  class A_UI,B_UI ui
  class NOTE note
```

## Les principes qui dictent l'architecture

| Principe | Conséquence dans le code |
|---|---|
| **Montrer, pas trancher** | Aucune fonction ne décide d'un point à la place des joueurs. La lecture assistée rend une probabilité et sa marge (`court/logic/assistedReading.ts`), jamais un résultat ; seuls les boutons du replay, pressés par les joueurs, changent le score |
| **Se faire oublier** | Le score se met à jour à la voix ; rien ne demande d'appui pendant l'échange ; aucune animation pendant un point |
| **Tout en local** | Pas de serveur ni de compte : la session est un réseau local entre téléphones (Bluetooth, Wi-Fi). Les vidéos ne quittent jamais le téléphone qui les a filmées, et sont supprimées en fin de match |
| **Pas de modèle de vision** | Balle et court en algorithmique classique : OpenCV pour les pixels, géométrie en TypeScript. Le seul modèle embarqué est Vosk (reconnaissance vocale) |
| **De 1 à N téléphones, un seul code** | Un téléphone seul est un hôte sans invité. Il n'y a pas de « mode solo » à maintenir à part |

## Les couches

```
app/  →  features/  →  sports/  →  shared/
```

- **`app/`** : les routes expo-router (`index`, `create`, `join`, `match`, `settings`). Minces : elles lisent leurs paramètres et affichent un écran. `match` vérifie le lien de session avant de démarrer.
- **`features/`** : une fonctionnalité = un dossier complet, entré par son `index.ts`.
- **`sports/tennis/`** : ce qui changerait d'un sport à l'autre : la machine à états du score, les libellés, les annonces attendues, le format du match, le terrain.
- **`shared/`** : ce qui ne connaît aucun métier : le design system (`ui/`), le `Store` et `base64url` (`lib/`), les fichiers, le hasard et l'orientation de l'écran (`native/`).

Chaque fonctionnalité a les mêmes sous-dossiers :

| Dossier | Contenu | Règle |
|---|---|---|
| `logic/` | TypeScript pur | Ni React, ni React Native, ni Expo, ni lib native : il tourne sans téléphone |
| `native/` | Une brique native derrière une interface (caméra, BLE, Vosk, OpenCV) | Seul endroit qui touche la lib native |
| `ui/` | Les écrans à la racine, leurs sous-composants dans `ui/components/` | La logique pure qu'un écran calcule va dans `logic/` |
| `use*.ts` | Hooks : la colle entre logic, native et React | |
| `index.ts` | Ce que le reste de l'app a le droit d'utiliser | Seule porte d'entrée |

Ces règles sont **imposées par ESLint** (`eslint.config.js`) : sens unique des imports, pureté de `logic/` et `sports/`, entrée par l'index, pas de cycle, imports triés.

**Une brique native = un objet et un hook mince.** L'objet (`ClipRecorder`, `VoiceListener`, `CourtFinder`, `DeviceHealth`…) vit au-delà des rendus, pilote sa brique et garde son état dans un `Store` (pattern Observer). Le hook le construit et le lit avec `useSyncExternalStore`. L'objet reçoit sa brique par son constructeur (une factory), il ne la crée jamais lui-même : avec une fausse brique, il tourne sans téléphone.

## Les fonctionnalités

Qui utilise qui (par l'index) :

```
match ──▶ session · recording · replay · score · voice · ball-tracking · court · device · settings
replay ──▶ recording · session · sound-peaks · ball-tracking · court
recording ──▶ session          sound-peaks ──▶ recording          ball-tracking ──▶ recording
home ──▶ recording · settings
court · device · score · session · settings · voice : aucune
```

| Fonctionnalité | Ce qu'elle fait | Pièces principales |
|---|---|---|
| **session** | Hôte et invités : le journal d'événements, le protocole chiffré, les liens Bluetooth et Wi-Fi, les écrans Créer, Rejoindre et l'invitation (QR et phrase) | `SessionHost`, `SessionGuest`, `logic/hostLog`, `logic/matchLog` (`replayLog` : le score dérivé du journal), `logic/SealedCodec`, `logic/linkHealth`, `logic/chooseLink`, `logic/linkStatus` (l'état du lien à l'écran), `logic/sessionPhrase`, `logic/doublesDraft` (les équipes en cours de saisie), `native/ble/`, `native/wifi/`, `ui/CreateSessionScreen`, `ui/JoinSessionScreen`, `ui/InviteOverlay`. Voir [`session.md`](session.md) |
| **recording** | Un fichier par point : la caméra du match, l'enregistreur, la file des clips gardés, les permissions caméra et micro | `ClipRecorder`, `logic/ClipBuffer`, `logic/timeline` (un point fait de plusieurs fichiers), `useMatchCamera`, `useClipsFromLog`. Voir [`recording.md`](recording.md) |
| **replay** | Le VAR : le lecteur (ralenti, image par image, zoom), le panneau de décision, la carte « Lecture assistée », les vidéos test en dev | `ui/ReplayScreen`, `ui/components/ClipPlayer` (`ClipVideos` pour les fichiers empilés, `PlayerChrome` pour les commandes), `ui/components/DecisionPanel`, `ui/components/AssistedReading`, `useClipPlayback` (le temps à l'écran, d'un fichier à l'autre), `useDevVideos`, `logic/outcome` (le choix des joueurs devient des événements), `logic/varSummary` |
| **score** | L'affichage du score pendant le match : points, jeux de chaque set, pastille sur le joueur qui sert, boutons + et − | `ui/ScoreDisplay` (`ui/components/SideScore`, `ui/components/PointButton`) |
| **voice** | L'annonce du serveur devient un point : Vosk en grammaire contrainte, comparaison aux deux scores possibles | `VoiceListener`, `logic/grammar`, `logic/normalize`, `logic/similarity`, `logic/match` |
| **sound-peaks** | Les sons forts d'un clip (frappe, rebond), marqués sur la barre du replay | `logic/soundPeaks`, module `sound-levels` |
| **ball-tracking** | La balle suivie dans le replay : candidats OpenCV, arcs paraboliques, trajectoire, rebonds probables, gardés pour tout le match | `ReplayBallTracker`, `logic/PointTracks`, `native/BallDetector` (l'interface du détecteur, `native/OpenCvDetector` l'implémente), `logic/candidates`, `logic/findArcs`, `logic/linkArcs`, `logic/trackClip`, `logic/findBounces`. Voir [`tracking.md`](tracking.md) |
| **court** | Le court : calibré à la main (4 coins), trouvé dans l'image, homographie, lignes sur l'aperçu et le replay, rebond mesuré en centimètres | `CourtCalibration`, `CourtFinder`, `logic/fitCourt`, `logic/homography`, `logic/pictureToCourt`, `logic/readBounce`, `logic/assistedReading`, `ui/CalibrationLayer` (`useCornerPlacement`, `ui/components/Loupe`), `ui/components/CourtLinesOverlay`. Voir [`court.md`](court.md) et [`bounce.md`](bounce.md) |
| **device** | Le téléphone lui-même : chauffe, batterie, place libre, vibrations | `DeviceHealth`, `logic/health`, `logic/storage`, `native/haptics`, module `thermal-state` |
| **settings** | Les Paramètres, seul fichier gardé entre deux lancements ; conditions d'utilisation et confidentialité | `AppSettings`, `logic/settings`, `logic/legal`, `ui/SettingsScreen` (`ui/components/SelectRow`), `ui/LegalScreen` |
| **home** | L'accueil, et l'écran de premier lancement (accord RGPD, puis caméra et micro) | `ui/HomeScreen`, `ui/WelcomeScreen` |
| **match** | L'écran de match, qui assemble toutes les autres ; la fin de match | `ui/MatchScreen`, `ui/components/MatchInfo` (aperçu caméra, calibrage, liens), `ui/components/MatchControls`, `ui/MatchEndScreen`, `logic/MatchClock`, `logic/handPoints`, `useFilmFps` (30 i/s au point suivant quand il chauffe), `useFoundCourt`, `usePointControls`, `useMatchFeedback` |

`sports/tennis` : `stateMachine` (points, égalité, avantage, point décisif, jeux, sets, tie-break, super tie-break, rotation des serveurs en simple et en double), `matchSetup` (du formulaire au format du match), `labels`, `announce` (les formulations attendues par la voix), `court` (lieu, surface, format : le terrain).

## Les modules natifs

Quatre modules Expo locaux, dans `modules/`, écrits pour Lineo quand aucune lib maintenue ne faisait l'affaire :

| Module | Rôle | iOS | Android |
|---|---|---|---|
| `clip-frames` | Les images d'un clip, en 1280 px, une à la fois, pour la balle et le court. Un seul lecteur pour toute l'app : le dernier qui l'ouvre le possède | AVAssetReader (BGRA) | MediaExtractor + MediaCodec (YUV) |
| `sound-levels` | Le niveau sonore d'un clip, par tranches de 10 ms, pour les pics du replay | AVAssetReader | MediaExtractor + MediaCodec |
| `lan-link` | Des lignes de texte en TCP sur le Wi-Fi local, et Bonjour pour trouver l'hôte | Network.framework | `ServerSocket`, `NsdManager` |
| `thermal-state` | L'état thermique, pour passer à 30 i/s quand le téléphone chauffe | `ProcessInfo.thermalState` | `PowerManager.currentThermalStatus` |

Deux libs sont patchées (`patches/`, appliqué à l'installation) : Vosk, pour partager le micro avec la caméra sur iOS, et `react-native-fast-opencv`, qui ne s'installait plus sur React Native 0.87+.

## Deux parcours à travers le code

**Un « +1 Joueur A » tapé sur un invité**

1. `score/ui/ScoreDisplay` → `match/ui/MatchScreen` → `dispatch({ type: 'point-tapped', … })`.
2. `session/SessionGuest` choisit le lien (Bluetooth s'il est sain, sinon Wi-Fi) et envoie l'intention, scellée par `logic/SealedCodec`.
3. Sur l'hôte, `session/SessionHost` → `logic/hostLog` valide l'intention avec la machine à états (`sports/tennis`), la numérote et l'ajoute au journal.
4. L'hôte diffuse l'événement sur tous ses liens ; chaque téléphone l'applique dans l'ordre des numéros.
5. Le journal change → `replayLog` redonne le score → `ScoreDisplay` se ré-affiche, le chiffre monte, le téléphone vibre (`useMatchFeedback`), et `ClipRecorder` coupe le fichier du point.

**Un VAR**

1. N'importe quel téléphone envoie l'intention « VAR » ; l'hôte la diffuse comme événement.
2. Chaque téléphone met sa caméra en pause, coupe la voix et ouvre **ses** clips (`useClipsFromLog` → `replay/ui/ReplayScreen`) : chacun son angle, aucune vidéo échangée.
3. Tracking allumé : `ReplayBallTracker` lit les images (`clip-frames`), la trajectoire donne les rebonds, le court les centimètres, la carte la probabilité.
4. Les joueurs choisissent dans le panneau de décision ; `logic/outcome` en fait des événements ; tous les téléphones reviennent au score.

## Les choix techniques, et pourquoi

| Choix | Pourquoi | Ce qu'on a écarté |
|---|---|---|
| **Expo en development build**, React Native, TypeScript strict | Une seule base de code pour iPhone et Android, et une session qui mélange les deux. Le development build permet les modules natifs | Expo Go (pas de module natif), deux apps natives |
| **Journal d'événements ordonné par l'hôte** | Un seul ordre des événements, le score n'est jamais stocké mais recalculé : aucun téléphone ne peut diverger, et un invité qui arrive reçoit tout le journal (quelques Ko) | Un score partagé modifié par chacun (conflits), un maillage entre invités |
| **Bluetooth d'abord, Wi-Fi en secours** | Le Bluetooth marche partout, sans réseau ; le Wi-Fi local prend le relais quand il faiblit. L'hôte envoie sur tous les liens, l'invité choisit le sien | Un serveur (contraire à « tout en local »), le Wi-Fi seul (pas toujours là au club) |
| **Chiffrement XChaCha20-Poly1305, clé tirée d'une phrase** | Un téléphone à portée ne lit ni ne modifie le score sans le QR ou la phrase ; la phrase redonne la clé, rien n'est échangé par radio | Pas de chiffrement (le BLE est lisible à portée) |
| **Un fichier vidéo par point** | Le replay lit un seul fichier ; sur Android la coupe laisse un petit trou, qui tombe entre deux points | Un tampon de 30 s (perdait l'image d'un point contesté tard), de petits fichiers (des trous pendant l'échange) |
| **Vosk hors ligne, grammaire contrainte** | Rien ne part sur internet ; la grammaire, tirée de l'état du score, ne reconnaît que les annonces possibles | La reconnaissance du système (en ligne selon les téléphones, vocabulaire ouvert) |
| **OpenCV + géométrie, pas de modèle de vision** | Explicable devant les joueurs et devant un jury, aucun modèle à entraîner ni à embarquer, chaque seuil est mesuré | YOLO, TrackNet (boîte noire, poids, chauffe) |
| **Un objet + un hook par brique native** | L'état vit hors de React, la brique s'injecte : le même objet tourne avec une fausse brique, sans téléphone | Des hooks qui pilotent directement la lib native |
