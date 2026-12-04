import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { resize } from '@/shared/ui/motion';
import { colors, space } from '@/shared/ui/theme';

/**
 * Where we are: the current step is a lemon bar, the steps done are brighter than the ones to come.
 * The bar stretches to the next step instead of jumping
 */
export function Steps({ count, current }: { count: number; current: number }) {
  return (
    <View style={styles.steps}>
      {Array.from({ length: count }, (_, i) => (
        <Animated.View
          key={i}
          layout={resize}
          style={[styles.dot, i < current && styles.dotDone, i === current && styles.dotCurrent]}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  steps: { flexDirection: 'row', justifyContent: 'center', gap: space.s },
  dot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.faint },
  dotDone: { backgroundColor: colors.textSoft },
  dotCurrent: { width: 20, backgroundColor: colors.accent },
});
