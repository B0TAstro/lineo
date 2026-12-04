import { useKeepAwake } from 'expo-keep-awake';
import { router } from 'expo-router';
import { useCallback, useEffect, useMemo, useState } from 'react';
import { Alert, StyleSheet, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  BallHud,
  BallTrackOverlay,
  useLiveBallTrack,
  usePointTracks,
} from '@/features/ball-tracking';
import { useCourtCalibration } from '@/features/court';
import { healthWarning, isHot, useDeviceHealth } from '@/features/device';
import { useClipRecorder, useClipsFromLog, useMatchCamera } from '@/features/recording';
import { outcomeEvents, type ReplayOutcome, useVarReplay, varSummary } from '@/features/replay';
import { ScoreDisplay } from '@/features/score';
import { linkStatus, type MatchSession } from '@/features/session';
import { appSettings, SettingsScreen } from '@/features/settings';
import { HeardLine, useVoice } from '@/features/voice';
import { DEV_TOOLS } from '@/shared/lib/devTools';
import { useAppActive } from '@/shared/native/useAppActive';
import { fadeIn, fadeOut } from '@/shared/ui/motion';
import { colors, space } from '@/shared/ui/theme';
import { roleLabel, setScores, sideName, terrainOf, toMatchSetup } from '@/sports/tennis';

import { CameraGate } from './components/CameraGate';
import { InviteLayer } from './components/InviteLayer';
import { MatchControls } from './components/MatchControls';
import { MatchInfo } from './components/MatchInfo';
import { MatchRail } from './components/MatchRail';
import { MatchTopBar } from './components/MatchTopBar';
import { ReplayLayer } from './components/ReplayLayer';
import { StorageGate } from './components/StorageGate';
import { handPoints } from '../logic/handPoints';
import { useFilmFps } from '../useFilmFps';
import { useFoundCourt } from '../useFoundCourt';
import { useMatchClock } from '../useMatchClock';
import { useMatchFeedback } from '../useMatchFeedback';
import { usePointControls } from '../usePointControls';
import { useStorageCheck } from '../useStorageCheck';
import { useVideosGone } from '../useVideosGone';
import { MatchEndScreen } from './MatchEndScreen';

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
  const filmFps = useFilmFps(isHot(health), view.points.length, settings.fps);
  const storage = useStorageCheck(settings.savedPoints);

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
  const foundCourt = useFoundCourt({
    court,
    terrain,
    enabled: camera.running && cameraActive,
    picture: camera.facing,
    clip: lastFile,
    askForClip: clips.split,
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
  const clock = useMatchClock({ varOpen: view.varOpen, paused, over: matchOver });
  // Nothing outlives the match (GDPR): the end screen says so once the videos are gone
  const videosGone = useVideosGone(matchOver, clips);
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

  const controls = usePointControls({
    matchOver,
    points: view.points,
    seq: view.seq,
    dispatch,
    device: session.device,
  });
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

  if (storage.missingMB !== undefined) {
    return <StorageGate missingMB={storage.missingMB} onRetry={storage.retry} />;
  }
  if (!camera.permission.granted || camera.device == null) return <CameraGate camera={camera} />;

  return (
    <View style={styles.container}>
      <SafeAreaView style={styles.safe} edges={['top', 'bottom', 'left', 'right']}>
        <MatchRail
          isHost={session.role === 'host'}
          facing={camera.facing}
          voiceOn={voiceOn}
          showHeard={showHeard}
          onInfo={() => setInfoOpen(true)}
          onInvite={() => setShowQr(true)}
          onFlip={camera.flip}
          onToggleVoice={() => setVoiceOn(!voiceOn)}
          onToggleHeard={() => setShowHeard(!showHeard)}
        />

        <View style={styles.main}>
          <MatchTopBar
            heard={showHeard && <HeardLine listener={voice.listener} />}
            warning={warning}
            recording={stats.recording}
            link={link}
            onSettings={() => setShowSettings(true)}
          />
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
          ...foundCourt,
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

      {showQr && <InviteLayer session={session} link={link.state} onClose={closeQr} />}

      {replay && (
        <ReplayLayer
          clips={replay.clips}
          initialIndex={replay.initialIndex}
          fps={camera.selectedFps ?? settings.fps}
          settings={settings}
          terrain={terrain}
          tracks={pointTracks}
          courtLines={court.geometry}
          calibration={court.calibration}
          sides={replaySides}
          onOutcome={onOutcome}
          onClose={closeReplay}
        />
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
  main: { flex: 1, paddingBottom: space.m },
  board: { flex: 1, justifyContent: 'center' },
});
