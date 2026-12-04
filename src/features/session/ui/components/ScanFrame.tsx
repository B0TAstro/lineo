import { StyleSheet, Text, View } from 'react-native';
import { Camera } from 'react-native-vision-camera';

import { Icon } from '@/shared/ui/Icon';
import { colors, hairline, radiusCard, type } from '@/shared/ui/theme';

import ScanCorner from '../../../../../assets/images/scan-corner.svg';
import type { useQrJoin } from '../../useQrJoin';

/** The same lemon corner, turned for each corner of the viewfinder (Figma) */
const CORNERS = [
  { rotate: '0deg', place: { top: 39, left: 47 } },
  { rotate: '90deg', place: { top: 39, right: 47 } },
  { rotate: '180deg', place: { bottom: 39, right: 47 } },
  { rotate: '270deg', place: { bottom: 39, left: 47 } },
] as const;

/** The viewfinder for the host's QR code: the back camera once allowed, its lemon corners */
export function ScanFrame({
  hasPermission,
  scanner,
}: {
  hasPermission: boolean;
  scanner: ReturnType<typeof useQrJoin>['scanner'];
}) {
  return (
    <View style={styles.scanner}>
      {hasPermission ? (
        <Camera
          style={StyleSheet.absoluteFill}
          device="back"
          isActive
          outputs={[scanner]}
          resizeMode="cover"
        />
      ) : (
        <View style={styles.placeholder}>
          <Icon name="qr" size={36} color={colors.textSoft} />
          <Text style={styles.aim}>Visez le QR code du téléphone hôte</Text>
        </View>
      )}
      {CORNERS.map((corner) => (
        <View key={corner.rotate} style={[styles.corner, corner.place]}>
          <ScanCorner style={{ transform: [{ rotate: corner.rotate }] }} />
        </View>
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  scanner: {
    height: 320,
    borderRadius: radiusCard,
    borderWidth: hairline,
    borderColor: colors.divider,
    backgroundColor: colors.card,
    overflow: 'hidden',
  },
  placeholder: { flex: 1, alignItems: 'center', justifyContent: 'center', gap: 22 },
  aim: { ...type.body, color: colors.textBright },
  corner: { position: 'absolute' },
});
