import ThermalStateModule from '../../../../modules/thermal-state';
import type { ThermalLevel } from '../logic/health';

/** The phone's heat as the system says (local module `thermal-state`); `nominal` if it cannot tell */
export function readThermal(): ThermalLevel {
  try {
    return ThermalStateModule.level();
  } catch {
    return 'nominal';
  }
}
