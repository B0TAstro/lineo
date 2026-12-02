/**
 * How hot the phone runs, as the system says: `nominal` and `fair` are normal, `serious` means
 * the system already slows the phone down, `critical` that it is about to stop things itself
 */
export type ThermalLevel = 'nominal' | 'fair' | 'serious' | 'critical';

/** What the match needs to know of the phone itself */
export type Health = {
  thermal: ThermalLevel;
  /** 0 to 1; undefined when the phone does not say */
  battery: number | undefined;
  charging: boolean;
};

/** Under this, the players are told to plug the phone in (design §6) */
const LOW_BATTERY = 0.15;

/** Hot enough to film at 30 frames per second from the next point: the system is slowing down */
export const isHot = ({ thermal }: Health) => thermal === 'serious' || thermal === 'critical';

/** The warning to show over the score, if any: heat first, it changes how the match is filmed */
export function healthWarning(health: Health): string | undefined {
  if (isHot(health)) return 'Le téléphone chauffe : qualité réduite';
  const { battery, charging } = health;
  if (battery !== undefined && battery >= 0 && battery < LOW_BATTERY && !charging) {
    return `Batterie faible (${Math.round(battery * 100)} %) : branchez le téléphone`;
  }
  return undefined;
}
