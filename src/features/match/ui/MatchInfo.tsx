import { memo, type ReactNode, useEffect, useMemo, useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import Animated, { FadeIn, FadeOut, LinearTransition } from 'react-native-reanimated';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import {
  Camera,
  type CameraDevice,
  type CameraSessionConfig,
  NativeFrameRendererView,
} from 'react-native-vision-camera';

import {
  type Calibration,
  CalibrationLayer,
  type CourtGeometry,
  CourtLinesOverlay,
} from '@/features/court';
import type { ClipStats, MatchCamera } from '@/features/recording';
import type { LinkSummary } from '@/features/session';
import type { VoiceStatus } from '@/features/voice';
import { Icon, type IconName } from '@/shared/ui/Icon';
import { IconButton } from '@/shared/ui/IconButton';
import { type LinkState, StatusDot } from '@/shared/ui/StatusDot';
import { colors, fonts, radiusCard, space, type } from '@/shared/ui/theme';

/** How long a note on the court (found, or not found yet) stays */
const NOTE_MS = 3000;
/** How often the measured fps is read while the panel is open */
const FPS_REFRESH_MS = 500;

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
  // New arrays would make the camera compare its configuration on every render
  const outputs = useMemo(
    () => [camera.videoOutput, camera.frameOutput],
    [camera.videoOutput, camera.frameOutput],
  );
  const constraints = useMemo(
    () => [{ fps: targetFps }, { resolutionBias: camera.videoOutput }],
    [targetFps, camera.videoOutput],
  );
  const pointMB = stats.savedCount > 0 ? stats.totalMB / (stats.savedCount + 1) : undefined;

  return (
    <View
      pointerEvents={open ? 'auto' : 'none'}
      style={
        open
          ? [styles.panel, { paddingLeft: insets.left + 36, paddingRight: insets.right + 28 }]
          : styles.closed
      }
    >
      {open ? (
        <View style={styles.links}>
          <IconButton icon="close" label="Fermer" variant="plain" onPress={onClose} />
          <View style={styles.linkList}>
            <Text style={styles.section}>Liaison</Text>
            <LinkRow icon="bluetooth" name="Bluetooth" {...link.bluetooth} />
            <LinkRow icon="wifi" name="Wi-Fi" {...link.wifi} />
            <LinkRow icon="mic" name="Voix" word={voice.word} state={voice.state} />
          </View>
        </View>
      ) : null}

      {/* Calibrating: the image grows to the full screen, the same Camera (never remounted, the
          recording goes on), then the calibration comes over it */}
      <Animated.View
        layout={LinearTransition.duration(250)}
        style={open && calibrating ? styles.imageFull : open ? styles.image : styles.imageClosed}
      >
        <Camera
          style={StyleSheet.absoluteFill}
          device={device}
          isActive={cameraActive}
          outputs={outputs}
          constraints={constraints}
          // The replay shows the court as it is: a mirrored clip would swap the lines
          mirrorMode="off"
          onStarted={() => camera.setRunning(true)}
          onStopped={() => camera.setRunning(false)}
          onSessionConfigSelected={(config: CameraSessionConfig) =>
            camera.setSelectedFps(config.selectedFPS)
          }
          resizeMode={calibrating ? 'contain' : 'cover'}
        />
        {open && calibrating ? (
          <Animated.View entering={FadeIn.delay(250)} style={StyleSheet.absoluteFill}>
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
              <Note>
                Court pas encore trouvé : il sera cherché à chaque point.{'\n'}Ou calibrez à la
                main.
              </Note>
            )}
            {sayAutoFound && <Note>Court détecté.{'\n'}Vérifiez les lignes, ou recalibrez.</Note>}
            <View style={[styles.badge, styles.badgeRec]}>
              <View style={[styles.recDot, !recording && styles.recOff]} />
              <Text style={styles.badgeText}>
                {recording ? 'REC' : 'PAUSE'} · <MeasuredFps read={camera.readFps} /> i/s
              </Text>
            </View>
            <Pressable
              onPress={() => setCalibrating(true)}
              accessibilityRole="button"
              style={({ pressed }) => [styles.calibrate, pressed && styles.pressed]}
            >
              <Icon name="calibrate" color={colors.onAccent} />
              <Text style={styles.calibrateText}>
                {court.calibration ? 'Recalibrer' : 'Calibrer'}
              </Text>
            </Pressable>
            <View style={styles.imageTools}>
              {liveTracking && (
                // Same look as the replay's tracking button: the sparkle, lemon when on
                <Pressable
                  onPress={liveTracking.onToggle}
                  accessibilityRole="button"
                  accessibilityLabel={
                    liveTracking.on ? 'Arrêter le suivi de la balle' : 'Suivre la balle en direct'
                  }
                  accessibilityState={{ selected: liveTracking.on }}
                  hitSlop={10}
                  style={({ pressed }) => [
                    styles.track,
                    liveTracking.on && styles.trackOn,
                    pressed && styles.pressed,
                  ]}
                >
                  <Icon name="sparkle" color={liveTracking.on ? colors.onAccent : colors.accent} />
                </Pressable>
              )}
              <IconButton
                icon="cameraSwitch"
                label={
                  camera.facing === 'back'
                    ? 'Passer à la caméra avant'
                    : 'Passer à la caméra arrière'
                }
                variant="overlay"
                onPress={camera.flip}
              />
              <IconButton
                icon={voiceOn ? 'mic' : 'micOff'}
                label={voiceOn ? 'Couper la voix' : 'Activer la voix'}
                variant="overlay"
                onPress={onToggleVoice}
              />
            </View>
          </>
        ) : null}
      </Animated.View>

      {open ? (
        <ScrollView style={styles.config} contentContainerStyle={styles.configContent}>
          <Text style={styles.section}>Configuration</Text>
          <Figure label="Points en mémoire" value={`${stats.savedCount} / ${savedPoints}`} />
          <Figure
            label="Taille d’un point"
            value={pointMB === undefined ? '—' : `≈ ${pointMB.toFixed(0)} Mo`}
          />
          <Figure label="Stockage utilisé" value={`${stats.totalMB.toFixed(0)} Mo`} />
          <Figure label="Cadence" value={`${camera.selectedFps ?? '—'} i/s`} />
          {dev}
        </ScrollView>
      ) : null}
    </View>
  );
});

