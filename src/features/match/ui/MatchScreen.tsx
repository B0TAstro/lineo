import { useKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, Linking, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  BallHud,
  BallTrackOverlay,
  useLiveBallTrack,
  usePointTracks,
} from '@/features/ball-tracking';
import { type Calibration, useCourtCalibration, useCourtFinder } from '@/features/court';
import {
  freeStorageMB,
  healthWarning,
  isHot,
  missingStorageMB,
  useDeviceHealth,
} from '@/features/device';
import { useClipRecorder, useClipsFromLog, useMatchCamera } from '@/features/recording';
import {
  outcomeEvents,
  type ReplayOutcome,
  ReplayScreen,
  useVarReplay,
  varSummary,
} from '@/features/replay';
import { type PointControls, ScoreDisplay } from '@/features/score';
import { InviteOverlay, linkStatus, type MatchSession } from '@/features/session';
import { appSettings, SettingsScreen } from '@/features/settings';
import { HeardLine, useVoice } from '@/features/voice';
import { DEV_TOOLS } from '@/shared/lib/devTools';
import { useAppActive } from '@/shared/native/useAppActive';
import { Button } from '@/shared/ui/Button';
import { IconButton } from '@/shared/ui/IconButton';
import { MessageScreen } from '@/shared/ui/MessageScreen';
import { dropIn, dropOut, fadeIn, fadeOut } from '@/shared/ui/motion';
import { colors, fonts, space } from '@/shared/ui/theme';
import {
  roleLabel,
  setScores,
  type SideId,
  sideName,
  terrainOf,
  toMatchSetup,
} from '@/sports/tennis';

import { MatchControls } from './MatchControls';
import { MatchEndScreen } from './MatchEndScreen';
import { MatchInfo } from './MatchInfo';
import { StatusPill } from './StatusPill';
import { handPoints } from '../logic/handPoints';
import { MatchClock } from '../logic/MatchClock';
import { useMatchFeedback } from '../useMatchFeedback';

