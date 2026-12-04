# Session

Comment les téléphones d'un match se relient, en **v1.0** : un hôte, de 0 à N invités, un journal d'événements que seul l'hôte écrit, deux liens (Bluetooth d'abord, Wi-Fi local en secours), et chaque message chiffré. Tout est dans `features/session`. Le déroulé d'une annonce et d'un VAR est dans [`synchro.md`](synchro.md) ; l'ensemble de l'app dans [`architecture.md`](architecture.md).

![Un hôte, des invités, un seul journal](images/slides/session.png)

Image pour les slides : [`images/session.png`](images/session.png) (`npm run docs:images -- session` la regénère depuis ce fichier).

```mermaid
%%{init: {'theme':'base','themeVariables':{'fontFamily':'Helvetica, Arial','fontSize':'15px','primaryColor':'#FFFFFF','primaryTextColor':'#0A0A0A','primaryBorderColor':'#161816','lineColor':'#0A0A0A','clusterBkg':'#F5F6F4','clusterBorder':'#161816'}}}%%
flowchart TB
  APP["🎾 <b>Écran de match</b> · un + tapé, une annonce entendue, un VAR<br/><i>dispatch(intention)</i>"]

  subgraph P["1 · Protocole · TypeScript pur · logic/"]
    direction LR
    P1["<b>Intention</b><br/>ce qu'un téléphone<br/>veut changer"]
    P2["<b>hostLog</b><br/>l'hôte valide avec<br/>la machine à états"]
    P3["<b>Événement numéroté</b><br/>ajouté au journal"]
    P4["<b>replayLog</b><br/>le score est recalculé<br/>depuis le journal"]
    P1 --> P2 --> P3 --> P4
  end

  subgraph C["2 · Codec · logic/SealedCodec"]
    direction LR
    C1["Message → JSON"]
    C2["🔒 XChaCha20-Poly1305<br/>clé de la session<br/>côté signé : hôte ou invité"]
    C3["Une ligne de texte"]
    C1 --> C2 --> C3
  end

  subgraph T["3 · Transport · native/"]
    direction LR
    T1["<b>Bluetooth BLE</b><br/>paquets de 180 octets<br/>munim-bluetooth"]
    T2["<b>Wi-Fi local</b><br/>une ligne par message, TCP<br/>module lan-link, Bonjour"]
    T3["<b>LocalHost</b><br/>aucune radio<br/>(Bluetooth refusé)"]
  end

  subgraph H["Santé des liens · logic/linkHealth, chooseLink"]
    direction LR
    H1["ping de l'hôte chaque seconde<br/>pong de chaque invité"]
    H2["ok &lt; 2,5 s · instable · perdu &gt; 6 s"]
    H3["L'invité envoie par le Bluetooth s'il est ok,<br/>sinon par le Wi-Fi ; retour au Bluetooth<br/>après 10 s ok d'affilée"]
    H1 --> H2 --> H3
  end

  APP --> P
  P --> C --> T
  T -.-> H

  KEY["🔑 <b>Phrase de session</b> XE56-JFHF-K3QB (60 bits)<br/>SHA-256 → code public (nom Bluetooth et Bonjour)<br/>PBKDF2 → clé de 32 octets<br/>QR code = code + clé + adresses Wi-Fi"]
  KEY -.-> C2

  classDef ui fill:#0A0A0A,stroke:#0A0A0A,color:#FFFFFF
  classDef key fill:#F6FCDC,stroke:#0A0A0A,stroke-width:2px,color:#0A0A0A
  class APP ui
  class KEY,P4 key
```

## L'étoile : un hôte, des invités

- L'**hôte** est le téléphone qui crée la session. Il est le seul à écrire le journal : il valide chaque intention, la numérote et la diffuse à tous.
- Les **invités** (de 0 à N) ne parlent qu'à l'hôte, jamais entre eux : un seul ordre des événements, et rien à réconcilier.
- **Un téléphone seul** est un hôte sans invité. Il annonce quand même la session en Bluetooth, pour qu'un invité puisse arriver à tout moment.
- **Rejoindre en cours de match** : en scannant le QR code de l'hôte, ou en tapant sa phrase de session. L'invité reçoit le journal complet (quelques Ko) et commence à filmer.
- **Un téléphone est un point de vue, pas un joueur** : il filme son angle et affiche le même score que les autres.

## Le journal d'événements

Le score n'est **jamais stocké** : il est recalculé en rejouant le journal (`logic/matchLog`, `replayLog`) dans la machine à états du tennis.

1. **Intention** : un téléphone qui veut changer l'état (+ et −, annonce vocale, VAR, décision du VAR) l'envoie à l'hôte. L'hôte passe lui-même par le même chemin.
2. **Validation** : l'hôte applique la machine à états (`logic/hostLog`). Une intention qui n'a plus de sens est ignorée.
3. **Événement** : ajouté au journal avec un numéro de séquence, diffusé à tous.
4. **Application** : chaque téléphone applique les événements dans l'ordre (`logic/guestLog`). S'il en manque un, il redemande le journal complet : c'est le même message qu'à la connexion.

