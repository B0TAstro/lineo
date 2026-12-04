# CLAUDE.md · Lineo

> Un tiers neutre dans la poche. Montrer plutôt que trancher.

Deux parties : **Lineo aujourd'hui** (ce que l'app est et fait, les règles à suivre, où trouver chaque chose) puis **Historique** (comment on en est arrivé là : versions, mesures, décisions à ne pas défaire). Le détail de chaque fonctionnalité est dans `docs/` : ce fichier garde les règles et les liens.

---

# Partie 1 · Lineo aujourd'hui

## Le projet

Application mobile pour les matchs de tennis amateurs **sans arbitre**. Les téléphones de la session (**de 1 à N** : un seul suffit, chaque téléphone en plus ajoute un angle) filment le match point par point et affichent tous le même score, compté à la voix (l'annonce du serveur) ou au tap. En cas de désaccord sur une balle, un joueur appuie sur **VAR** depuis n'importe quel téléphone : **tous** les téléphones ouvrent le replay du même point, chacun depuis son propre angle (ralenti, image par image, zoom, balle suivie, lecture assistée du rebond). **L'app ne tranche jamais** : elle montre, les joueurs décident devant la même image. Sans accord, on ferme le replay et le score ne change pas.

Principes non négociables :
1. **Montrer, pas trancher.** Toute aide (rebond, dedans / dehors) est une indication avec son incertitude, jamais un verdict ni un bouton qui l'applique.
2. **Se faire oublier.** Aucune interaction pendant l'échange ; aucune animation non plus (le score ne bouge qu'à la fin d'un point).
3. **Tout en local.** Aucune vidéo ne quitte le téléphone qui l'a filmée. Aucun serveur, aucun compte, aucun cloud, aucun export.
4. **Pas de modèle de vision.** Algorithmique classique (OpenCV + géométrie). Le seul modèle embarqué est la reconnaissance vocale (Vosk).

Contraintes : batterie et chauffe maîtrisées (détection et voix seulement quand c'est utile) ; RGPD (accord des joueurs au premier lancement, prénoms ou initiales seulement, tout supprimé en fin de match). Hors périmètre : tout modèle de vision (YOLO, TrackNet…), un verdict imposé aux joueurs, un serveur distant.

## État

**Version 1.0.1** (sur `main`). Tout ce que décrit la Partie 1 est en place. Plus tard : voir l'angle d'un autre téléphone (un extrait court, seulement par le Wi-Fi local), reprise du rôle d'hôte par un invité, « meilleure confiance » entre deux téléphones qui entendent des annonces différentes, retirer les outils de dev de la release (voir Outils de dev).

## Stack

iOS **et** Android, et une session doit fonctionner avec un iPhone et un Android ensemble.

| Rôle | Choix |
|---|---|
| Framework | Expo (SDK 58) en development build, React Native 0.88, TypeScript strict (+ `noUncheckedIndexedAccess`, `exactOptionalPropertyTypes`) |
| Navigation | expo-router |
| Caméra | react-native-vision-camera 5 (enregistreur persistant), `.mp4` sur les deux OS |
| Lecture vidéo | react-native-video |
| Gestes, animations | react-native-gesture-handler, react-native-reanimated (toutes les durées dans `shared/ui/motion.ts`) |
| Voix | react-native-vosk + `vosk-model-small-fr-0.22`, grammaire contrainte |
| Liaison | Bluetooth Low Energy (`munim-bluetooth`) et Wi-Fi local (module `modules/lan-link`) |
| Chiffrement | `@noble/ciphers` (XChaCha20-Poly1305), `@noble/hashes` (SHA-256, PBKDF2) ; `expo-crypto` pour le hasard |
| Vision | `react-native-fast-opencv` 1.0.1 (patché) pour les pixels, maths en TypeScript |
| Tests | Jest (jest-expo) configuré, **aucun fichier de test** (choix du développeur) : `npm test` passe à vide (`--passWithNoTests`) |
| CI | GitHub Actions |

Une lib non encore testée sur un vrai téléphone (iPhone et Android) n'est pas acquise.

## Architecture

La page à lire en premier : `docs/architecture.md` (couches, une fiche par fonctionnalité, carte des imports, modules natifs, choix techniques). Puis `docs/session.md`, `docs/synchro.md`, `docs/recording.md`, `docs/tracking.md`, `docs/court.md`, `docs/bounce.md`, `docs/parcours.md` (les écrans), `docs/design.md` (design system). Le `README.md` est la vitrine du dépôt, en anglais. **Quand le code change ce que décrit une page, la page change avec lui.** Un seul schéma Mermaid par fichier ; ses PNG (pour les slides) sont dans `docs/images/`, regénérés par `npm run docs:images` (ou `-- architecture` pour un seul) : on modifie le `.md`, jamais l'image.

```
models/         modèle Vosk (npm run setup:model, jamais commité)
modules/        modules natifs locaux : thermal-state (état thermique), sound-levels (niveau sonore d'un clip),
                clip-frames (images d'un clip, lecteur unique), lan-link (TCP sur le Wi-Fi local + Bonjour)
patches/        patch-package : react-native-fast-opencv (nouvelle architecture), react-native-vosk (session audio iOS)
scripts/        setup-model.sh, dev-videos.sh (vidéos de test sur l'iPhone), docs-images.sh (PNG des schémas)
assets/         images/ (icône d'app, splash, images d'interface), logo/ (lineo-full, lineo-symbol), icons/ (SVG, blanc = currentColor)
docs/           la doc du dépôt (voir ci-dessus)
dev-videos/     vidéos de test (ignoré par git)
src/
├── app/        routes expo-router, minces : index, create, join, match, settings (+ _layout)
├── features/   une fonctionnalité = un dossier complet, entrée par son index.ts
│   ├── home/          accueil et premier lancement (accord RGPD, caméra, micro)
│   ├── session/       hôte et invités : journal d'événements, protocole chiffré, BLE, Wi-Fi, créer / rejoindre / QR
│   ├── recording/     un fichier par point : buffer des clips, enregistreur, caméra du match
│   ├── replay/        VAR : lecteur, décisions des joueurs, carte « Lecture assistée »
│   ├── sound-peaks/   pics sonores d'un clip
│   ├── ball-tracking/ balle suivie dans le replay (OpenCV + arcs), gardée par fichier, rebonds probables
│   ├── court/         court calibré à la main, court détecté, rebond mesuré sur le court
│   ├── voice/         annonce du serveur → score (Vosk)
│   ├── score/         affichage du score, + et −
│   ├── settings/      paramètres (seul fichier gardé entre deux lancements), conditions et confidentialité
│   ├── device/        chauffe, batterie, place libre
│   └── match/         l'écran de match, qui assemble les autres, et la fin de match
├── sports/tennis/     machine à états du score, libellés, annonces, format, terrain (lieu, surface, format)
├── shared/            ce qui ne connaît aucun métier
│   ├── ui/            design system : theme, motion, Tappable, Button, Chip, TextField, Toggle, IconButton, Icon, Logo,
│   │                  Card, ScreenHeader, ScreenTitle, SectionLabel, StatusDot, ServeDot, MessageScreen, QrCode, Fade,
│   │                  ZoomableView
│   ├── lib/           TS pur : Store (pattern Observer), base64url, geometry, devTools
│   └── native/        files, random, useAppActive, orientation (paysage pour la session)
└── types/             svg.d.ts (un .svg importé est un composant, metro.config.js)
```

Dans une fonctionnalité, toujours les mêmes sous-dossiers :
```
features/<nom>/
├── logic/      TypeScript pur, testable sans téléphone
├── native/     briques natives derrière une interface (caméra, BLE, Vosk, OpenCV)
├── ui/         écrans à la racine, leurs sous-composants dans ui/components/ ; la logique pure d'un écran va dans logic/
├── use*.ts     hooks : la colle entre logic, native et React
└── index.ts    ce que le reste de l'app a le droit d'utiliser
```

Qui appelle qui (le tap « + » d'un camp) : `score/ui/ScoreDisplay` (+) → `MatchScreen` `dispatch({ type: 'point-tapped', winner, afterSeq, by })` → `session/useHostSession` → `SessionHost` → `logic/hostLog` valide (`logic/matchLog` → `sports/tennis`) et numérote → `SessionHost` diffuse sur **tous** les liens (BLE et Wi-Fi) → le journal change → `replayLog` → `ScoreDisplay` se ré-affiche. Les imports entre fonctionnalités : la carte de `docs/architecture.md` (`match` les assemble toutes ; `replay` utilise `recording`, `sound-peaks`, `ball-tracking`, `court`, `session`).

## Règles

Imposées par ESLint (`eslint.config.js`) :
- **Sens unique** : `app → features → sports → shared`. `shared` ne connaît ni fonctionnalité ni sport ; un sport ne connaît que ses règles.
- **Pur** : `logic/`, `sports/` et `shared/lib/` n'importent ni React, ni React Native, ni Expo, ni lib native.
- **Par l'index** : on entre dans une fonctionnalité ou un sport par `@/features/<nom>` ou `@/sports/<nom>`, jamais dans ses fichiers ; dans une fonctionnalité, imports relatifs. Un import relatif vers une autre fonctionnalité (`../../autre`) n'est pas détecté : à surveiller en relecture.
- **Pas de cycle** (`import/no-cycle`), imports triés (`import/order`).

De conception :
- **Une brique native = un objet et un hook mince.** L'objet (`VoiceListener`, `ClipRecorder`, `CourtFinder`…) vit au-delà des rendus, pilote sa brique et garde son état dans un `Store` (`shared/lib/Store.ts`). Le hook le construit et le lit avec `useSyncExternalStore`, sans polling. L'objet reçoit sa brique par son constructeur (une factory : `CreateSpeechEngine`, `CreateVideoRecorder`) : il pourrait tourner avec une fausse brique.
- **Un fichier = une responsabilité**, un export principal nommé comme lui (`PascalCase` pour composants et classes, `camelCase` pour hooks et fonctions). Un seul `index.ts` par fonctionnalité et par sport.
- **Liaison en quatre couches** (`features/session`) : le protocole (`logic/`) ne connaît pas le transport ; le transport (`native/Transport.ts` : `BleHost`/`BleGuest`, `WifiHost`/`WifiGuest`, `LocalTransport` sans radio) fait passer les messages ; le codec (`logic/SealedCodec.ts`) chiffre chaque message en une ligne de texte ; le format sur le fil (`native/ble/framing.ts`, paquets de 180 octets) est un détail du BLE.
- **Le score n'est jamais stocké** : il est dérivé du journal d'événements (`replayLog`).
- **Design system** (`docs/design.md`) : les couleurs, tailles et espacements viennent de `shared/ui/theme.ts`, les durées de `shared/ui/motion.ts` (jamais plus de 250 ms), un appui passe par `Tappable`. Cibles de 64 pt minimum, 80 pour un bouton de match.
- **Rien de fréquent dans l'état React.** Ce qui change plusieurs fois par seconde vit dans un `Store`, et seul le petit composant qui l'affiche s'y abonne : les fps comptés sur le thread caméra (lus par Infos ouvert), la tête de lecture du replay (`Store` lu par la barre, l'horloge et la balle), les chiffres de dev du suivi (`ReplayBallTracker.figures`), ce que Vosk entend (`HeardLine`). Les écrans de match et de replay sont mémoïsés (`memo`, `useCallback`, `useMemo`) : un nouveau prop instable les redessine en entier. Les Mats OpenCV de travail sont alloués une fois par taille d'image, et tout objet OpenCV créé est libéré (`dispose`, `release`).

## Règles par fonctionnalité (à ne pas défaire)

**Session** (`docs/session.md`, `docs/synchro.md`)
- Un téléphone seul est un hôte sans invité : pas de « mode solo ». Étoile : l'hôte ordonne, les invités ne parlent qu'à lui.
- Journal : intention → l'hôte valide → événement numéroté diffusé → chaque téléphone l'applique dans l'ordre ; un trou → il redemande le journal complet. **Pas de clé d'idempotence** : une intention n'est jamais envoyée deux fois (un invité n'envoie que sur un seul lien), car « Annuler le point » reçu deux fois annulerait deux points. Une annonce vocale et un + tapé portent `afterSeq` (refusés si le journal a bougé). **Jamais de vidéo dans le protocole.**
- Liaison : l'hôte envoie tout sur tous les liens, l'invité garde les deux ouverts et choisit seul où il envoie (`logic/chooseLink`, seuils de `logic/linkHealth` : ok < 2,5 s, perdu > 6 s, retour au Bluetooth après 10 s ok). À chaque changement de lien, il redemande le journal complet. Tout coupé : chaque téléphone continue de filmer.
- Chiffrement : phrase de session (60 bits) → code par SHA-256, clé par PBKDF2 ; chaque message scellé XChaCha20-Poly1305 avec le côté et `PROTOCOL_VERSION` (6) en données associées ; nonce déjà vu ignoré ; un journal plus court que le sien est refusé.

**Enregistrement** (`docs/recording.md`)
- **Un point = un fichier vidéo = un replay**, coupé à la fin du point (+ tapé ou annonce reconnue) : sur Android, CameraX n'accepte qu'un enregistrement à la fois et chaque coupe laisse un trou, qui doit tomber entre deux points. Point retiré : le fichier déjà coupé rejoint le point qui continue (`logic/timeline`). Nouveau fichier après 5 min sans point. Tant qu'aucun court n'est placé, un court fichier est fermé 3 s après le début (`ClipRecorder.split`, pour le court détecté).
- **3 points gardés** par défaut (1 à 3 précédents dans les Paramètres), le reste supprimé tout de suite. Le VAR verrouille les clips et met l'enregistrement en pause. **Pause** est locale, pas un événement du journal.
- **Tout est supprimé en fin de match et au lancement de l'app.** Paysage pour toute la session, replay compris ; seuls les Paramètres ouverts pendant un match tournent (`useFreeOrientation`). Caméra avant ou arrière, **pas de miroir**.
- Chauffe (« serious » ou plus) : 30 i/s **au point suivant**, jamais au milieu d'un point, et sans remonter ; chaque fichier garde sa cadence (`Segment.fps`).

**Score** (`sports/tennis`)
- Machine à états : points, égalité, avantage, point décisif, jeux, sets, tie-break, super tie-break, fin de match, rotation des serveurs, changements de côté. Pensée par équipe (1 ou 2 joueurs). Recalculée en rejouant le journal.
- Double et 5 sets : `SetupForm.bestOf` (3 ou 5 ; absent : 3) ; en 5 sets, le super tie-break remplace le 5e set. En double, chaque camp a un nom et ses 2 joueurs dans l'ordre de service (`SetupForm.teams`) ; `MatchState.servers` fait servir les quatre à tour de rôle (A1, B1, A2, B2), y compris en tie-break (`servingPlayer`). Le receveur n'est pas suivi.
- **+ et − comptent tout de suite**, sans validation (`point-tapped`, `point-undone`), et gardent le téléphone qui les a tapés (`by`) : l'écran de fin les liste tous (`match/logic/handPoints.ts`).

**Voix** (`features/voice`, `docs/synchro.md`)
- Vosk transforme l'annonce du serveur en texte, comparé aux deux scores possibles ; la **grammaire est dérivée de l'état du score**, jamais écrite à la main. Chaque téléphone écoute pour lui.
- Une annonce comprise devient `point-called { winners, afterSeq }` : le point compte tout de suite (le silence du receveur vaut accord). Doublons : l'hôte ne l'accepte que si le journal n'a pas bougé depuis `afterSeq`, et jamais pendant le VAR : **la première annonce reçue gagne**.
- Saut de 1 ou 2 points en avant (annonce manquée) : appliqué en un événement, sauf si deux ordres des points y mènent ; un saut en arrière est affiché, jamais appliqué.
- L'écoute est coupée pendant le VAR, en pause et quand la caméra s'arrête ; bouton pour la couper.

**Son**
- La vidéo enregistre le son si le micro est autorisé (refusé : vidéo muette, rien d'autre ne change). iOS : patch Vosk (il rejoint la session audio de la caméra et ne la désactive plus, sinon le son de la vidéo se coupe à chaque changement de grammaire). Android : rien à faire.
- Le replay ne joue le son qu'à ×1. Pics sonores : `modules/sound-levels` (RMS par 10 ms), maximums 4 fois au-dessus de la médiane, espacés de 80 ms (`sound-peaks/logic/soundPeaks.ts`). Une marque dit « bruit fort ici », jamais ce que c'était.

**VAR**
- Pressé sur n'importe quel téléphone, ouvert sur tous, sur le **même point** (numéro du journal), chacun avec son clip.
- Le panneau ne sert qu'à **saisir la décision des joueurs** : point pour un camp, pour l'autre, ou rejoué ; choisie puis confirmée sur le même écran (« l'autre camp est d'accord ? » → Valider), puis diffusée. On peut fermer sans rien changer.

**Balle suivie** (`docs/tracking.md`, réglages commentés dans `ball-tracking/logic/ballConfig.ts`)
- Le suivi ne tourne que sur le point affiché, Tracking allumé ; jamais pendant qu'on filme, et rien ne tourne éteint. Tout ce qui est lu est gardé **par fichier** (`PointTracks`) : éteindre ne jette rien.
- La balle se reconnaît à ce qu'elle **passe** (plus claire et plus jaune qu'un instant avant et après), **pas à une couleur absolue**. Ralentir n'aide pas la détection.
- **Un écart de réglage n'entre dans un terrain que mesuré sur une vidéo de ce terrain** (`trackingConfig.ts` : terre battue, dur en intérieur).
- Le lecteur `clip-frames` est **unique** pour toute l'app (`clipReader`) : le dernier qui l'ouvre le possède (`ReaderTakenOver`).

**Court** (`docs/court.md`, calibrage manuel compris)
- La symétrie du court ne se lit pas sur l'image : « Pivoter » décale les coins d'un quart. La calibration est par téléphone et par match, en mémoire, effacée au changement de caméra.
- Court détecté : une ligne se reconnaît à sa forme (top-hat, **noyau plus large que la ligne**), pas à sa couleur ; `HoughLines` sur le masque, **pas de Canny** ; **rien n'est posé sans confiance** (60 % du tracé sur la peinture, 5 lignes sur 9) : l'app ne devine pas.
- Les images viennent des clips, pas du flux caméra.

**Rebond et lecture assistée** (`docs/bounce.md`)
- Un rebond est **probable**, jamais certain (une frappe basse dessine le même chemin) : mieux vaut une marque en trop qu'un rebond manqué. Le son confirme, la trajectoire décide.
- La probabilité s'arrête à 1 % et 99 %. Les **carrés de service ne sont pas jugés**. Le rebond lu est **celui dont la marque est à l'écran**, choisi par les joueurs (◀ ▶), jamais un autre choisi par l'app.
- Sans lecture possible, une pastille dit pourquoi : **jamais un chiffre inventé**.

**Paramètres** (`settings/`)
- `settings.json` (dossier Documents) est **le seul fichier gardé entre deux lancements**, sans vidéo ni prénom (choix, accord RGPD `accepted`). Lus au début du match et **figés pendant tout le match** (changer la cadence ou le buffer redémarrerait la caméra) : un changement fait pendant le match vaut pour le suivant.
- Conditions et confidentialité (`logic/legal.ts`) ne disent que ce que fait le code : s'il change ce qui est filmé, gardé ou envoyé, ils changent avec lui.

**Téléphone** (`device/`, `match/`)
- Chauffe et batterie lues toutes les 15 s (`DeviceHealth`). Stockage vérifié à l'ouverture du match ((points gardés + 1) × 75 Mo + 200 Mo).
- Premier lancement (`home/ui/WelcomeScreen`) : accord, puis caméra et micro ; les routes `match` et `join` le vérifient aussi. Bluetooth et réseau local : demandés par le système à la première session.
- Vibrations seulement (`expo-haptics`), **jamais de bip** : un bip pourrait compter comme une annonce.
- « Réduire les animations » du téléphone est suivi (Reanimated, `useReducedMotion` dans `app/_layout.tsx`).

## Outils de dev

- `shared/lib/devTools.ts` : **`DEV_TOOLS = true`**, donc la balle live du panneau Infos, les vidéos test du replay (icône robot) et « ce que la voix entend » sont **aussi dans le build de release**, y compris la 1.0.1. Le bandeau de chiffres du suivi (`BallHud`) reste sous `__DEV__`. À faire : `DEV_TOOLS` redevient `__DEV__` (les joueurs ne les voient jamais).
- **Vidéos test** : `npm run dev:videos` copie des vidéos de `dev-videos/` sur l'iPhone branché (`xcrun devicectl`, iOS seulement) avec un `index.json` (durée et fps par `ffprobe`). Un dossier ou des fichiers en argument, `--list`, `--clear`. `dev-videos/demo/` : les trois clips de démonstration (lus par une session « Intérieur, Dur »). Dans le replay, l'icône robot remplace les points du match par toutes ces vidéos, sans panneau de décision ; le court d'une vidéo test est cherché sur la vidéo elle-même (`court/useClipCourt.ts`).
- **Hors téléphone** : le détecteur de balle est rejoué à l'identique en Python (`temoin-poc-cv-tracking/apps/poc3_ball_candidates.py`), et le court détecté a son prototype (`apps/poc2_fit_court.py`), pour lancer la logique TypeScript sur une vidéo.

## Commandes

```bash
npm install
npm run setup:model          # télécharge le modèle Vosk
npx expo prebuild --clean
npx expo run:ios --device
npx expo run:android --device
npm test                     # passe à vide : aucun test
npm run typecheck
npm run lint
npm run format:check
npm run dev:videos           # vidéos de test sur l'iPhone ; -- dev-videos/demo, --list, --clear

# Release : passer "version" de app.json et package.json à X.Y.Z, merger sur main.
# Android : la CI voit une version sans tag, construit l'APK, crée le tag et la release.
npx expo run:ios --device --configuration Release   # iOS : build autonome sur l'iPhone branché
```

## Intégration continue

GitHub Actions, dans `.github/` :
- **`ci.yml`** (push sur `main` et PR) : format, lint, typecheck, tests, `expo-doctor` ; audit des dépendances livrées (bloque à partir de « high ») et revue des nouvelles dépendances sur les PR ; taille du bundle JS iOS et Android.
- **`pr-build.yml`** : le label `build` sur une PR génère un APK Android installable, lien en commentaire.
- **`release.yml`** (push sur `main`) : une version de `package.json` (égale à celle de `app.json`) sans tag → APK, tag `vX.Y.Z` et release GitHub ; `X.Y.Z-quelquechose` sort en pré-release.
- **Actions partagées** (`.github/actions/`) : `setup` (Node + `npm ci`), `build-android` (APK, modèle Vosk en cache).
- **iOS** n'est pas construit en CI (il faudrait un compte Apple Developer payant) : la release iOS se fait en local.

## Conventions

- Code, commentaires, commits : anglais. Interface : français. Échanges avec le développeur : français.
- Proposer un plan avant de coder et attendre la validation. Avancer brique par brique, testable sur un vrai téléphone. Petits commits clairs à chaque étape qui marche.
- Expliquer chaque choix technique en quelques lignes : le développeur doit pouvoir le justifier devant un jury.
- Ne jamais affirmer une capacité d'API ou de lib sans l'avoir vérifiée.

## À vérifier sur un vrai court

- **Enregistrement** : changer la cadence entre deux points (chauffe) sans couper l'enregistrement ; la coupe à 3 s sur Android ; lire un fichier juste fermé pendant que le suivant s'enregistre.
- **Son** : iOS lit le son à 16 kHz, Android à sa fréquence d'origine (les aigus d'une frappe au-dessus de 8 kHz) : comparer les marques d'un même échange sur les deux téléphones. Android : le silence de début du décodeur AAC (~20 à 45 ms) peut décaler une marque de 1 à 3 images.
- **Liaison** : Wi-Fi du club, partage de connexion Android et iPhone (Apple ne le garantit pas entre apps, iOS 18 : IPv4 seulement), Wi-Fi sans internet avec les données mobiles allumées.
- **Suivi de balle** : temps par image en 1280 px et du calcul de trajectoire sur les deux téléphones (à ×0,5 et 60 i/s, moins de 33 ms par image) ; seuils au soleil, à l'ombre et le soir, à 60 i/s ; balle au fond du court ; alignement du calque (rotation du fichier, caméra avant).
- **Court** : que les lignes collent au court en image par image, au fond surtout ; les appels OpenCV de la détection (`HoughLines` lu par `toBuffer('float32')`, `blur`, `add`) ; son temps de calcul et son effet sur le lien.
- **Rebond** : rien de la v0.9 n'a tourné sur un iPhone ; un clip filmé par l'app à 60 i/s avec le son ; **mesurer la marge** (protocole dans `docs/bounce.md`).

