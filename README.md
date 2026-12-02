<p align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="assets/logo/lineo-full.svg">
    <img src="docs/images/lineo-light.svg" alt="Lineo" width="260">
  </picture>
</p>

<h3 align="center">The line is always right.</h3>

<p align="center">
  A neutral third party in your pocket for amateur tennis.<br>
  Your phones film every point, keep one shared score, and replay any disputed ball to both players.<br>
  <b>Lineo shows. The players decide.</b>
</p>

<p align="center">
  <a href="../../releases"><img alt="Release" src="https://img.shields.io/github/v/release/B0TAstro/lineo?color=D4F53C&labelColor=0A0A0A"></a>
  <img alt="iOS and Android" src="https://img.shields.io/badge/iOS%20%C2%B7%20Android-0A0A0A?logo=apple&logoColor=white">
  <img alt="Expo SDK 58" src="https://img.shields.io/badge/Expo-SDK%2058-0A0A0A?logo=expo&logoColor=white">
  <img alt="TypeScript" src="https://img.shields.io/badge/TypeScript-strict-0A0A0A?logo=typescript&logoColor=white">
  <img alt="No server" src="https://img.shields.io/badge/server-none-D4F53C?labelColor=0A0A0A">
</p>

<p align="center">
  <a href="../../releases">Releases</a> · <a href="#features">Features</a> · <a href="#how-it-works">How it works</a> · <a href="docs/architecture.md">Architecture</a> · <a href="#roadmap">Roadmap</a>
</p>

<p align="center">
  <img src="docs/images/screens/home.png" alt="Home" width="19%">
  <img src="docs/images/screens/create.png" alt="Create a session" width="19%">
  <img src="docs/images/screens/join.png" alt="Join with a QR code" width="19%">
  <img src="docs/images/screens/settings.png" alt="Settings" width="19%">
  <img src="docs/images/screens/welcome.png" alt="First launch agreement" width="19%">
</p>
<p align="center">
  <img src="docs/images/screens/score.png" alt="Score during the match" width="49%">
  <img src="docs/images/screens/replay.png" alt="VAR replay with assisted reading" width="49%">
</p>

---

## Why

In amateur tennis there is almost never an umpire. Players call the lines and keep the score themselves, and when a ball is disputed, the least insistent player usually gives in. It costs focus, it creates tension, and sometimes it decides the match.

Interviews and surveys with players showed that the real problem is not knowing whether the ball was in. It is that **nobody neutral is there to settle it at the right moment**. A call is accepted when it is calm, explained, and backed by evidence both sides can see. Players distrust black-box verdicts.

Professional line-calling systems cost around $100,000 per court. Amateur apps track stats. Nothing in between shows the evidence to both players. Lineo fills that gap with the phones that are already on the court.

## Features

- 🎥 **Every point on video.** Each phone films the match one point at a time, and keeps the current point and the previous ones.
- 🎙️ **Hands-free score.** The server calls the score out loud ("trente quinze") and every screen updates, recognised offline on the phone. A tap works too.
- 📱 **One phone or ten.** One phone is enough to play. Each extra phone adds an angle, joins with a QR code or a session phrase at any time, and shows the same score.
- ⏪ **VAR on every phone at once.** Anyone presses VAR: every phone replays the same point from its own angle, in slow motion, frame by frame, with pinch-to-zoom and loud sounds marked on the timeline.
- 🎾 **Ball tracking and bounce reading.** The ball's path is drawn over the replay, probable bounces are marked on the ground, and the court is found in the picture by itself.
- 📏 **Assisted reading, never a verdict.** For a bounce near a line: the distance to the line, the margin of error, and how likely the ball was out ("70% out · ± 9 cm"). The players still decide.
- 👥 **Singles and doubles, 3 or 5 sets.** Tie-breaks, super tie-break, no-ad scoring, and the four-player serving rotation in doubles.
- 🔋 **Built to last a match.** It drops to 30 fps when the phone gets hot, warns on low battery, checks storage before filming, and vibrates instead of beeping.
- 🔒 **Nothing leaves the court.** No account, no server, no cloud. Videos never leave the phone that filmed them and are deleted at the end of the match.

## How it works

1. **Create a session** on one phone. Pick singles or doubles, the format, the court and the players: everything is prefilled.
2. **Place the phones** behind the baselines, in landscape. Other phones join by scanning the QR code, now or later in the match.
3. **Play.** Call the score as usual. Each phone cuts its video at the end of every point.
4. **Disagree? Press VAR.** Every phone opens the replay of the same point from its own angle. Turn on tracking to see the ball, the court lines and the bounce reading.
5. **Decide together.** Point for one side, point for the other, or replay the point. If you still disagree, close the replay: the score stays as it was.
6. **End of match.** Every video is deleted, and the end screen shows it.

