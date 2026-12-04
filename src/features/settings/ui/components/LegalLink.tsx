import { Pressable, StyleSheet, Text } from 'react-native';

import { colors, type } from '@/shared/ui/theme';

/** The terms or the privacy policy, at the foot of the settings */
export function LegalLink({ label, onPress }: { label: string; onPress: () => void }) {
  return (
    <Pressable onPress={onPress} accessibilityRole="link" hitSlop={10}>
      {({ pressed }) => <Text style={[styles.link, pressed && styles.linkPressed]}>{label}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  link: {
    ...type.small,
    color: colors.textSoft,
    textDecorationLine: 'underline',
  },
  linkPressed: { color: colors.text },
});
