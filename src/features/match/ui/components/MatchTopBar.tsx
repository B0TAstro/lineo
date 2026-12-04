import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';

import type { LinkSummary } from '@/features/session';
import { IconButton } from '@/shared/ui/IconButton';
import { dropIn, dropOut } from '@/shared/ui/motion';
import { colors, fonts, space } from '@/shared/ui/theme';

import { StatusPill } from './StatusPill';

/** Above the score, on the right: the phone's warning (heat, battery), the status pill, settings */
export function MatchTopBar({
  heard,
  warning,
  recording,
  link,
  onSettings,
}: {
  /** Dev tools only: what the voice hears, before the rest */
  heard: ReactNode;
  warning: string | undefined;
  recording: boolean;
  link: LinkSummary;
  onSettings: () => void;
}) {
  return (
    <View style={styles.top}>
      {heard}
      {warning !== undefined && (
        <Animated.Text
          key={warning}
          entering={dropIn}
          exiting={dropOut}
          style={styles.warning}
          numberOfLines={1}
        >
          {warning}
        </Animated.Text>
      )}
      <StatusPill recording={recording} link={link} />
      {/* The match keeps the settings it started with: changes are for the next one */}
      <IconButton icon="settings" label="Paramètres" variant="plain" onPress={onSettings} />
    </View>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: space.s },
  warning: { fontFamily: fonts.medium, fontSize: 14, color: colors.warning },
});
