import { useEffect, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';

import { colors, fonts, radiusSmall, space } from '@/shared/ui/theme';

/** How often the measured fps is read while the panel is open */
const FPS_REFRESH_MS = 500;

/** Top left of the camera image: recording or paused, and the frames per second measured */
export function RecBadge({ recording, readFps }: { recording: boolean; readFps: () => number }) {
  return (
    <View style={styles.badge}>
      <View style={[styles.recDot, !recording && styles.recOff]} />
      <Text style={styles.badgeText}>
        {recording ? 'REC' : 'PAUSE'} · <MeasuredFps read={readFps} /> i/s
      </Text>
    </View>
  );
}

/** The real fps, read twice a second only while it is on screen: nothing else re-renders for it */
function MeasuredFps({ read }: { read: () => number }) {
  const [fps, setFps] = useState(read);
  useEffect(() => {
    const id = setInterval(() => setFps(Math.round(read())), FPS_REFRESH_MS);
    return () => clearInterval(id);
  }, [read]);
  return <>{fps.toFixed(0)}</>;
}

const styles = StyleSheet.create({
  badge: {
    position: 'absolute',
    top: 16,
    left: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: radiusSmall,
    backgroundColor: colors.overlay,
  },
  recDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.danger },
  recOff: { backgroundColor: colors.textDim },
  badgeText: { fontFamily: fonts.medium, fontSize: 13, letterSpacing: 0.78, color: colors.text },
});
