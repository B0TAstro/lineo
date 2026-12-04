import { memo } from 'react';
import { StyleSheet, View } from 'react-native';

import type { MatchEvent, MatchView } from '@/features/session';
import { Button } from '@/shared/ui/Button';
import { space, touchMatch } from '@/shared/ui/theme';

/**
 * Drawn 60 pt high (the score above needs the room on a short landscape screen), touched 80 pt high
 * as a match button: the bar's box grows by the difference, above and below, without moving it
 */
const HEIGHT = 60;
const REACH = (touchMatch - HEIGHT) / 2;
const SLOP = { top: REACH, bottom: REACH };

/**
 * The bar under the score: Quitter, Pause and VAR. The points themselves are the + and − next to
 * the names
 */
export const MatchControls = memo(function MatchControls({
  view,
  opening,
  dispatch,
  onLeave,
  paused,
  onTogglePause,
}: {
  view: MatchView;
  /** When VAR pressed, the clips are still being written */
  opening: boolean;
  dispatch: (event: MatchEvent) => void;
  onLeave: () => void;
  /** The match is paused on this phone: no recording, no voice, the clock stopped */
  paused: boolean;
  onTogglePause: () => void;
}) {
  return (
    <View style={styles.bar}>
      <Button
        label="Quitter"
        icon="exit"
        variant="ghost"
        onPress={onLeave}
        hitSlop={SLOP}
        style={styles.small}
      />
      <Button
        label={paused ? 'Reprendre' : 'Pause'}
        icon={paused ? 'play' : 'pause'}
        variant="ghost"
        onPress={onTogglePause}
        hitSlop={SLOP}
        style={styles.small}
      />
      <Button
        label={opening ? '…' : 'VAR'}
        icon="rewind"
        variant="var"
        onPress={() => dispatch({ type: 'var-opened' })}
        disabled={view.varOpen}
        hitSlop={SLOP}
        style={styles.var}
      />
    </View>
  );
});

const styles = StyleSheet.create({
  // A touch zone is only reached inside its parent: the bar holds the zones of its buttons
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.sm,
    paddingVertical: REACH,
    marginVertical: -REACH,
  },
  small: { width: 170, minHeight: HEIGHT },
  var: { flex: 1, minHeight: HEIGHT },
});
