import { StyleSheet, View, type ViewProps } from 'react-native';

import { IconButton } from './IconButton';
import { space } from './theme';

type Action = { label?: string; onPress: () => void };

/** The top of a screen: back on the left, close on the right (alone, on the left) */
export function ScreenHeader({
  back,
  close,
  ...props
}: Omit<ViewProps, 'style' | 'children'> & { back?: Action; close?: Action }) {
  return (
    <View {...props} style={styles.header}>
      {back && (
        <IconButton
          icon="back"
          label={back.label ?? 'Retour'}
          variant="plain"
          onPress={back.onPress}
        />
      )}
      {close && (
        <IconButton
          icon="close"
          label={close.label ?? 'Fermer'}
          variant="plain"
          onPress={close.onPress}
        />
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  header: { flexDirection: 'row', justifyContent: 'space-between', paddingHorizontal: space.sm },
});
