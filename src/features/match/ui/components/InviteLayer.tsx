import { StyleSheet } from 'react-native';
import Animated from 'react-native-reanimated';

import { InviteOverlay, type MatchSession } from '@/features/session';
import { fadeIn, fadeOut } from '@/shared/ui/motion';
import type { LinkState } from '@/shared/ui/StatusDot';

/** The host's QR code over the match, faded in and out: another phone joins with it */
export function InviteLayer({
  session,
  link,
  onClose,
}: {
  session: MatchSession;
  link: LinkState;
  onClose: () => void;
}) {
  return (
    <Animated.View entering={fadeIn} exiting={fadeOut} style={StyleSheet.absoluteFill}>
      <InviteOverlay
        sessionId={session.sessionId}
        sessionKey={session.key}
        wifi={session.role === 'host' ? session.wifi : []}
        phrase={session.role === 'host' ? session.phrase : undefined}
        phones={session.role === 'host' ? session.guests + 1 : 1}
        link={link}
        onClose={onClose}
      />
    </Animated.View>
  );
}
