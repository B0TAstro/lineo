import { type ReactNode, useMemo, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';

import {
  bounceMarks,
  markOnScreen,
  type PointTracks,
  useBallTrack,
} from '@/features/ball-tracking';
import {
  assistedReading as readOnCourt,
  cameraView,
  type Calibration,
  type CourtGeometry,
  CourtLinesOverlay,
} from '@/features/court';
import type { Segment } from '@/features/recording';
import { stopBeforePeak, useSoundPeaks } from '@/features/sound-peaks';
import { fadeIn } from '@/shared/ui/motion';
import { colors, fonts, space } from '@/shared/ui/theme';
import { ZoomableView } from '@/shared/ui/ZoomableView';
import { formatOf, type Terrain } from '@/sports/tennis';

import { AssistedReading } from './AssistedReading';
import { ClipVideos } from './ClipVideos';
import { PlayerChrome } from './PlayerChrome';
import { type PointNav, PlayerTopBar } from './PlayerTopBar';
import { TrackedBall, TrackedBallHud } from './TrackedBall';
import { lookMoments } from '../../logic/lookMoments';
import { missingReading } from '../../logic/missingReading';
import { nextRate, type Rate } from '../../logic/rate';
import { useAutoHide } from '../../useAutoHide';
import { useClipPlayback } from '../../useClipPlayback';
import { usePlayhead } from '../../usePlayhead';

/**
 * Plays one point: one file almost always. When a point has several files they are stacked, all loaded, and only the active one is visible, so switching files needs no reload
 */
export function ClipPlayer({
  segments,
  fps,
  terrain,
  tracks,
  courtLines,
  calibration,
  assistedReading,
  trackingShowsCourt,
  replayStart,
  point,
  renderPanel,
  panelWidth,
  devVideos,
  onClose,
}: {
  segments: readonly Segment[];
  fps: number;
  /** The terrain of the session: the ball tracking takes its settings from it */
  terrain: Terrain;
  /** The ball tracking of the match's points: what was found on this one before is still there */
  tracks: PointTracks;
  /**
   * The court as this phone calibrated it, if it did: its lines over the video, with the ball
   * tracking
   */
  courtLines: CourtGeometry | undefined;
  /** The same court as placed, to measure a bounce on it; undefined: no reading in or out */
  calibration: Calibration | undefined;
  /** The setting: shows the assisted reading card once the point is tracked */
  assistedReading: boolean;
  /** From the settings: the tracking draws the calibrated court's lines with the ball */
  trackingShowsCourt: boolean;
  /** From the settings: the start of the point, or its last second */
  replayStart: 'start' | 'end';
  point: PointNav;
  /** The decision panel beside the video, with its button to close it; none for a test video */
  renderPanel: ((close: () => void) => ReactNode) | undefined;
  /** How wide that panel is, before the screen's right inset: wide enough for what it holds */
  panelWidth: number;
  /** Dev builds only: the switch to the test videos, next to the panel button */
  devVideos: { on: boolean; onToggle: () => void } | undefined;
  onClose: () => void;
}) {
  const playback = useClipPlayback(segments, fps, replayStart);
  const { timeline, playhead, now, pauseAt } = playback;
  const [rate, setRate] = useState<Rate>(1);
  const [muted, setMuted] = useState(false);
  const [panelOpen, setPanelOpen] = useState(true);
  const insets = useSafeAreaInsets();
  const peaks = useSoundPeaks(timeline);
  const ball = useBallTrack(timeline, playhead, terrain, tracks);
  const aspect = ball.frame ? ball.frame.height / ball.frame.width : 9 / 16;
  // Behind a baseline or on the side: how a hit shows, so it is not taken for a bounce
  const view = calibration ? cameraView(calibration, aspect) : 'behind';
  const bounces = useMemo(
    () => bounceMarks(ball.points, peaks, aspect, view),
    [ball.points, peaks, aspect, view],
  );
  // The bounce read is the one whose mark is on screen: the players pick it, by moving through the
  // point (◀ ▶ jump from one to the next), the app never picks one elsewhere. A hit taken for a
  // bounce shows at once on the video, under its reading
  const format = formatOf(terrain);
  const shown = usePlayhead(playhead, (t) => markOnScreen(bounces, t));
  const reading = useMemo(
    () =>
      calibration && shown && ball.frame
        ? readOnCourt(calibration, format, shown, ball.frame)
        : undefined,
    [calibration, shown, format, ball.frame],
  );
  const [readingOpen, setReadingOpen] = useState(true);

  /**
   * Pauses on the next (or previous) moment worth a look: just before a loud sound (a hit, a
   * bounce, or anything else), or on a probable bounce, where its mark and its reading show
   */
  const jumpToPeak = (direction: 1 | -1) => {
    const target = stopBeforePeak(lookMoments(peaks, bounces), now(), direction, 0);
    if (target !== undefined) pauseAt(target);
  };

  const chrome = useAutoHide();
  // Any tap on a control counts as activity: the controls stay a few more seconds
  const tool =
    <A extends unknown[]>(action: (...args: A) => void) =>
    (...args: A) => {
      chrome.show();
      action(...args);
    };

  const panelShown = panelOpen && renderPanel !== undefined;
  const topBar = (
    <PlayerTopBar
      point={point}
      onBack={onClose}
      devVideos={devVideos}
      onOpenPanel={renderPanel && !panelShown ? tool(() => setPanelOpen(true)) : undefined}
    />
  );
  const panel = panelShown ? (
    // The right inset (the rounded corner, the notch in landscape) is added to the panel: taken
    // from a fixed width, it left the buttons too narrow for their text
    <Animated.View entering={fadeIn} style={{ width: panelWidth + insets.right }}>
      <SafeAreaView style={styles.panel} edges={['top', 'bottom', 'right']}>
        {renderPanel(() => setPanelOpen(false))}
      </SafeAreaView>
    </Animated.View>
  ) : null;

  if (timeline.segments.length === 0) {
    return (
      <View style={styles.container}>
        <View
          style={[styles.stage, { paddingTop: insets.top + 16, paddingLeft: insets.left + 24 }]}
        >
          <View style={styles.emptyTop}>{topBar}</View>
          <Text style={styles.emptyText}>Pas de vidéo pour ce point.</Text>
        </View>
        {panel}
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <View style={styles.stage}>
        <ZoomableView onTap={chrome.toggle}>
          <ClipVideos
            timeline={timeline}
            initial={playback.initial}
            videoRefs={playback.videoRefs}
            activeIndex={playback.activeIndex}
            playing={playback.playing}
            rate={rate}
            muted={muted}
            fps={fps}
            onInitialSeekDone={playback.onInitialSeekDone}
            onTime={playback.setTime}
            onSegmentEnd={playback.onSegmentEnd}
          />
          {courtLines && ball.on && trackingShowsCourt && (
            // On the file's real shape, as the ball is: a test video is not always in 16:9
            <CourtLinesOverlay
              geometry={courtLines}
              mode="contain"
              {...(ball.video && { picture: ball.video })}
            />
          )}
          {ball.on && ball.video && (
            <TrackedBall
              playhead={playhead}
              points={ball.points}
              bounces={bounces}
              video={ball.video}
            />
          )}
        </ZoomableView>

        {/* Dev builds only, never in a release (even with the dev tools): the tracking's figures, to
            tune it on a court */}
        {__DEV__ && ball.on && ball.frame && (
          <View style={[styles.hud, { bottom: insets.bottom + 72 }]} pointerEvents="none">
            <TrackedBallHud
              playhead={playhead}
              tracker={ball.tracker}
              points={ball.points}
              frame={ball.frame}
              frames={ball.frames}
              seen={ball.seen}
            />
          </View>
        )}

        <PlayerChrome
          visible={chrome.visible}
          panelShown={panelShown}
          topBar={topBar}
          playhead={playhead}
          totalS={timeline.totalS}
          peaks={peaks}
          playing={playback.playing}
          hasPeaks={peaks.length > 0 || bounces.length > 0}
          onTogglePlay={tool(playback.togglePlay)}
          onStepFrame={tool(playback.stepFrame)}
          onJumpToPeak={tool(jumpToPeak)}
          onScrub={tool(pauseAt)}
          tracking={ball.on}
          onTrack={tool(() => {
            ball.toggle();
          })}
          muted={muted}
          onToggleMute={tool(() => setMuted(!muted))}
          rate={rate}
          onNextRate={tool(() => setRate(nextRate(rate)))}
        />

        {/* « En cours » while the point is being read, then the reading: kept with the tracking on
            or off. Stays over the video, the controls fade without it */}
        {assistedReading && (ball.on || ball.done) && (
          <View
            style={[styles.reading, { top: insets.top + 72, left: insets.left + space.l }]}
            pointerEvents="box-none"
          >
            <AssistedReading
              pending={!ball.done}
              reading={reading}
              missing={missingReading({
                calibrated: calibration !== undefined,
                bounces: bounces.length,
                onScreen: shown !== undefined,
              })}
              open={readingOpen}
              onOpen={() => setReadingOpen(true)}
              onClose={() => setReadingOpen(false)}
            />
          </View>
        )}
      </View>

      {panel}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    backgroundColor: '#000',
  },
  stage: { flex: 1 },
  hud: { position: 'absolute', left: 0, paddingLeft: space.l },
  reading: { position: 'absolute' },
  panel: { flex: 1, backgroundColor: colors.card },
  emptyTop: { paddingRight: space.l },
  emptyText: {
    fontFamily: fonts.light,
    fontSize: 20,
    color: colors.text,
    textAlign: 'center',
    marginTop: 96,
  },
});
