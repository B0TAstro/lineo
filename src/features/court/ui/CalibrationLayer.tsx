import type { ReactNode } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { GestureDetector } from 'react-native-gesture-handler';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { IconButton } from '@/shared/ui/IconButton';
import { SectionLabel } from '@/shared/ui/SectionLabel';
import { colors, fonts, hairline, radiusPill, space, touch, type } from '@/shared/ui/theme';

import { useCornerPlacement } from '../useCornerPlacement';
import { CornersDrawing } from './components/CornersDrawing';
import { Loupe } from './components/Loupe';
import { Pill, PILL } from './components/Pill';
import type { Calibration } from '../logic/courtGeometry';

const POINT = 26;

/**
 * Placing the court, full screen over the live camera image (design: Match · Calibrer). The image
 * shows whole (`contain`), as the recorded clip, so a point here is a point of the clip.
 * - Touch a corner to place a point (4, any order); touch a point and slide to move it. Holding
 *   it brings up a loupe beside it, with the live image magnified, to put it on the line.
 * - From the 4th point, the court's lines show where they would be.
 * - ✕ leaves without changing anything; « Annuler » takes the last point back; « Pivoter » turns
 *   the court a quarter (its symmetry cannot be told from the image); « Valider » keeps it. These
 *   two only show once the 4 points are down: a corner may lie right under them.
 *
 * `live`: the live image for the loupe (the camera draws into it while `onMagnify(true)`).
 */
export function CalibrationLayer({
  initial,
  live,
  onMagnify,
  onValidate,
  onCancel,
}: {
  initial: Calibration | undefined;
  live: ReactNode;
  onMagnify: (on: boolean) => void;
  onValidate: (calibration: Calibration) => void;
  onCancel: () => void;
}) {
  const insets = useSafeAreaInsets();
  const {
    view,
    setView,
    picture,
    points,
    active,
    loupe,
    calibration,
    geometry,
    gesture,
    undo,
    rotate,
  } = useCornerPlacement(initial, onMagnify);

  const shown = points.map(picture.toView);
  const activePoint = active !== undefined ? shown[active] : undefined;

  return (
    <View style={StyleSheet.absoluteFill}>
      <GestureDetector gesture={gesture}>
        <View style={StyleSheet.absoluteFill} onLayout={(e) => setView(e.nativeEvent.layout)}>
          <CornersDrawing
            points={shown}
            calibration={calibration}
            geometry={geometry}
            toView={picture.toView}
          />
          {shown.map((p, i) => (
            <View
              key={i}
              pointerEvents="none"
              style={[
                styles.point,
                i === active && styles.pointActive,
                { left: p.x - POINT / 2, top: p.y - POINT / 2 },
              ]}
            >
              <View style={styles.pointDot} />
            </View>
          ))}
        </View>
      </GestureDetector>

      {loupe && activePoint && (
        <Loupe
          point={activePoint}
          view={view}
          picture={picture}
          live={live}
          points={points}
          geometry={geometry}
        />
      )}

      <View
        pointerEvents="box-none"
        style={[styles.top, { paddingTop: insets.top + 12, paddingLeft: insets.left + 16 }]}
      >
        <IconButton icon="close" label="Fermer le calibrage" variant="overlay" onPress={onCancel} />
      </View>
      <View pointerEvents="none" style={[styles.instructionRow, { top: insets.top + 18 }]}>
        <View style={styles.instruction}>
          <SectionLabel tone="accent" small>
            Calibrage manuel
          </SectionLabel>
          <View style={styles.divider} />
          <Text style={styles.instructionText}>
            {points.length < 4
              ? 'Touchez les 4 coins du court'
              : 'Glissez chaque coin sur l’angle des lignes'}
          </Text>
          <Text style={styles.count}>{points.length} / 4</Text>
        </View>
      </View>

      <View
        pointerEvents="box-none"
        style={[
          styles.bottom,
          {
            paddingBottom: insets.bottom + 16,
            paddingLeft: insets.left + 16,
            paddingRight: insets.right + 16,
          },
        ]}
      >
        {points.length > 0 ? <Pill icon="rewind" label="Annuler" onPress={undo} /> : <View />}
        {/* Only once the 4 points are down: before, a corner may lie right under these buttons */}
        {calibration && (
          <View style={styles.actions}>
            <Pill label="Pivoter" onPress={rotate} />
            <Pill
              icon="check"
              label="Valider"
              primary
              disabled={!geometry}
              onPress={() => onValidate(calibration)}
            />
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  point: {
    position: 'absolute',
    width: POINT,
    height: POINT,
    borderRadius: POINT / 2,
    borderWidth: 2,
    borderColor: colors.text,
    backgroundColor: 'rgba(212,245,60,0.45)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  pointActive: { backgroundColor: colors.accent },
  pointDot: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.text },
  top: { position: 'absolute', top: 0, left: 0 },
  instructionRow: { position: 'absolute', left: 0, right: 0, alignItems: 'center' },
  instruction: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 14,
    paddingVertical: space.s,
    borderRadius: radiusPill,
    backgroundColor: colors.overlay,
  },
  divider: { width: hairline, height: 14, backgroundColor: colors.faint },
  instructionText: { ...type.small, color: colors.text },
  count: { fontFamily: fonts.medium, fontSize: 13, color: colors.accent },
  bottom: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    // Room above the pills for their touch zone: a zone is only reached inside its parent
    paddingTop: (touch - PILL) / 2,
  },
  actions: {
    flexDirection: 'row',
    gap: space.s,
    paddingVertical: (touch - PILL) / 2,
    marginVertical: -(touch - PILL) / 2,
  },
});
