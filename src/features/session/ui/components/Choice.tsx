import { StyleSheet, View } from 'react-native';

import { Chip } from '@/shared/ui/Chip';
import { space } from '@/shared/ui/theme';

/** A row of chips, one of them selected */
export function Choice<T extends string | boolean>({
  options,
  value,
  onChange,
}: {
  options: { value: T; label: string }[];
  value: T;
  onChange: (value: T) => void;
}) {
  // Three choices in a row: tighter, smaller text (Figma)
  const compact = options.length > 2;
  return (
    <View style={[styles.choice, compact && styles.choiceCompact]}>
      {options.map((option) => (
        <Chip
          key={String(option.value)}
          label={option.label}
          selected={option.value === value}
          compact={compact}
          onPress={() => onChange(option.value)}
        />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  choice: { flexDirection: 'row', gap: space.sm },
  choiceCompact: { gap: space.s },
});