**Pas de clé d'idempotence** : une intention n'est jamais envoyée deux fois (un invité n'envoie que sur un seul lien), car « annuler le point » reçu deux fois annulerait deux points. Une annonce vocale porte `afterSeq`, le dernier événement que le téléphone connaissait : si le journal a bougé depuis (un autre téléphone a entendu la même annonce), elle est ignorée.

Chaque + et − garde le téléphone qui l'a tapé : l'écran de fin les liste tous.

## Deux liens, en même temps

- **Bluetooth Low Energy** (`native/ble/`, `munim-bluetooth`) : l'hôte émet, les invités s'y connectent. Les messages sont découpés en paquets de 180 octets (`framing.ts`).
- **Wi-Fi local** (`native/wifi/`, module `lan-link`) : l'hôte écoute en TCP sur toutes ses interfaces (Wi-Fi du club ou son propre partage de connexion). Ses adresses sont dans le QR code et dans chaque ping. Il s'annonce aussi en Bonjour sous `Lineo-<code>`, pour un invité qui n'a que la phrase.
- **L'hôte envoie tout sur tous les liens** ; un invité ignore ce qu'il a déjà reçu. **L'invité garde les deux liens ouverts** et choisit seul celui où il envoie (`logic/chooseLink`), jamais les deux à la fois.
- À chaque changement de lien, l'invité redemande le journal complet : rien de ce que l'ancien lien a perdu ne manque.
- Si tout est coupé, chaque téléphone continue de filmer, et l'écran le dit : « Lien perdu, l'enregistrement continue ».
- **Détails par OS** :
  - le Wi-Fi passe par un module écrit pour Lineo (`modules/lan-link` : Network.framework sur iOS, `ServerSocket` sur Android), parce qu'aucune lib serveur TCP maintenue n'était compatible avec la New Architecture ;
  - l'hôte liste lui-même ses adresses IPv4 privées (Wi-Fi et partage de connexion) : `expo-network` ne voit pas le partage de connexion. Seulement IPv4 pour l'instant (iOS 18 a changé l'adressage du partage) ;
  - une connexion Wi-Fi qui envoie une ligne non scellée avec la clé est fermée ;
  - Bonjour : `NWConnection` vers le service sur iOS, `NsdManager` sur Android ;
  - Android : l'invité accroche l'app au Wi-Fi (`bindProcessToNetwork`), sinon un Wi-Fi sans internet perd contre les données mobiles ;
  - iOS : se connecter demande la permission « réseau local » (`NSLocalNetworkUsageDescription`), écouter non ; la première tentative échoue pendant la demande, la suivante passe.
- **Bluetooth refusé ou absent** : l'hôte passe sur `LocalHost` (aucune radio) et le match continue sur ce seul téléphone.
- **État toujours visible** (`logic/linkStatus.ts`) : la pastille du match montre l'icône du lien en usage (« Relié par Wi-Fi · Bluetooth instable »), chaque lien a sa ligne dans le panneau Infos.

## Le chiffrement

- L'hôte tire une **phrase de session** de 12 caractères (`logic/sessionPhrase`, 60 bits de hasard, sans lettres ambiguës). Le **code** public en est tiré par SHA-256, la **clé** de 32 octets par PBKDF2 (20 000 itérations). Taper la phrase redonne le même code et la même clé : rien n'est échangé par radio.
- Chaque message est **chiffré et signé** (XChaCha20-Poly1305, `@noble/ciphers`). Le côté qui l'a scellé (hôte ou invité) est signé avec lui : un message renvoyé à celui qui l'a écrit est rejeté.
- La **version du protocole** est signée avec chaque message : un téléphone d'une autre version (qui a tapé la phrase : contrairement au QR code, elle ne porte pas de version) n'ouvre aucun message de la session, et aucun des siens n'est ouvert.
- Un message déjà reçu est ignoré, et un invité refuse un journal plus court que le sien : on ne peut pas rejouer un vieux message.
- **Compromis assumé** : la clé a 60 bits d'entropie au lieu de 256, pour qu'une phrase se tape à la main. Pour un espion qui aurait capté un message chiffré, chaque essai de phrase coûte 20 000 SHA-256, soit environ 2^74 opérations pour toutes les essayer : hors de portée pour un match de tennis.
- La saisie est tolérante : minuscules, espaces et tirets acceptés, O lu 0, I et L lus 1.
- Les deux côtés ignorent tout type de message qui n'est pas le leur.
- La route `match` vérifie le code et la clé d'un lien `lineo://match` avant de démarrer la session, sinon « Lien de session invalide ».
- Sans le QR code ni la phrase, un téléphone à portée ne lit ni ne modifie le score.
- `PROTOCOL_VERSION` 6 (4 : heartbeat, adresses Wi-Fi ; 5 : + et − instantanés avec leur téléphone ; 6 : double et 5 sets) : un téléphone d'une version plus ancienne compterait un autre match à partir du même journal.

## Ce qui reste à vérifier

Le Wi-Fi d'un club, le partage de connexion d'un Android et d'un iPhone, un Wi-Fi sans internet avec les données mobiles allumées, et le nombre d'invités qu'un téléphone accepte en Bluetooth. Les seuils du heartbeat sont à régler sur le court.
