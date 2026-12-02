import { requireNativeModule } from 'expo';

/**
 * How hot the phone runs, as the system says: `nominal` and `fair` are normal, `serious` means
 * the system already slows the phone down, `critical` that it is about to stop things itself
 */
export type ThermalLevel = 'nominal' | 'fair' | 'serious' | 'critical';

type ThermalStateModule = {
  /** Read now: the system updates it on its own, it costs nothing to ask */
  level(): ThermalLevel;
};

export default requireNativeModule<ThermalStateModule>('ThermalState');
