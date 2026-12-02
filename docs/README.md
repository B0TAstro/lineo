# Documentation technique

La doc de Lineo, en français comme l'app (*the technical docs are written in French*). Chaque page a son schéma Mermaid, regénéré en image dans [`images/`](images) par `npm run docs:images`. Les illustrations des slides de présentation sont dans [`images/slides/`](images/slides) : elles ne se regénèrent pas, elles viennent de Figma.

## Commencer par

- [**Architecture**](architecture.md) : la vue d'ensemble. Les couches, une fiche par fonctionnalité, les modules natifs, le chemin d'un point et d'un VAR à travers le code, et les choix techniques avec ce qui a été écarté.

## Le match

| Page | Sujet |
|---|---|
| [Session](session.md) | Hôte et invités, journal d'événements, Bluetooth et Wi-Fi local, chiffrement |
| [Synchronisation](synchro.md) | Une annonce vocale, un + tapé et un VAR, d'un téléphone à tous |
| [Enregistrement](recording.md) | Un fichier vidéo par point, la mémoire de 3 points, la chauffe, la suppression des vidéos |

## La vision

| Page | Sujet |
|---|---|
| [Suivi de balle](tracking.md) | La balle trouvée et suivie dans le replay, sans modèle de vision |
| [Court détecté](court.md) | Le court trouvé dans l'image à partir de ses lignes peintes |
| [Rebond et lecture assistée](bounce.md) | Le rebond mesuré sur le court : distance à la ligne, marge d'erreur, probabilité d'être dehors |

## L'interface

| Page | Sujet |
|---|---|
| [Parcours](parcours.md) | Les écrans, du premier lancement à la fin du match |
| [Design](design.md) | Principes UX, chaque écran, le design system |

Les consignes de développement, les mesures et les constats à ne pas défaire sont dans [`CLAUDE.md`](../CLAUDE.md).