---

# Partie 2 · Historique

## Versions

**Témoin** était le nom du prototype (v0.0 à v0.5) ; **Lineo** est l'app finale, construite à partir de lui (renommage `12ebe19` : nom, `lineo://`, identifiant `com.tomboullay.lineo`, UUID Bluetooth, dépôt `B0TAstro/lineo`). Seuls les dossiers des POC (`temoin-poc-*`) gardent l'ancien nom. Chaque version a ajouté une brique sans remettre en cause la précédente ; une version = une release.

| Version | Ce qu'elle a ajouté | Ce qu'elle devait vérifier |
|---|---|---|
| **v0.0** · Socle | L'app se lance sur iPhone et Android (titre « Témoin »), architecture `src/`, Jest, typecheck, lint, règle d'import (alors `core/`) | Que le build et l'outillage tiennent sur les deux OS |
| **v0.0.1** · CI | Format, lint, typecheck, tests, sécurité des dépendances, taille du build ; APK installable par label sur une PR | Qu'aucune régression n'arrive sur `main` |
| **v0.1** · Replay seul | Un téléphone filme point par point ; VAR au ralenti, image par image, zoom ; score au tap, validé sur le même écran | Que voir la même image suffit à régler un litige |
| **v0.2** · Session à plusieurs | Hôte et invités en BLE, QR code, score partagé, VAR sur tous les téléphones | Que le score partagé tient, iPhone et Android ensemble |
| **v0.3** · Voix | Vosk : l'annonce du serveur compte le point et coupe le clip (vidéo alors sans son) | Que le téléphone peut se faire oublier |
| **v0.4** · Son | Le son enregistré avec la vidéo pendant que Vosk écoute ; pics sonores sur la timeline | Que le son aide à lire le replay |
| **v0.5** · Balle suivie | Suivi de la balle dans le replay, trajectoire affichée | Que la balle se suit sans modèle de vision |
| **v0.6** · Wi-Fi de secours | Bascule BLE ↔ Wi-Fi local, heartbeat, état du lien toujours visible | Qu'aucun événement n'est perdu quand le Bluetooth lâche |
| **v0.7** · Court calibré | Les 4 coins à la main, homographie, lignes dans le replay ; rejoindre par une phrase ; + et − sans validation | Que la géométrie tient sur un vrai court |
| **v0.8** · Court détecté | Le court trouvé dans les lignes peintes ; réglages rangés par terrain | Que la calibration manuelle devient inutile |
| **v0.9** · Rebond et confiance | Point entier gardé ; rebonds probables ; distance à la ligne, marge, probabilité ; carte « Lecture assistée » | Que la détection aide à lire l'image |
| **v1.0** · Match complet | Chauffe, batterie, stockage, premier lancement (RGPD), vibrations, animations ; double et 5 sets comptés ; conditions et confidentialité | Que l'app tient un vrai match |
| **v1.0.1** | Rebonds joints jusqu'à 0,45 s, dur en intérieur, panneau de décision adapté aux noms longs, script `dev-videos` (dossiers, `--list`, `--clear`), dépendances corrigées. Les outils de dev sont restés dans la release | |

