import type { ComponentProps } from 'react';
import { StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';

import { ReplayScreen } from '@/features/replay';
import type { Settings } from '@/features/settings';
import { fadeIn, fadeOut } from '@/shared/ui/motion';

type ReplayProps = ComponentProps<typeof ReplayScreen>;

/** The replay fades in over the score on every phone, and fades out back to it */
export function ReplayLayer({
  settings,
  ...replay
}: {
  /** As read when the match started */
  settings: Pick<Settings, 'assistedReading' | 'tracking' | 'replayStart'>;
} & Omit<ReplayProps, 'assistedReading' | 'trackingShowsCourt' | 'replayStart'>) {
  return (
    <Animated.View entering={fadeIn} exiting={fadeOut} style={StyleSheet.absoluteFill}>
      <ReplayScreen
        {...replay}
        assistedReading={settings.assistedReading}
        trackingShowsCourt={settings.tracking === 'ball-court'}
        replayStart={settings.replayStart}
      />
    </Animated.View>
  );
}