/** The real fps, read twice a second only while it is on screen: nothing else re-renders for it */
function MeasuredFps({ read }: { read: () => number }) {
  const [fps, setFps] = useState(read);
  useEffect(() => {
    const id = setInterval(() => setFps(Math.round(read())), FPS_REFRESH_MS);
    return () => clearInterval(id);
  }, [read]);
  return <>{fps.toFixed(0)}</>;
}

/** True for `ms` the first time each `key` comes (undefined: nothing to say) */
function useOnce(key: object | undefined, ms: number) {
  const [said, setSaid] = useState<object>();
  useEffect(() => {
    if (!key || key === said) return;
    const timer = setTimeout(() => setSaid(key), ms);
    return () => clearTimeout(timer);
  }, [key, said, ms]);
  return key !== undefined && key !== said;
}

/** A short note in the middle of the camera image, which fades in and out */
function Note({ children }: { children: ReactNode }) {
  return (
    <View pointerEvents="none" style={styles.noteRow}>
      <Animated.View entering={FadeIn} exiting={FadeOut} style={styles.note}>
        <Text style={styles.noteText}>{children}</Text>
      </Animated.View>
    </View>
  );
}

/** True for `ms` each time `on` becomes true */
function useBriefly(on: boolean, ms: number) {
  const [over, setOver] = useState(false);
  useEffect(() => {
    if (!on) return;
    const timer = setTimeout(() => setOver(true), ms);
    return () => {
      clearTimeout(timer);
      setOver(false);
    };
  }, [on, ms]);
  return on && !over;
}

function LinkRow({
  icon,
  name,
  word,
  state,
}: {
  icon: IconName;
  name: string;
  word: string;
  state: LinkState | undefined;
}) {
  return (
    <View style={styles.linkRow}>
      <Icon name={icon} />
      <View>
        <Text style={styles.linkName}>{name}</Text>
        <View style={styles.linkState}>
          {state ? <StatusDot state={state} size={6} /> : <View style={styles.dotOff} />}
          <Text style={styles.linkWord}>{word}</Text>
        </View>
      </View>
    </View>
  );
}

function Figure({ label, value }: { label: string; value: string }) {
  return (
    <View style={styles.figure}>
      <Text style={styles.figureLabel}>{label}</Text>
      <Text style={styles.figureValue}>{value}</Text>
    </View>
  );
}

const overlay = 'rgba(10,10,10,0.7)';

const styles = StyleSheet.create({
  panel: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    flexDirection: 'row',
    gap: 24,
    paddingVertical: 16,
    backgroundColor: colors.bg,
  },
  // Closed: one pixel in a corner, so the camera keeps running behind the score
  closed: { position: 'absolute', top: 0, left: 0, width: 1, height: 1, overflow: 'hidden' },
  links: { width: 110 },
  linkList: { gap: 18, paddingLeft: 12, paddingTop: 16 },
  section: { ...type.section, color: colors.textDim },
  linkRow: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  linkName: { fontFamily: fonts.regular, fontSize: 16, color: colors.text },
  linkState: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  linkWord: { fontFamily: fonts.light, fontSize: 13, color: colors.textDim },
  dotOff: { width: 6, height: 6, borderRadius: 3, backgroundColor: colors.textDim },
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
  badge: {
    position: 'absolute',
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    backgroundColor: overlay,
  },
  badgeRec: { top: 16, left: 16 },
  recDot: { width: 8, height: 8, borderRadius: 4, backgroundColor: colors.danger },
  recOff: { backgroundColor: colors.textDim },
  badgeText: { fontFamily: fonts.medium, fontSize: 13, letterSpacing: 0.78, color: colors.text },
  noteRow: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    alignItems: 'center',
    justifyContent: 'center',
    padding: 24,
  },
  note: { paddingHorizontal: 16, paddingVertical: 12, borderRadius: 12, backgroundColor: overlay },
  noteText: {
    fontFamily: fonts.medium,
    fontSize: 15,
    lineHeight: 21,
    color: colors.text,
    textAlign: 'center',
  },
  calibrate: {
    position: 'absolute',
    top: 14,
    right: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 10,
    backgroundColor: colors.accent,
  },
  calibrateText: { fontFamily: fonts.medium, fontSize: 13, color: colors.onAccent },
  imageTools: {
    position: 'absolute',
    right: 16,
    bottom: 16,
    flexDirection: 'row',
    alignItems: 'center',
    gap: space.s,
  },
  track: {
    paddingHorizontal: 8,
    paddingVertical: 6,
    borderRadius: 10,
    backgroundColor: overlay,
  },
  trackOn: { backgroundColor: colors.accent },
  pressed: { opacity: 0.4 },
  config: { width: 130, flexGrow: 0 },
  configContent: { gap: 14, paddingTop: 10 },
  figure: { gap: 2 },
  figureLabel: { fontFamily: fonts.light, fontSize: 13, color: colors.textDim },
  figureValue: { fontFamily: fonts.light, fontSize: 22, color: colors.text },
});
