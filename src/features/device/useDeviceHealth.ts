import { useEffect, useState, useSyncExternalStore } from 'react';

import { DeviceHealth } from './DeviceHealth';
import type { Health } from './logic/health';
import { readBattery } from './native/battery';
import { readThermal } from './native/thermal';

/** The phone's heat and battery, read while the screen that uses it is on */
export function useDeviceHealth(): Health {
  const [health] = useState(() => new DeviceHealth({ readThermal, readBattery }));
  useEffect(() => {
    health.start();
    return health.stop;
  }, [health]);
  return useSyncExternalStore(health.store.subscribe, health.store.get);
}
