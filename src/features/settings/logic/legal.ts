/** A text the settings link to: a title, when it was last changed, and its sections */
export type LegalText = {
  title: string;
  updated: string;
  sections: { heading: string; paragraphs: string[] }[];
};

export type LegalTextId = 'terms' | 'privacy';

/**
 * The terms of use and the privacy policy, as the app shows them. They only say what the code
 * does: if what is filmed, kept or sent changes, these change with it
 */
export const LEGAL: Record<LegalTextId, LegalText> = {
  terms: {
    title: 'Conditions d’utilisation',
    updated: 'Mise à jour le 2 décembre 2026',
    sections: [
      {
        heading: 'Ce que fait Lineo',
        paragraphs: [
          'Lineo aide les joueurs d’un match de tennis amateur sans arbitre : les téléphones de la session filment le match point par point, affichent le même score et permettent de revoir un point contesté.',
          'Lineo montre ce qui s’est passé, il ne tranche jamais. La lecture assistée (rebond, distance à la ligne, probabilité d’être dehors) est une estimation avec sa marge d’erreur, pas une décision. Ce sont les joueurs qui décident.',
        ],
      },
      {
        heading: 'L’accord des joueurs',
        paragraphs: [
          'Avant de filmer, assurez-vous que toutes les personnes filmées sont d’accord : les joueurs, et toute personne qui passerait dans le champ de la caméra.',
          'Pour filmer un mineur, l’accord d’un parent ou d’un responsable légal est nécessaire.',
          'Ne filmez pas de personnes en dehors du match, et ne vous servez pas de l’app pour filmer à leur insu.',
        ],
      },
      {
        heading: 'Les limites de l’app',
        paragraphs: [
          'Le score, la reconnaissance de la voix, le suivi de la balle et la détection du court peuvent se tromper : vent, lumière, distance, téléphone mal placé. Le score se corrige à la main à tout moment, et le replay reste toujours disponible.',
          'Lineo est fourni tel quel, sans garantie. Son éditeur n’est pas responsable des décisions prises par les joueurs, ni de l’issue d’un match.',
        ],
      },
      {
        heading: 'Votre téléphone',
        paragraphs: [
          'Filmer pendant une heure fait chauffer le téléphone et consomme la batterie. Lineo réduit la qualité quand le téléphone chauffe et prévient quand la batterie est faible. Posez le téléphone de façon stable, à l’abri des balles.',
        ],
      },
      {
        heading: 'Modifications',
        paragraphs: [
          'Ces conditions peuvent changer avec une nouvelle version de l’app. La date de mise à jour est indiquée en haut de cette page.',
        ],
      },
    ],
  },
  privacy: {
    title: 'Politique de confidentialité',
    updated: 'Mise à jour le 2 décembre 2026',
    sections: [
      {
        heading: 'En bref',
        paragraphs: [
          'Lineo n’a ni compte, ni serveur, ni publicité, ni mesure d’audience. Les vidéos restent sur le téléphone qui les a filmées et sont supprimées à la fin du match. Son éditeur ne reçoit aucune donnée.',
        ],
      },
      {
        heading: 'Les vidéos et le son',
        paragraphs: [
          'Chaque téléphone filme le match, avec le son si le micro est autorisé. Il ne garde que le point en cours et les derniers points (1 à 3, selon les Paramètres) : un point plus ancien est supprimé dès qu’il sort de cette fenêtre.',
          'Les vidéos sont lues sur le téléphone lui-même, pour le replay et la lecture assistée. Elles ne sont jamais envoyées : ni aux autres téléphones de la session, ni sur internet.',
          'Toutes les vidéos sont supprimées à la fin du match, et au lancement suivant de l’app si elle s’est fermée pendant un match.',
        ],
      },
      {
        heading: 'La voix',
        paragraphs: [
          'Le micro sert à entendre l’annonce du score. La reconnaissance se fait sur le téléphone, sans connexion : rien de ce qui est dit n’est enregistré à part la vidéo, ni envoyé.',
        ],
      },
      {
        heading: 'Les prénoms et le score',
        paragraphs: [
          'Saisissez des prénoms ou des initiales seulement. Ils servent à afficher le score et ne sont pas enregistrés après le match.',
          'Pendant la session, les prénoms et le score passent d’un téléphone à l’autre en Bluetooth ou par le Wi-Fi local, chiffrés : seuls les téléphones qui ont scanné le QR code ou tapé la phrase de session peuvent les lire. Rien ne passe par internet.',
        ],
      },
      {
        heading: 'Ce que l’app garde',
        paragraphs: [
          'Un seul fichier reste entre deux lancements : vos réglages (cadence, points gardés, voix, lecture assistée) et votre accord à l’écran de premier lancement. Il ne contient ni vidéo, ni prénom. Il disparaît quand vous supprimez l’app.',
        ],
      },
      {
        heading: 'Les autorisations',
        paragraphs: [
          'Caméra : filmer le match. Micro : le son des vidéos et l’annonce du score. Bluetooth et réseau local : relier les téléphones de la session. Chacune peut être refusée ou retirée dans les Réglages du téléphone ; sans caméra, l’app ne peut pas filmer, sans micro les vidéos sont muettes et le score se compte à la main.',
        ],
      },
      {
        heading: 'Vos droits',
        paragraphs: [
          'Comme aucune donnée ne quitte les téléphones de la session, il n’y a rien à consulter ni à effacer chez l’éditeur. Pour tout effacer sur un téléphone : terminez le match, ou supprimez l’app.',
        ],
      },
    ],
  },
};
