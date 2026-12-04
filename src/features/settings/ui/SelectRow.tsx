import { useState } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';

import { Icon } from '@/shared/ui/Icon';
import { colors, fonts, hairline, opacity, space, type } from '@/shared/ui/theme';

/** One choice */
export type SelectOption<T> = { value: T; label: string };

/**
 * A line of a settings card that opens in place on its choices, the current one checked. Picking
 * one closes it
 */
export function SelectRow<T extends string | number>({
  label,
  value,
  options,
  onChange,
  last,
}: {
  label: string;
  value: T;
  options: readonly SelectOption<T>[];
  onChange: (value: T) => void;
  last?: boolean;
}) {
  const [open, setOpen] = useState(false);
  const current = options.find((option) => option.value === value);

  return (
    <View style={!last && styles.line}>
      <Pressable
        onPress={() => setOpen(!open)}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        style={({ pressed }) => [styles.row, pressed && styles.pressed]}
      >
        <Text style={styles.label}>{label}</Text>
        <Text style={styles.value}>{current?.label}</Text>
        <View style={open && styles.chevronOpen}>
          <Icon name="chevronRight" />
        </View>
      </Pressable>
      {open && (
        <View style={styles.options}>
          {options.map((option) => {
            const selected = option.value === value;
            return (
              <Pressable
                key={option.value}
                onPress={() => {
                  onChange(option.value);
                  setOpen(false);
                }}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                style={({ pressed }) => [styles.option, pressed && styles.pressed]}
              >
                <Text style={[styles.optionLabel, selected && styles.optionSelected]}>
                  {option.label}
                </Text>
                {selected && <Icon name="check" size={20} color={colors.accent} />}
              </Pressable>
            );
          })}
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  line: { borderBottomWidth: hairline, borderBottomColor: colors.divider },
  row: { height: 56, flexDirection: 'row', alignItems: 'center', gap: space.sm },
  pressed: { opacity: opacity.soft },
  label: { flex: 1, ...type.row, color: colors.text },
  value: { ...type.body, color: colors.textDim },
  chevronOpen: { transform: [{ rotate: '90deg' }] },
  options: { paddingBottom: space.s },
  option: {
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingLeft: space.sm,
  },
  optionLabel: { ...type.body, color: colors.textSoft },
  optionSelected: { fontFamily: fonts.regular, color: colors.text },
});
