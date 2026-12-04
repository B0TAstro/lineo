import { memo, type ReactNode, useState } from 'react';
import { ScrollView, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { type CameraDevice, NativeFrameRendererView } from 'react-native-vision-camera';

import {
  type Calibration,
  CalibrationLayer,
  type CourtGeometry,
  CourtLinesOverlay,
} from '@/features/court';
import type { ClipStats, MatchCamera } from '@/features/recording';
import type { LinkSummary } from '@/features/session';
import type { VoiceStatus } from '@/features/voice';
import { IconButton } from '@/shared/ui/IconButton';
import { afterGrow, grow } from '@/shared/ui/motion';
import { SectionLabel } from '@/shared/ui/SectionLabel';
import type { LinkState } from '@/shared/ui/StatusDot';
import { colors, overlayMargin, radiusCard, space } from '@/shared/ui/theme';

import { CalibrateButton } from './CalibrateButton';
import { CameraFeed } from './CameraFeed';
import { ImageNote } from './ImageNote';
import { InfoFigure } from './InfoFigure';
import { LinkRow } from './LinkRow';
import { PreviewTools } from './PreviewTools';
import { RecBadge } from './RecBadge';
import { useBriefly } from '../../useBriefly';
import { useOnce } from '../../useOnce';

/** How long a note on the court (found, or not found yet) stays */
const NOTE_MS = 3000;

const VOICE: Record<VoiceStatus, { word: string; state: LinkState | undefined }> = {
  listening: { word: 'Activée', state: 'ok' },
  starting: { word: 'Chargement', state: 'unstable' },
  error: { word: 'Indisponible', state: 'lost' },
  off: { word: 'Coupée', state: undefined },
};

/**
 * The info panel over the score: the camera image (what the phone films), the links and the
 * recording figures. The camera lives here even when the panel is closed: it then shrinks to one
 * pixel but stays mounted, so closing the panel never stops the recording
 */
export const MatchInfo = memo(function MatchInfo({
  open,
  onClose,
  camera,
  device,
  cameraActive,
  recording,
  link,
  voiceStatus,
  voiceOn,
  onToggleVoice,
  stats,
  targetFps,
  savedPoints,
  court,
  liveTracking,
  previewOverlay,
  dev,
}: {
  open: boolean;
  onClose: () => void;
  camera: MatchCamera;
  device: CameraDevice;
  cameraActive: boolean;
  recording: boolean;
  link: LinkSummary;
  voiceStatus: VoiceStatus;
  voiceOn: boolean;
  onToggleVoice: () => void;
  stats: ClipStats;
  /** From the settings, read when the match started */
  targetFps: number;
  savedPoints: number;
  /** This phone's court calibration: « Calibrer » places it on the camera image */
  court: {
    calibration: Calibration | undefined;
    geometry: CourtGeometry | undefined;
    onValidate: (calibration: Calibration) => void;
    /** The court was looked for and not found: the player is told to place it by hand */
    autoFailed: boolean;
    /** The court the app found by itself, while it is the one in place: said once, to be checked */
    autoFound: Calibration | undefined;
  };
  /** Dev builds only: the replay's ball tracking, live on the camera image (off by default) */
  liveTracking?: { on: boolean; onToggle: () => void };
  /** Drawn over the camera image (dev: the live ball tracking) */
  previewOverlay?: ReactNode;
  /** Dev builds only: the live tracking's figures, under the configuration */
  dev?: ReactNode;
}) {
  const insets = useSafeAreaInsets();
  // Placing the court: the preview shows the whole picture (contain), as the recorded clip
  const [calibrating, setCalibrating] = useState(false);
  // Said each time the panel opens while the court is still not found, then it fades away
  const sayAutoFailed = useBriefly(open && court.autoFailed, NOTE_MS);
  // Said the first time the panel opens on a court found by itself: lines to check, not a verdict
  const sayAutoFound = useOnce(open ? court.autoFound : undefined, NOTE_MS);
  const voice = VOICE[voiceStatus];
  const pointMB = stats.savedCount > 0 ? stats.totalMB / (stats.savedCount + 1) : undefined;

  return (
    <View
      pointerEvents={open ? 'auto' : 'none'}
      style={
        open
          ? [
              styles.panel,
              { paddingLeft: insets.left + overlayMargin, paddingRight: insets.right + 28 },
            ]
          : styles.closed
      }
    >
      {open ? (
        <View style={styles.links}>
          <IconButton icon="close" label="Fermer" variant="plain" onPress={onClose} />
          <View style={styles.linkList}>
            <SectionLabel>Liaison</SectionLabel>
            <LinkRow icon="bluetooth" name="Bluetooth" {...link.bluetooth} />
            <LinkRow icon="wifi" name="Wi-Fi" {...link.wifi} />
            <LinkRow icon="mic" name="Voix" word={voice.word} state={voice.state} />
          </View>
        </View>
      ) : null}

      {/* Calibrating: the image grows to the full screen, the same Camera (never remounted, the
          recording goes on), then the calibration comes over it */}
      <Animated.View
        layout={grow}
        style={open && calibrating ? styles.imageFull : open ? styles.image : styles.imageClosed}
      >
        <CameraFeed
          camera={camera}
          device={device}
          active={cameraActive}
          targetFps={targetFps}
          whole={calibrating}
        />
        {open && calibrating ? (
          <Animated.View entering={afterGrow} style={StyleSheet.absoluteFill}>
            <CalibrationLayer
              initial={court.calibration}
              live={
                <NativeFrameRendererView
                  style={StyleSheet.absoluteFill}
                  renderer={camera.frameRenderer}
                />
              }
              onMagnify={camera.magnify}
              onCancel={() => setCalibrating(false)}
              onValidate={(calibration) => {
                court.onValidate(calibration);
                setCalibrating(false);
              }}
            />
          </Animated.View>
        ) : open ? (
          <>
            {court.geometry && <CourtLinesOverlay geometry={court.geometry} mode="cover" />}
            {previewOverlay}
            {sayAutoFailed && (
              <ImageNote>
                Court pas encore trouvé : il sera cherché à chaque point.{'\n'}Ou calibrez à la
                main.
              </ImageNote>
            )}
            {sayAutoFound && (
              <ImageNote>Court détecté.{'\n'}Vérifiez les lignes, ou recalibrez.</ImageNote>
            )}
            <RecBadge recording={recording} readFps={camera.readFps} />
            <CalibrateButton
              calibrated={court.calibration !== undefined}
              onPress={() => setCalibrating(true)}
            />
            <PreviewTools
              liveTracking={liveTracking}
              facing={camera.facing}
              onFlip={camera.flip}
              voiceOn={voiceOn}
              onToggleVoice={onToggleVoice}
            />
          </>
        ) : null}
      </Animated.View>

      {open ? (
        <ScrollView style={styles.config} contentContainerStyle={styles.configContent}>
          <SectionLabel>Configuration</SectionLabel>
          <InfoFigure label="Points en mémoire" value={`${stats.savedCount} / ${savedPoints}`} />
          <InfoFigure
            label="Taille d’un point"
            value={pointMB === undefined ? '—' : `≈ ${pointMB.toFixed(0)} Mo`}
          />
          <InfoFigure label="Stockage utilisé" value={`${stats.totalMB.toFixed(0)} Mo`} />
          <InfoFigure label="Cadence" value={`${camera.selectedFps ?? '—'} i/s`} />
          {dev}
        </ScrollView>
      ) : null}
    </View>
  );
});

const styles = StyleSheet.create({
  panel: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    flexDirection: 'row',
    gap: space.l,
    paddingVertical: space.m,
    backgroundColor: colors.bg,
  },
  // Closed: one pixel in a corner, so the camera keeps running behind the score
  closed: { position: 'absolute', top: 0, left: 0, width: 1, height: 1, overflow: 'hidden' },
  links: { width: 110 },
  linkList: { gap: 18, paddingLeft: space.sm, paddingTop: space.m },
  image: {
    flex: 1,
    borderRadius: radiusCard,
    overflow: 'hidden',
    backgroundColor: colors.card,
  },
  imageClosed: { width: 1, height: 1 },
  imageFull: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    zIndex: 1,
    backgroundColor: colors.bg,
  },
  config: { width: 130, flexGrow: 0 },
  configContent: { gap: 14, paddingTop: 10 },
});
