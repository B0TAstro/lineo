# Design · Lineo

## 1. Intention

Lineo doit **soulager la charge mentale** du joueur, pas en ajouter. Il se fait oublier pendant l'échange et n'apparaît qu'entre les points et au moment du litige. Quand il apparaît, il montre une preuve aussi claire qu'une image de télévision, et il laisse les joueurs décider.

## 2. Principes UX

1. **Invisible pendant l'échange.** Aucune notification, aucun son, aucune action requise pendant que la balle est en jeu.
2. **Un regard suffit.** Le score se lit à plusieurs mètres, en plein soleil, en moins d'une seconde.
3. **Une main moite, un pouce.** Cibles larges, jamais de geste fin pour une action de match.
4. **Montrer, pas trancher.** L'app surligne, mesure et explique. La décision reste toujours aux joueurs, avec un bouton pour chaque issue.
5. **Calme.** Pas de rouge alarmant, pas de vocabulaire accusateur (« faute », « tricherie »). Ton neutre, comme un arbitre.
6. **Symétrie.** Tous les téléphones de la session affichent la même chose au même moment. Aucun camp n'a d'information que l'autre n'a pas.
7. **Moins d'une minute** entre l'ouverture de l'app et le premier point filmé.

## 3. Contexte physique

- Le téléphone est posé **au fond du court**, caméra vers le terrain, en **paysage**. Son écran est donc tourné **vers le grillage**, pas vers les joueurs.
- Conséquence : pendant le jeu, personne ne regarde l'écran. Le retour passe par le **son** (un bip court quand le score change) et le joueur consulte l'écran quand il revient chercher une balle ou au changement de côté.
- Position recommandée : en hauteur (pince sur le grillage, ~1,5 m) pour que le joueur ne masque pas sa propre moitié. À valider sur le terrain.

## 4. Parcours principal

Schéma complet : [`parcours.md`](parcours.md).

```
0 Premier lancement (une fois) ─► 1 Accueil ─► 2a Créer ──────┐
                                            └► 2b Rejoindre ──┴─► 4 SCORE ─► 7 Fin
                                                                   │  ▲
                                               VAR ─► 5 Replay ────┘  │
                                                 − ─► dernier point retiré
```

Pas construits : l'écran 3 (connexion et placement, on arrive directement sur le match) et l'écran 6 (corriger plus loin en arrière que le dernier point).

Objectif : moins d'une minute entre l'ouverture de l'app et le premier point filmé, grâce aux valeurs pré-remplies.

## 5. Écrans

Maquette et design system : Figma `lf5sfGc7zUZLD9BE8juhNG`, pages « Maquette » et « Design System ». Depuis la v1.0, plus rien n'est marqué `UI only` : tout ce qui est à l'écran est branché.

### 5.1 Accueil
La roue en haut à droite ouvre les Paramètres. Le logo complet et « la ligne a toujours raison. », une carte de trois conseils (posez le téléphone, jouez normalement, un doute : VAR), puis **Créer une session** (citron) et **Rejoindre une session** (contour blanc). Au tout premier lancement, l'écran « Avant de commencer » passe avant : l'accord des joueurs (filmé et lu sur le téléphone, vidéos supprimées, prénoms seulement), puis la caméra et le micro.

### 5.2 Créer une session (3 étapes, tout pré-rempli)
1. **Type de match** : format simple / double, nombre de sets, dernier set (super tie-break ou set normal), à 40-40 (avantage ou point décisif).
2. **Le terrain** : lieu et surface, qui règlent la détection de la balle.
3. **Les joueurs** (simple) ou **les équipes** (double : noms d'équipe, 4 joueurs répartis A / B, premier serveur du match, puis celui de l'autre équipe ; deux joueurs par équipe, sinon « Créer » attend).

Points d'étape au-dessus de **Suivant** / **Retour** / **Créer**. Le double et les 5 sets sont comptés (v1.0) : en double, le match se joue entre les deux noms d'équipe, les quatre joueurs servent à tour de rôle et la pastille de service est sur celui qui sert.