export function MatchScreen({ session }: { session: MatchSession }) {
  const { view, dispatch, log } = session;
  const { state } = view;
  // Read once: the camera and the buffer keep their settings for the whole match
  const [settings] = useState(() => appSettings.store.get());
  const [a, b] = state.config.sides;
  const setup = useMemo(() => toMatchSetup(session.form), [session.form]);

  useKeepAwake(); // otherwise the screen locks and the OS stops the camera
  // Dev builds only: the replay's ball tracking, live on the camera, to tune it on a court
  const [liveBallOn, setLiveBallOn] = useState(false);
  // Dev builds only: what Vosk heard, under the status pill (players never see it)
  const [showHeard, setShowHeard] = useState(false);
  // Where and how the match is played: the ball tracking and the court detection are set from it
  const terrain = useMemo(() => terrainOf(session.form), [session.form]);
  // What the ball tracking found on each point replayed: kept for the match, not per screen
  const pointTracks = usePointTracks();
  const liveBall = useLiveBallTrack(DEV_TOOLS && liveBallOn, terrain);
  const camera = useMatchCamera(liveBall.onFrame);
  // This phone's court, placed on its camera image: another camera films another picture
  const court = useCourtCalibration();
  const { clear: clearCourt } = court;
  useEffect(() => clearCourt(), [camera.facing, clearCourt]);
  const appActive = useAppActive();
  const [showQr, setShowQr] = useState(false);
  const [infoOpen, setInfoOpen] = useState(false);
  const [voiceOn, setVoiceOn] = useState(settings.voice);
  const [showSettings, setShowSettings] = useState(false);
  // On this phone only: each phone films for itself, a pause is not an event of the match
  const [paused, setPaused] = useState(false);
  // The phone itself: heat and battery, read every few seconds
  const health = useDeviceHealth();
  // Hot: 30 frames per second from the next point, never in the middle of one (the camera would
  // start over). It does not go back up: a phone that has been hot heats again fast
  // Once lowered, it stays: a point taken back (−) must not bring 60 back in the point replayed
  const [hotAtPoint, setHotAtPoint] = useState<number>();
  const [fpsLowered, setFpsLowered] = useState(false);
  if (isHot(health) && hotAtPoint === undefined) setHotAtPoint(view.points.length);
  if (!fpsLowered && hotAtPoint !== undefined && view.points.length > hotAtPoint) {
    setFpsLowered(true);
  }
  const filmFps = fpsLowered ? 30 : settings.fps;
  // Room on the phone for the points kept: checked when the match opens, again on « Réessayer »
  const [missingMB, setMissingMB] = useState(() =>
    missingStorageMB(freeStorageMB(), settings.savedPoints),
  );

  // Recording pauses during the replay, to spare the phone (heat, battery), in the background,
  // where the OS stops the camera, and while the players pause the match (and the voice with it)
  const matchOver = state.matchWonBy !== undefined;
  const cameraActive = !view.varOpen && appActive && !matchOver && !paused;
  const { stats, clips, lastFile } = useClipRecorder(
    camera.videoOutput,
    camera.running && cameraActive,
    settings.savedPoints,
    camera.selectedFps,
  );
  useClipsFromLog(log, setup, clips);
  // The court the finder placed, kept to tell it apart from one placed by hand: Infos says it once
  const [found, setFound] = useState<Calibration>();
  const { set: setCourt } = court;
  const onCourtFound = useCallback(
    (calibration: Calibration) => {
      setCourt(calibration);
      setFound(calibration);
    },
    [setCourt],
  );
  // The court is found by itself, in the files the camera writes: a first short one a few seconds
  // into the match, then the one each point ends, until a court is placed (found, or by hand)
  const courtFinder = useCourtFinder({
    terrain,
    enabled: camera.running && cameraActive,
    calibrated: court.calibration !== undefined,
    picture: camera.facing,
    clip: lastFile,
    askForClip: clips.split,
    onFound: onCourtFound,
  });
  const replay = useVarReplay(view, log, clips);

  // The voice listens while the camera films. Not during the replay: the players talking in front of it must not count a point
  const voice = useVoice({
    state,
    enabled: voiceOn && camera.running && cameraActive,
    onPoints: (winners) => dispatch({ type: 'point-called', winners, afterSeq: view.seq }),
  });

  const sets = useMemo(() => setScores(setup, view.points), [setup, view.points]);
  const vars = useMemo(() => varSummary(log), [log]);
  const [clock] = useState(() => new MatchClock());
  useEffect(() => clock.varChanged(view.varOpen), [clock, view.varOpen]);
  useEffect(() => clock.pausedChanged(paused), [clock, paused]);
  // Nothing outlives the match (GDPR): the videos go as soon as it is won, and the end screen says
  // so once none is left (until then it says they are being deleted)
  const [videosGone, setVideosGone] = useState(false);
  useEffect(() => {
    if (!matchOver) return;
    clock.finish();
    let shown = true;
    void clips.discard().then(() => {
      if (shown) setVideosGone(true);
    });
    return () => {
      shown = false;
    };
  }, [matchOver, clock, clips]);
  const link = linkStatus(session);
  useMatchFeedback({
    points: view.points.length,
    varOpen: view.varOpen,
    linkLost: link.state === 'lost',
  });
  const warning = healthWarning(health);

  const leave = useCallback(
    () =>
      Alert.alert('Quitter le match ?', 'Les vidéos seront supprimées de ce téléphone.', [
        { text: 'Continuer', style: 'cancel' },
        { text: 'Quitter', style: 'destructive', onPress: () => router.replace('/') },
      ]),
    [],
  );
  const togglePause = useCallback(() => setPaused((was) => !was), []);
  const closeQr = useCallback(() => setShowQr(false), []);

  // + and − count at once, no confirmation: the end screen lists them, with the phone they were
  // tapped on, for everyone to see
  const { points, seq } = view;
  const { device } = session;
  const controls = useMemo<PointControls>(
    () => ({
      canAdd: !matchOver,
      // Only the side that won the last point can take it back
      canRemove: (side: SideId) => points.at(-1) === side,
      onAdd: (side) => dispatch({ type: 'point-tapped', winner: side, afterSeq: seq, by: device }),
      onRemove: () => dispatch({ type: 'point-undone', by: device }),
    }),
    [matchOver, points, seq, dispatch, device],
  );
  const replaySides = useMemo(
    () =>
      [
        { id: a.id, name: sideName(state, a.id), role: roleLabel(state, a.id) },
        { id: b.id, name: sideName(state, b.id), role: roleLabel(state, b.id) },
      ] as const,
    [state, a.id, b.id],
  );
  // The players decided: the outcome goes to the log, then every phone goes back to the score
  const onOutcome = useCallback(
    (outcome: ReplayOutcome) => outcomeEvents(view, outcome).forEach(dispatch),
    [view, dispatch],
  );
  const closeReplay = useCallback(() => dispatch({ type: 'var-closed' }), [dispatch]);
  // Only the end screen lists them, and the log no longer moves once the match is won
  const hands = useMemo(() => (matchOver ? handPoints(setup, log) : []), [matchOver, setup, log]);

  if (matchOver && !view.varOpen) {
    return (
      <MatchEndScreen
        state={state}
        sets={sets}
        vars={vars}
        handPoints={hands}
        videosGone={videosGone}
        {...clock.summary()}
      />
    );
  }

  if (missingMB !== undefined) {
    return (
      <MessageScreen
        message={`Il manque ${missingMB} Mo pour filmer ce match.`}
        hint="Libérez de la place sur le téléphone (photos, vidéos, apps), puis réessayez."
      >
        <Button
          label="Réessayer"
          onPress={() => setMissingMB(missingStorageMB(freeStorageMB(), settings.savedPoints))}
        />
        <Button label="Quitter" variant="secondary" onPress={() => router.replace('/')} />
      </MessageScreen>
    );
  }
  if (!camera.permission.granted) {
    return (
      <MessageScreen
        message="Lineo a besoin de la caméra pour filmer les points."
        {...(!camera.permission.canAsk && { hint: 'Autorisez-la dans Réglages › Lineo.' })}
      >
        {camera.permission.canAsk ? (
          <Button label="Autoriser" onPress={camera.permission.ask} />
        ) : (
          <Button label="Ouvrir les Réglages" onPress={() => void Linking.openSettings()} />
        )}
      </MessageScreen>
    );
  }
  if (camera.device == null) {
    return (
      <MessageScreen
        message={camera.facing === 'front' ? 'Aucune caméra avant.' : 'Aucune caméra arrière.'}
      >
        <Button label="Changer de caméra" variant="secondary" onPress={camera.flip} />
      </MessageScreen>
    );
  }

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom', 'left', 'right']}>
        <View style={styles.rail}>
          <IconButton icon="info" label="Infos du match" onPress={() => setInfoOpen(true)} />
          {session.role === 'host' && (
            <IconButton icon="qr" label="Inviter un téléphone" onPress={() => setShowQr(true)} />
          )}
          <IconButton
            icon="cameraSwitch"
            label={
              camera.facing === 'back' ? 'Passer à la caméra avant' : 'Passer à la caméra arrière'
            }
            onPress={camera.flip}
          />
          <IconButton
            icon={voiceOn ? 'mic' : 'micOff'}
            label={voiceOn ? 'Couper la voix' : 'Activer la voix'}
            onPress={() => setVoiceOn(!voiceOn)}
          />
          {DEV_TOOLS && (
            <IconButton
              icon="bot"
              label={showHeard ? 'Masquer ce que la voix entend' : 'Voir ce que la voix entend'}
              selected={showHeard}
              onPress={() => setShowHeard(!showHeard)}
            />
          )}
        </View>

        <View style={styles.main}>
          <View style={styles.top}>
            {showHeard && <HeardLine listener={voice.listener} />}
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
            <StatusPill recording={stats.recording} link={link} />
            {/* The match keeps the settings it started with: changes are for the next one */}
            <IconButton
              icon="settings"
              label="Paramètres"
              variant="plain"
              onPress={() => setShowSettings(true)}
            />
          </View>
          <View style={styles.board}>
            <ScoreDisplay state={state} sets={sets} controls={controls} />
          </View>
          <MatchControls
            view={view}
            opening={view.varOpen && !replay}
            dispatch={dispatch}
            onLeave={leave}
            paused={paused}
            onTogglePause={togglePause}
          />
        </View>
      </SafeAreaView>

      <MatchInfo
        open={infoOpen}
        onClose={() => setInfoOpen(false)}
        camera={camera}
        device={camera.device}
        cameraActive={cameraActive}
        recording={stats.recording}
        link={link}
        voiceStatus={voice.status}
        voiceOn={voiceOn}
        onToggleVoice={() => setVoiceOn(!voiceOn)}
        stats={stats}
        targetFps={filmFps}
        savedPoints={settings.savedPoints}
        court={{
          calibration: court.calibration,
          geometry: court.geometry,
          onValidate: court.set,
          autoFailed: courtFinder.status === 'failed' && !court.calibration,
          autoFound: found !== undefined && found === court.calibration ? found : undefined,
        }}
        {...(DEV_TOOLS && {
          liveTracking: { on: liveBallOn, onToggle: () => setLiveBallOn(!liveBallOn) },
        })}
        previewOverlay={
          liveBall.onFrame && liveBall.frame ? (
            <BallTrackOverlay points={liveBall.trail} video={liveBall.frame} timeS={liveBall.t} />
          ) : undefined
        }
        // The live tracking's figures: dev builds only, never in a release
        dev={
          __DEV__ && liveBall.onFrame && liveBall.frame ? (
            <BallHud
              points={liveBall.trail}
              timeS={liveBall.t}
              frame={liveBall.frame}
              frames={liveBall.frames}
              seen={liveBall.seen}
              extra={`${liveBall.ms.toFixed(0)} ms / image`}
            />
          ) : undefined
        }
      />

      {showSettings && (
        <Animated.View
          entering={fadeIn}
          exiting={fadeOut}
          style={StyleSheet.absoluteFill}
          accessibilityViewIsModal
        >
          <SettingsScreen duringMatch onClose={() => setShowSettings(false)} />
        </Animated.View>
      )}

      {showQr && (
        <Animated.View entering={fadeIn} exiting={fadeOut} style={StyleSheet.absoluteFill}>
          <InviteOverlay
            sessionId={session.sessionId}
            sessionKey={session.key}
            wifi={session.role === 'host' ? session.wifi : []}
            phrase={session.role === 'host' ? session.phrase : undefined}
            phones={session.role === 'host' ? session.guests + 1 : 1}
            link={link.state}
            onClose={closeQr}
          />
        </Animated.View>
      )}

      {/* The replay fades in over the score on every phone, and fades out back to it */}
      {replay && (
        <Animated.View entering={fadeIn} exiting={fadeOut} style={StyleSheet.absoluteFill}>
          <ReplayScreen
            clips={replay.clips}
            initialIndex={replay.initialIndex}
            fps={camera.selectedFps ?? settings.fps}
            assistedReading={settings.assistedReading}
            trackingShowsCourt={settings.tracking === 'ball-court'}
            replayStart={settings.replayStart}
            terrain={terrain}
            tracks={pointTracks}
            courtLines={court.geometry}
            calibration={court.calibration}
            sides={replaySides}
            onOutcome={onOutcome}
            onClose={closeReplay}
          />
        </Animated.View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: colors.bg },
  safe: {
    flex: 1,
    flexDirection: 'row',
    paddingHorizontal: space.l,
    paddingVertical: space.s,
    gap: space.l,
  },
  rail: { gap: space.sm, paddingTop: 56 },
  main: { flex: 1, paddingBottom: space.m },
  top: { flexDirection: 'row', justifyContent: 'flex-end', alignItems: 'center', gap: space.s },
  board: { flex: 1, justifyContent: 'center' },
  warning: { fontFamily: fonts.medium, fontSize: 14, color: colors.warning },
});
