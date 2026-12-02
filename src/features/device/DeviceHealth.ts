import { Store } from '@/shared/lib/Store';

import type { Health, ThermalLevel } from './logic/health';

/** How often the heat and the battery are read: they change over minutes, not seconds */
const EVERY_MS = 15_000;

const START: Health = { thermal: 'nominal', battery: undefined, charging: false };

/** What it reads the phone with: the native readers, fakes in tests */
export type DeviceHealthDeps = {
  readThermal: () => ThermalLevel;
  readBattery: () => Promise<{ battery: number | undefined; charging: boolean }>;
};

/** The heat and the battery of the phone, read now and then while a match is on */
export class DeviceHealth {
  readonly store = new Store<Health>(START);
  private timer: ReturnType<typeof setInterval> | undefined;

  constructor(private readonly deps: DeviceHealthDeps) {}

  readonly start = () => {
    this.stop();
    void this.read();
    this.timer = setInterval(() => void this.read(), EVERY_MS);
  };

  readonly stop = () => {
    clearInterval(this.timer);
    this.timer = undefined;
  };

  private async read() {
    const thermal = this.deps.readThermal();
    const battery = await this.deps.readBattery();
    this.store.set({ thermal, ...battery });
  }
}