## Principles

| | |
|---|---|
| **Show, don't rule** | Any help (bounce, in or out) comes with its uncertainty, never as a verdict |
| **Stay out of the way** | No interaction during a rally |
| **Everything stays local** | No server, no account. Videos never leave the session's phones |
| **No vision model** | Ball and court detection use classic computer vision: OpenCV and geometry. The only embedded model is offline French speech recognition |

## Under the hood

<p align="center">
  <img src="docs/images/architecture.png" alt="Architecture" width="90%">
</p>

- **Expo** (development build), **React Native 0.88** and strict **TypeScript**, one codebase for iPhone and Android, and mixed sessions.
- **A star around the host.** The host orders every event in a log, and the score is always derived from that log, never stored. A guest who joins late receives the whole log.
- **Bluetooth first, local Wi-Fi as automatic fallback**, every message sealed with XChaCha20-Poly1305 and a key derived from the session phrase.
- **Vosk** for offline speech-to-text, with a grammar built from the current score.
- **OpenCV** for pixels, pure TypeScript for the geometry: ball arcs, court model fitting, homography, bounce reading.
- **Four native modules written for Lineo**: video frames, audio levels, a local Wi-Fi link, and the phone's thermal state.

| Read more | |
|---|---|
| [Architecture](docs/architecture.md) | Layers, features, native modules, technical choices |
| [Session](docs/session.md) · [Sync](docs/synchro.md) | Host and guests, event log, Bluetooth and Wi-Fi, encryption |
| [Recording](docs/recording.md) | One file per point, memory counted in points |
| [Ball tracking](docs/tracking.md) · [Court](docs/court.md) · [Bounce](docs/bounce.md) | The computer vision pipeline |
| [User flow](docs/parcours.md) · [Design](docs/design.md) | Screens and design system |

The docs are written in French, like the app.

## Roadmap

Each version adds one building block without breaking the previous ones, and ships as a [release](../../releases).

| Version | What it does | Status |
|---|---|---|
| **v0.1** · Solo replay | One phone records point by point; VAR in slow motion, frame by frame, with zoom | ✅ |
| **v0.2** · Multi-phone session | Host and guests over Bluetooth, join by QR code, shared score, VAR on every phone | ✅ |
| **v0.3** · Voice | The server's call updates the score, with no one touching the phone | ✅ |
| **v0.4** · Sound | Sound recorded with the video, loud sounds marked on the replay | ✅ |
| **v0.5** · Ball tracking | The ball followed in the replay, its path drawn | ✅ |
| **v0.6** · Wi-Fi fallback | Automatic switch between Bluetooth and local Wi-Fi | ✅ |
| **v0.7** · Calibrated court | Tap the 4 corners, court lines on the replay; join with a phrase | ✅ |
| **v0.8** · Detected court | The app finds the court from its painted lines | ✅ |
| **v0.9** · Bounce and confidence | Probable bounces measured on the court: distance, margin, chance of being out | ✅ |
| **v1.0** · Full match | Doubles, best of 5, heat and battery handled, animations, terms and privacy | ✅ |
| **v1.0.1** · Players' build | The developer tools leave the release build | Planned |
| **Later** | Another phone's angle on one screen, host handover | Ideas |

## Getting started

Requires Node.js, plus Xcode (iOS) or Android Studio (Android). Expo Go is not supported: the camera, speech and Bluetooth modules need a development build.

```bash
npm install
npm run setup:model          # downloads the Vosk French model
npx expo prebuild --clean
npx expo run:ios --device    # or: npx expo run:android --device
```

Android builds are attached to every [release](../../releases).

## Privacy

- Every player agrees on screen before the first recording.
- Videos stay on the phone that filmed them and are deleted at the end of the match (and at the next launch, after a crash).
- No video, score or name is ever sent to a server. Players enter first names or initials.

## Project context

Individual project, Master's degree in Computer Science, Gobelins Annecy. Designed and developed by Tom Boullay.

## License

Copyright © 2026 Tom Boullay. **All rights reserved.**

The source code is public so it can be read and evaluated, but this is **not** an open-source project. Any use, copy, modification or distribution requires the author's prior written permission. See [`LICENSE`](LICENSE).
