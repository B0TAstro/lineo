import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';

import { fadeIn, fadeOut } from '@/shared/ui/motion';
import { colors, fonts, radius, space } from '@/shared/ui/theme';

/** A short note in the middle of the camera image, which fades in and out */
export function ImageNote({ children }: { children: ReactNode }) {
  return (
    <View pointerEvents="none" style={styles.noteRow}>
      <Animated.View entering={fadeIn} exiting={fadeOut} style={styles.note}>
        <Text style={styles.noteText}>{children}</Text>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  noteRow: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    padding: space.l,
  },
  note: {
    paddingHorizontal: space.m,
    paddingVertical: space.sm,
    borderRadius: radius,
    backgroundColor: colors.overlay,
  },
  noteText: {
    fontFamily: fonts.medium,
    fontSize: 15,
    lineHeight: 21,
    color: colors.text,
    textAlign: 'center',
  },
});