### 5.3 Rejoindre
La caméra dans une carte, avec les 4 coins citron du viseur. Le scan rejoint seul. Ou la phrase de session (`XE56-JFHF-K3QB`), tapée dans le champ : « Rejoindre » s'active dès qu'elle est complète.

### 5.4 Ajouter un téléphone (depuis le match, hôte seulement)
Consigne, la phrase de session en grand, le nombre de téléphones dans la session, et le QR code sur sa carte blanche.

### 5.5 Score (pendant tout le match)
Paysage, fond noir, le score en grand : rien d'autre ne doit attirer l'œil.
- À gauche, un rail d'icônes : Infos, QR (hôte), changer de caméra, micro.
- En haut à droite : la pastille d'état (REC, icône du lien en usage, Bluetooth ou Wi-Fi, téléphones liés, état du lien), repliable.
- Au centre : chaque camp avec **−** (retirer le dernier point, seulement le camp qui l'a gagné) et **+** (compter le point), la pastille du serveur, les points en Outfit 200 ; entre les deux, les jeux de chaque set et « SET 3 » / « TIE-BREAK ». En double, les prénoms sous le nom d'équipe.
- En bas : **Quitter**, **Pause** (enregistrement, voix et horloge arrêtés sur ce téléphone, « Reprendre »), **VAR** (citron). Les + et − à côté des noms comptent tout de suite, sans validation : l'écran de fin les liste.
- **Infos** : le retour caméra, la liaison (Bluetooth, Wi-Fi, voix, chacun avec son état), REC avec les images par seconde mesurées, et la configuration (points en mémoire, taille d'un point, stockage, cadence). La caméra tourne en permanence, même panneau fermé. **Calibrer** (citron, en haut à droite de l'image) : l'image passe en plein écran, ✕ en haut à gauche, la pastille « CALIBRAGE MANUEL » au centre, le joueur touche les 4 coins du court puis les glisse (en maintenant, une loupe à côté du point), en bas « Annuler » (le dernier point), « Pivoter » et « Valider ». Ensuite, les lignes du court en citron sur l'aperçu, et « Recalibrer ».

### 5.6 Replay (litige sur une balle)
S'ouvre **sur tous les téléphones de la session en même temps**, chacun avec sa propre caméra. Un vrai lecteur, dont les contrôles s'effacent après 3 s sans activité (un tap les rappelle) :
- En haut : retour au score, le point (« POINT EN COURS ») et ses flèches, le panneau de décision.
- Au centre : image précédente, son précédent, lecture, son suivant, image suivante.
- En bas : la barre de lecture (tap ou glisser) avec un **losange citron par son fort**, puis ✦ suivi de la balle, son, vitesse **x1 → x0,5 → x0,25**. Pas de plein écran : un tap sur la vidéo efface déjà les contrôles, et le panneau de décision se ferme par son bouton.
- S'ouvre à x1, au début du point, ou une seconde avant sa fin (Paramètres). Pincer pour zoomer, double-tap pour revenir. Le son ne joue qu'à x1.
- Le panneau de décision : Point Joueur A, Point Joueur B, Point rejoué, puis l'autre camp valide. **← Retour** ferme sans rien changer.
- Le suivi de la balle : une sphère citron, une traînée blanche légère, et une marque au sol à chaque rebond probable, plus pâle si aucun son ne l'accompagne.
- Build dev : l'icône robot remplace les points du match par les vidéos de test.

### 5.7 Lecture assistée (v0.9)
Quand le suivi a analysé tout le point et que la vidéo est sur un rebond, une carte s'ouvre sur la vidéo : « 70 % dehors », la jauge dedans / incertain / dehors, rebond, ligne, marge d'erreur. Repliée, elle devient une pastille. Entre 40 % et 60 % : « incertain ». Sans lecture possible, une pastille dit pourquoi (court non placé, aucun rebond, rebond hors du court placé). Jamais un chiffre inventé devant les joueurs.

### 5.8 Corriger le score
Aujourd'hui : **−** à côté du camp qui a gagné le dernier point. *À venir* : la liste des derniers points, pour corriger plus loin en arrière.

### 5.9 Paramètres
Enregistrement (images par seconde, points gardés en mémoire), pendant le match (score à la voix, lecture assistée du replay, ouverture du replay : début ou fin du point), vos données (vidéos supprimées en fin de match : toujours, une information et non un choix). Les choix s'ouvrent sur place sous leur ligne, le choix actif coché en citron, la phrase « tout est filmé et traité sur ce téléphone », puis la version. Les réglages s'appliquent au match suivant. S'ouvre aussi par la roue de l'écran de match, en calque, avec « S'applique au prochain match ». En bas, « Conditions d'utilisation » et « Confidentialité » ouvrent leur texte par-dessus les Paramètres (un calque, pas une page : ouverts pendant un match, ils ne le quittent pas).

### 5.10 Fin de match
Qui gagne, en combien de sets et de temps, le score de chaque set, les points revus au VAR, les litiges réglés sans rejouer et leur durée moyenne, les points mis à la main, seulement s'il y en a (« Points à la main : 47 » sous la carte, puis chaque + et −, le score après et le téléphone qui l'a tapé, 3 lignes visibles et le reste qui défile : le bas de l'écran ne bouge pas), « Vidéos supprimées », **Terminer**. Les vidéos sont effacées dès que le match est gagné : tant qu'il en reste (la caméra lâche les fichiers en cours, une coupe en cours rend le sien), la case dit « Suppression des vidéos… » avec un indicateur, puis « Vidéos supprimées » et la coche. Durée et temps des litiges sont mesurés sur le téléphone (le journal n'a pas d'heure) : un invité arrivé en cours de match compte depuis son arrivée.

## 6. États à concevoir

| État | Affichage |
|---|---|
| Bluetooth instable | Bascule automatique sur Wi-Fi, pastille « Wi-Fi ». Tout coupé : « Lien perdu, l'enregistrement continue », reconnexion automatique |
| Voix non reconnue | Rien ne change, icône micro grisée brièvement, le tap reste disponible |
| Chauffe | « Le téléphone chauffe : qualité réduite » au-dessus du score, passage à 30 i/s au point suivant (v1.0) |
| Batterie faible (< 15 %) | « Batterie faible (12 %) : branchez le téléphone », en orange (v1.0) |
| Stockage insuffisant | Le match ne s'ouvre pas : « Il manque 180 Mo pour filmer ce match », Réessayer ou Quitter (v1.0) |
| Permission refusée | Écran d'explication et bouton « Ouvrir les Réglages » (caméra, v1.0) |

## 7. Design system

Source : Figma, page « Design System ». Dans le code : `src/shared/ui/theme.ts` (jetons) et les composants de `src/shared/ui/`.

### 7.1 Couleurs

| Jeton | Valeur | Usage |
|---|---|---|
| `bg` Noir | `#0A0A0A` | Fonds |
| `card` Noir doux | `#161816` | Cartes, champs, bouton retour |
| `text` Blanc | `#FFFFFF` | Texte, lignes, contours |
| `textDim` Fumée | `#8A8F8C` | Textes secondaires |
| `accent` Citron | `#D4F53C` | L'accent unique : l'action principale d'un écran, VAR, le serveur, les sons |
| `warning` Orange | `#F2A93B` | Liaison instable (et repères de dev) |
| `danger` Rouge | `#E5484D` | Liaison perdue, enregistrement, toujours en petit |

Les transparences ont aussi leur jeton, nommé pour ce qu'il fait :

| Jeton | Valeur | Usage |
|---|---|---|
| `textBright` | blanc 80 % | Horloge du replay, consigne du scanner |
| `textSoft` | blanc 60 % | Consignes, paragraphes secondaires |
| `textMuted` | blanc 40 % | Jeux des sets passés, point entre deux liens |
| `faint` | blanc 25 % | Ce qui n'est pas encore atteint (étape, piste de la barre de lecture), séparateur fin |
| `border` · `borderField` · `borderStrong` | blanc 30 · 35 · 90 % | Contours des choix, des champs, du bouton secondaire |
| `borderFaint` | blanc 18 % | Contour d'une icône, d'un bouton discret, d'une option de décision |
| `borderSoft` | blanc 12 % | Boutons ronds sur l'image, pastille d'une option, phrase de session |
| `borderSubtle` | blanc 10 % | Outils du rail, pastille d'état, filet de la lecture assistée |
| `divider` | blanc 8 % | Contour d'une carte, filet entre deux lignes |
| `overlay` | noir 70 % | Boutons et notes posés sur l'image de la caméra |
| `accentBorder` | citron 35 % | Contour de la lecture assistée sur la vidéo |

Quelques valeurs restent propres à un seul endroit (le contour des + et −, les fonds de la lecture assistée, la pastille d'un coin à calibrer) : un jeton viendra quand une deuxième vue les partagera.

**Une seule action en citron par écran.** Contrastes :

| Paire | Ratio | Règle |
|---|---|---|
| Blanc sur noir | 19,8 | Score, texte principal |
| Citron sur noir | 16,0 | Accent |
| Noir sur citron | 16,0 | Boutons d'action |
| Fumée sur noir | 6,0 | Textes secondaires |
| Citron sur blanc | 1,2 | **Interdit** |

### 7.2 Typographie
**Outfit** (Google Fonts), embarquée par le plugin `expo-font`, chiffres tabulaires.
- Score : Regular 200 (le design system dit Thin 130 à 200, l'écran de match utilise Regular).
- Titre d'écran : Light 28 à 40. Bouton : Medium 18 à 20 (VAR en SemiBold). Corps : Light 16 à 18.
- Section : Medium 13, capitales, interlettrage 1,3. Les petites légendes vont jusqu'à 11.

Les styles de texte (`type` dans `theme.ts`) :

| Style | Police | Usage |
|---|---|---|
| `score` | Regular 200 | Les points |
| `title` | Light 32 | Titre d'écran |
| `button` | Medium 20 | Bouton |
| `body` | Light 16 | Corps, valeur d'une ligne de réglage |
| `section` | Medium 13, capitales, 1,3 | Nom d'un groupe, d'une section |
| `label` | Medium 11, capitales, 1,32 | Petite section sur la vidéo ou dans un panneau (« Point contesté ») |
| `row` | Regular 16 | Nom d'une ligne de carte |
| `hint` | Light 14, interligne 21 | Consigne sous un champ ou un groupe |
| `small` | Regular 13 | Texte d'une pastille, lien |
| `detail` | Light 13 | Nom d'un chiffre, état, date |
| `caption` | Light 12 | Joueurs sous un nom, nom d'un set, note |

### 7.3 Espacement et formes
- Grille de 8 · 16 · 24, avec ses moitiés : `space` = `xs` 4 · `s` 8 · `sm` 12 · `m` 16 · `l` 24 · `xl` 32 · `xxl` 48.
- Coins arrondis : `radius` 12 (16, `radiusCard`, pour une carte de plusieurs lignes), `radiusPill` 10 (pastilles sur l'image : état, « Calibrer », outils du replay), `radiusSmall` 8 (+ et −, initiale d'une option).
- Contours fins de 1,5 pt (`borderWidth`), filets et bords de carte de 1 pt (`hairline`), aucune ombre.
- Marge des panneaux posés sur le match (Infos, Ajouter un téléphone) : `overlayMargin` 36, après la zone sûre.
- Opacités (`opacity`) : `soft` 0,6 (une ligne ou un choix sous le doigt), `dim` 0,4 (un bouton sous le doigt ou inutilisable), `faint` 0,3 (un petit contrôle inutilisable : + et −, flèches du replay).
- Cibles **64 pt minimum** (`touch`, 80 pour un bouton de match, `touchMatch`). Un bouton dessiné plus petit garde sa taille et agrandit sa zone de toucher (`hitSlop`) ; comme une zone ne déborde jamais de son parent, la ligne qui le porte s'agrandit d'autant, avec une marge négative qui ne déplace rien. Les + et − (30 pt) se touchent sur 80 × 64 pt : la zone s'étend vers l'extérieur et vers le bas, jamais sur l'autre bouton ni vers la pastille d'état au-dessus. Quitter, Pause et VAR restent dessinés à 60 pt (le score a besoin de la hauteur) et se touchent sur 80 pt.

### 7.4 Logo et icônes
- `assets/logo/` : `lineo-full` (le nom, son o est la balle citron) et `lineo-symbol` (la balle seule, l'icône d'app). Toujours sur fond sombre, jamais recomposé ni recoloré.
- `assets/icons/` : les icônes du design system, 24 pt, trait 2 pt, inspirées de Lucide ; leur blanc est `currentColor`. Hors Figma : `minus` (score), `bot` (dev).
- `assets/images/` : l'icône d'app et le splash, aux noms par défaut d'Expo.

### 7.5 Composants
Partagés (`shared/ui`) : `Button` (primary, secondary, var, ghost), `Chip`, `TextField`, `Toggle`, `IconButton` (tool, plain, overlay, toujours touché sur 64 pt), `ScreenHeader` (retour à gauche, fermer à droite), `ScreenTitle`, `SectionLabel` (le nom d'une section en capitales, `tone` citron ou fumée, `small` sur la vidéo), `Card` (des lignes sur une carte sombre ; `large` pour l'accueil et le premier lancement), `StatusDot`, `ServeDot`, `Logo`, `Icon`, `Fade`, `MessageScreen`, `QrCode`, `ZoomableView`. Par écran : `ScoreDisplay`, `StatusPill`, `MatchInfo`, `MatchControls`, `MatchEndScreen`, `PendingBanner`, `ClipPlayer` (`Seekbar`, `PlayerControls`, `PlayerTools`, `PlayerTopBar`), `DecisionPanel`, `AssistedReading`, `BallTrackOverlay`.

## 8. Interactions et retours

| Moment | Retour |
|---|---|
| Point compté | Vibration légère sur tous les téléphones, sans bip (le micro est à la voix) |
| Point proposé par l'autre | Bandeau + double vibration |
| VAR | Double vibration, ouverture simultanée du replay |
| Annonce vocale reconnue | Bip + score animé (fondu 200 ms) |
| Erreur (lien perdu) | Vibration longue, texte explicatif, jamais de son |

- Animations courtes (≤ 250 ms), désactivées si l'utilisateur a réduit les animations dans les réglages. Toutes les durées sont dans `shared/ui/motion.ts` : `fast` 150 (un appui), `base` 220 (ce qui entre ou sort, le zoom qui revient), `stagger` 60, `score` 200 (un nouveau chiffre), `chrome` 200 (les contrôles du replay qui s'effacent), `grow` 250 (l'image qui passe en plein écran pour calibrer).
- Aucune action destructrice sans confirmation (annuler un point, terminer le match).
- Pas de geste caché pour une action de match, sauf l'appui long « annuler », doublé d'un bouton dans un menu.

## 9. Ton et vocabulaire

- Français simple, phrases courtes, vouvoiement neutre dans les consignes.
- On dit « point contesté », jamais « faute » ou « triche ». On dit « estimation », jamais « verdict ».
- Termes de tennis officiels : égalité, avantage, jeu, tie-break, jeu décisif accepté en synonyme.

## 10. Accessibilité
- Contrastes ci-dessus, tailles de texte dynamiques respectées hors écran de score.
- Libellés d'accessibilité sur tous les boutons (VoiceOver, TalkBack).
- L'information n'est jamais portée par la couleur seule (serveur = pastille + position, rebond = losange + texte).