Les tests qui lèvent un risque technique passaient au début de la version qui en dépendait : enregistreur Android et image par image (v0.1), BLE iPhone ↔ Android (v0.2), micro partagé caméra + Vosk (v0.4, constaté au premier test : Android lit le micro pour les deux sans rien changer), lecture des images d'un clip avec OpenCV (v0.5).

## POC de référence

Dans `~/Desktop/Apps/Cours/2026/` :
- `temoin-poc-replay` : clips point par point, replay, score co-validé. Son buffer de 30 s a été remplacé par un buffer compté en points (il perdait l'image d'un point contesté tard) ; sa machine à états du score est abandonnée.
- `temoin-poc-voice-score` : la machine à états du score (`src/core/score`, référence de `sports/tennis`) et la reconnaissance vocale, reprise telle quelle (`announce.ts`, normalisation, lexique, similarité, `decide`, grammaire) ; son `ScoreListener` n'est pas repris, le journal tient ce rôle.
- `temoin-poc-cv-tracking` : les algorithmes Python de référence (balle, lignes du court). Ses constats (symétrie du court, top-hat, fusion des bords de bande…) s'appliquent : ne pas les défaire.

## Décisions de produit retirées

- **Validation des + et −** (« Point pour Joueur A ? Refuser / Valider ») : retirée en v0.7, les points comptent tout de suite et l'écran de fin liste qui a tapé quoi.
- **Vidéos gardées en fin de match** (« Non », « Sauf les points revus ») : retirées en v1.0, elles contredisaient la promesse RGPD.
- **Zone du court pour le suivi** (`courtArea`, taches gardées dans le court élargi de 35 %) : v0.7, retirée en v0.8 (la balle est cherchée sur toute l'image).
- **Buffer de 30 s** du POC replay : remplacé par un point = un fichier.

## Balle suivie (v0.5)

Mesures qui ont fixé les réglages (`ball-tracking/logic/ballConfig.ts`, `trackingConfig.ts`), sur `dev-videos/` (matchs filmés du fond du court, 1280 px, environ 30 i/s) :
- **Réglages du POC abandonnés** (`ball.yaml`) : non calibrés, ils visaient une balle à 30 cm d'une webcam (aire ≥ 150 px²) et ne trouvaient la balle sur aucune image.
- **Couleur absolue abandonnée** : un jaune HSV `[25, 50, 140]` → `[45, 255, 255]` perdait la balle de 2 px au fond du court (teinte 47, saturation 50, mêlée au mur sombre) alors que son mouvement était net (40 à 70 niveaux de gris). La couleur d'une vidéo est stockée à demi-résolution : à cette taille, c'est la luminosité qui porte l'information.
- **Vidéo de référence** (10 s, 298 images) : tracker image par image du POC 291 images « suivies », presque toujours sur les chaussures jaunes du joueur du fond ; arcs avec le détecteur HSV 129, environ 7 sur 10 sur la balle ; arcs avec le détecteur actuel 167, environ 9 sur 10 sur la balle (32 vérifiées à l'œil : 29 sur la balle, 2 près des pieds, 1 décalée). 1,3 tache par image au lieu de 3.
- **Lecture par morceaux vérifiée** hors téléphone avec un faux lecteur (lecture complète, extinction, retour sur le point, ouverture sur la fin, saut au milieu) : mêmes positions qu'en une passe, à quelques-unes près aux raccords (226 à 232 sur 232).
- **Terre battue** (v0.9) : la balle floue qui descend vers un rebond, mêlée à l'orange du sol, se lisait 30 à 60 plus rouge que verte : le test « pas plus rouge que vert » la rejetait 7 images de suite. Désactivé pour les 4 terrains en terre battue (`maxRedOverGreen: 255`), sans faux candidats en plus (0,4 par image).
- **Dur en intérieur** (v1.0.1) : `brighterBy` 25 → 15 ; sur deux clips, l'un gagne un rebond perdu (trouvé et entendu), l'autre ne change pas. Pas pour la terre battue en intérieur (27 % d'images suivies au lieu de 29).
- **Sans effet, à ne pas refaire** : baisser `brighterBy`, `yellowerBy` ou `motionThreshold` ne ramène pas la balle dans la moitié lointaine vue d'une caméra basse (1 à 2 px derrière le filet), et baisser `motionThreshold` empire tout (184 images suivies au lieu de 232). Une balle rapide devant le filet sur une retransmission à 30 i/s n'est qu'un trait flou (19 et 21 % d'images suivies quel que soit le seuil). Compter les images suivies ne juge pas un réglage : ce qui compte est d'avoir la balle juste avant et juste après le rebond.
- **Suivi live** (`logic/BallTracker.ts`, Kalman du POC) : ne connaît pas la suite d'une image, part sur les faux candidats ; gardé pour régler la détection sur le court, pas pour suivre.

## Court détecté (v0.8)

- La version TypeScript donne les mêmes coins que le prototype Python (`poc2_fit_court.py`) : 3,3 px d'écart au pire sur 16 cas, 0 sur la plupart.
- **Seuil blanc HSV du POC 2 abandonné** : il tombait à l'ombre, sur terre battue et entre iOS et Android.
- **Nommer les lignes** (Farin et al., 2004) plutôt que « le rectangle le mieux appuyé par le masque, supposé être le double » : 3 tamis, 2 000 à 40 000 homographies au lieu de 180 000.
- **`isSliver`** : aire / carré du plus long côté = 0,05 à 0,56 sur les vrais courts, 0,004 sur le seul faux (le modèle étiré le long de la bande du filet) ; seuil 0,02 ; vérifié sur 18 cas (16 identiques, le faux refusé, un sans court avant comme après).
- **Les 12 terrains sont la base** (`courtConfig.ts`, table vide), mesuré sur 15 cas (11 photos de toutes surfaces, 4 moments de 2 vidéos) : la base en trouve 14 ; un contraste à 28 ou 45, un noyau à 21 ou 25, une densité à 0,32 en perdent chacun sur toutes les surfaces. La base est un réglage étroit, à revoir sur de vrais clips.
- **Temps** sur un Mac : 0,1 à 0,3 s, 1,4 à 6,4 s sans compilation à la volée ; jamais mesuré sur téléphone.
- **Cas raté** : lignes plus épaisses que le noyau (téléphone à 2 ou 3 m d'une ligne), coins décalés d'environ 30 px ; un noyau plus large ou une demi-résolution cassent d'autres cas.

## Rebond et confiance (v0.9)

- **Écart entre deux vols 0,3 → 0,45 s** (v1.0.1) : une balle qui rebondit aux pieds d'un joueur est perdue environ 0,37 s ; sur une vue haute stabilisée, 6 rebonds lus au lieu de 4 (les 2 gagnés vérifiés image par image), une seule marque de plus sur 9 autres clips. À 0,6, des marques apparaissent sur des frappes.
- **Frappe ou rebond par la taille de la balle** : la pente du logarithme du rayon (et la médiane) a été abandonnée. Une balle à moitié cachée ou devant la bande du filet se lit 1 px au lieu de 4, jamais plus grosse : sur un vrai rebond (dur, intérieur, 5,17 s), la pente disait « frappe » et le seul rebond de la vidéo disparaissait. La plus grande mesure du premier tiers contre celle du dernier tiers (changement d'au moins 1,3 fois) le garde, sans changer les 4 autres vidéos.
- **Abandonnés** : « pas de joueur à proximité » (écartait les frappes mais aussi 3 vrais rebonds aux pieds d'un joueur) ; la hauteur de la balle dans la zone du joueur (trop grossière).
- **Piège corrigé dans `pictureToCourt`** : l'homographie inverse sortait avec le sol du côté négatif, tous les points du sol étaient « derrière la caméra ».
- **Échelle** : vu d'une caméra basse, un pixel vaut 1 à 2 cm en largeur mais 4 à 23 cm en profondeur (4 rebonds). Sur terre battue, une balle déplacée pixel par pixel à travers la ligne de fond (marge ± 9 cm, avec 2 px pour le court) : 23 % dehors à 7 cm dedans, 50 % sur le bord, 65 % à 3 cm dehors, 87 % à 10 cm, 99 % à 19 cm.
- **Pas de lecture** au-delà de 10 m dehors ou d'une marge de 1 m : la signature d'un court mal placé (mesuré : « 71 m dehors, à 5 m près »).
- **5 vidéos de mesure** (captures de matchs retransmis, 1280×720, environ 30 i/s, sans son) : balle suivie sur 232/382 (vue haute), 140/359, 142/551, 100/322, 59/391 images (vues basses) ; 9 marques vérifiées image par image : 6 vrais rebonds, 1 caché par le filet, 2 frappes. Lectures : dur intérieur 99 % dedans à 170 cm (± 11) ; terre battue intérieur 99 % dedans à 379 cm (± 5) ; terre battue extérieur 99 % dedans à 58 cm de la ligne de fond (± 14) ; dur extérieur 98 % dehors à 32 cm (± 16), non confirmé à l'œil ; vue haute, aucun court donc aucune lecture. Les rendus hors téléphone sont dans `dev-videos/rendus/` : ce ne sont pas des captures de l'app.
- **Un téléphone lit sa moitié de court** : sur les vues basses, la balle disparaît environ 1 s à chaque passage dans la moitié lointaine ; deux téléphones, un derrière chaque fond, couvrent le court.
