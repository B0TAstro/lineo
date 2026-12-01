import { BatteryState, getBatteryLevelAsync, getBatteryStateAsync } from 'expo-battery';

/** The battery's level (0 to 1, undefined if unknown) and whether it is charging */
export async function readBattery(): Promise<{ battery: number | undefined; charging: boolean }> {
  try {
    const [level, state] = await Promise.all([getBatteryLevelAsync(), getBatteryStateAsync()]);
    return {
      battery: level >= 0 ? level : undefined,
      charging: state === BatteryState.CHARGING || state === BatteryState.FULL,
    };
  } catch {
    return { battery: undefined, charging: false };
  }
}
