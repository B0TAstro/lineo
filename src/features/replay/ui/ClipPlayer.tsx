import { type ReactNode, useMemo, useRef, useState } from 'react';
import { StyleSheet, Text, View } from 'react-native';
import Animated, { useAnimatedStyle, withTiming } from 'react-native-reanimated';
import { SafeAreaView, useSafeAreaInsets } from 'react-native-safe-area-context';
import Video, { type VideoRef } from 'react-native-video';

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
import { buildTimeline, locate, type Segment } from '@/features/recording';
import { stopBeforePeak, useSoundPeaks } from '@/features/sound-peaks';
import { Store } from '@/shared/lib/Store';
import { toUri } from '@/shared/native/files';
import { Fade } from '@/shared/ui/Fade';
import { fadeIn, motion } from '@/shared/ui/motion';
import { colors, fonts, space } from '@/shared/ui/theme';
import { ZoomableView } from '@/shared/ui/ZoomableView';
import { formatOf, type Terrain } from '@/sports/tennis';

import { useAutoHide } from '../useAutoHide';
import { usePlayhead } from '../usePlayhead';
import { AssistedReading } from './components/AssistedReading';
import { PlayerControls } from './components/PlayerControls';
import { PlayerTools, nextRate, type Rate } from './components/PlayerTools';
import { type PointNav, PlayerTopBar } from './components/PlayerTopBar';
import { ReplayClock } from './components/ReplayClock';
import { Seekbar } from './components/Seekbar';
import { TrackedBall, TrackedBallHud } from './components/TrackedBall';

/** Opened on the end of the point: this long before it (the end is what players argue about) */
const START_BEFORE_END_SECONDS = 1;
/** Width of the panel beside the video when nothing says otherwise */
const PANEL_WIDTH = 220;
/** A jump to a sound peak lands this long before it */
const PEAK_LEAD_SECONDS = 0.15;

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
  panelWidth = PANEL_WIDTH,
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
  panelWidth?: number;
  /** Dev builds only: the switch to the test videos, next to the panel button */
  devVideos: { on: boolean; onToggle: () => void } | undefined;
  onClose: () => void;
}) {
  const timeline = useMemo(() => buildTimeline(segments), [segments]);
  const initial = useMemo(() => {
    const t = replayStart === 'end' ? Math.max(0, timeline.totalS - START_BEFORE_END_SECONDS) : 0;
    return { t, ...locate(timeline, t) };
  }, [timeline, replayStart]);

  const videoRefs = useRef<(VideoRef | null)[]>([]);
  // The time on screen, 30 times a second while it plays: kept out of React's state, so only the
  // parts that show it (the bar, the clock, the ball) are drawn again
  const [playhead] = useState(() => new Store({ t: initial.t }));
  const initialSeekDone = useRef(false);
  const [activeIndex, setActiveIndex] = useState(initial.index);
  const [playing, setPlaying] = useState(false);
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

  const setTime = (t: number) => playhead.set({ t });
  const now = () => playhead.get().t;

  const seekTo = (t: number) => {
    const target = locate(timeline, t, activeIndex);
    videoRefs.current[target.index]?.seek(target.localS, 0);
    setActiveIndex(target.index);
    setTime((timeline.segments[target.index]?.offsetS ?? 0) + target.localS);
  };

  const pauseAt = (t: number) => {
    setPlaying(false);
    seekTo(t);
  };

  // One frame of the file on screen: a match's files are not all filmed at the same rate (30 i/s
  // once the phone got hot)
  const fpsAt = (t: number) => timeline.segments[locate(timeline, t).index]?.fps ?? fps;
  const stepFrame = (direction: 1 | -1) => pauseAt(now() + direction / fpsAt(now()));

  /**
   * Pauses on the next (or previous) moment worth a look: just before a loud sound (a hit, a
   * bounce, or anything else), or on a probable bounce, where its mark and its reading show
   */
  const jumpToPeak = (direction: 1 | -1) => {
    const moments = [
      ...peaks.map((t) => Math.max(0, t - PEAK_LEAD_SECONDS)),
      ...bounces.map((bounce) => bounce.t),
    ].sort((a, b) => a - b);
    const target = stopBeforePeak(moments, now(), direction, 0);
    if (target !== undefined) pauseAt(target);
  };

  const togglePlay = () => {
    if (!playing && now() >= timeline.totalS - 1 / fpsAt(timeline.totalS)) seekTo(0);
    setPlaying((p) => !p);
  };

  const onSegmentEnd = (index: number) => {
    if (index !== activeIndex) return;
    const segment = timeline.segments[index];
    const next = timeline.segments[index + 1];
    if (!segment || !next) {
      setPlaying(false);
      setTime(timeline.totalS);
      return;
    }
    const t = segment.offsetS + segment.durationS;
    videoRefs.current[index + 1]?.seek(Math.max(0, t - next.offsetS), 0);
    setActiveIndex(index + 1);
    setTime(t);
  };

  const onInitialSeekDone = () => {
    if (initialSeekDone.current) return;
    initialSeekDone.current = true;
    setPlaying(true);
  };

  const chrome = useAutoHide();
  // Any tap on a control counts as activity: the controls stay a few more seconds
  const onTogglePlay = () => {
    chrome.show();
    togglePlay();
  };
  const onStepFrame = (direction: 1 | -1) => {
    chrome.show();
    stepFrame(direction);
  };
  const onJumpToPeak = (direction: 1 | -1) => {
    chrome.show();
    jumpToPeak(direction);
  };
  const onScrub = (t: number) => {
    chrome.show();
    pauseAt(t);
  };
  const tool = (action: () => void) => () => {
    chrome.show();
    action();
  };
  const chromeStyle = useAnimatedStyle(
    () => ({ opacity: withTiming(chrome.visible ? 1 : 0, { duration: motion.chrome }) }),
    [chrome.visible],
  );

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
          {timeline.segments.map((segment, index) => (
            <Video
              key={segment.path}
              ref={(ref) => {
                videoRefs.current[index] = ref;
              }}
              source={{ uri: toUri(segment.path) }}
              style={[StyleSheet.absoluteFill, index !== activeIndex && styles.hidden]}
              resizeMode="contain"
              paused={!playing || index !== activeIndex}
              rate={rate}
              // Sound at normal speed only: stretched to slow motion it is no help. Played even with
              // the phone on silent, which it usually is on court
              muted={muted || rate !== 1 || index !== activeIndex}
              ignoreSilentSwitch="ignore"
              repeat={false}
              progressUpdateInterval={33}
              onLoad={(e) => {
                if (index !== initial.index) return;
                // Already on the right frame: no seek, so no onSeek event to wait for
                if (initial.localS < 1 / (timeline.segments[index]?.fps ?? fps))
                  onInitialSeekDone();
                else videoRefs.current[index]?.seek(initial.localS, 0);
              }}
              onSeek={() => {
                if (index === initial.index) onInitialSeekDone();
              }}
              onProgress={(e) => {
                if (index === activeIndex && playing) setTime(segment.offsetS + e.currentTime);
              }}
              onEnd={() => onSegmentEnd(index)}
            />
          ))}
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

        {/* The controls, over the video like any player: they fade out after a few idle seconds */}
        <Animated.View
          style={[StyleSheet.absoluteFill, chromeStyle]}
          pointerEvents={chrome.visible ? 'box-none' : 'none'}
        >
          <Fade from={0.85} to={0} style={styles.fadeTop} />
          <Fade from={0} to={0.9} style={styles.fadeBottom} />
          <View
            style={[
              styles.top,
              {
                top: insets.top + space.m,
                left: insets.left + space.l,
                right: (panelShown ? 0 : insets.right) + space.l,
              },
            ]}
            pointerEvents="box-none"
          >
            {topBar}
          </View>
          <View style={styles.center} pointerEvents="box-none">
            <PlayerControls
              playing={playing}
              hasPeaks={peaks.length > 0 || bounces.length > 0}
              onTogglePlay={onTogglePlay}
              onStepFrame={onStepFrame}
              onJumpToPeak={onJumpToPeak}
            />
          </View>
          <View
            style={[
              styles.bottom,
              {
                bottom: insets.bottom + space.m,
                left: insets.left + space.l,
                right: (panelShown ? 0 : insets.right) + space.l,
              },
            ]}
            pointerEvents="box-none"
          >
            <ReplayClock playhead={playhead} totalS={timeline.totalS} />
            <View style={styles.bottomRow}>
              <Seekbar
                playhead={playhead}
                totalS={timeline.totalS}
                peaks={peaks}
                onSeek={onScrub}
              />
              <PlayerTools
                tracking={ball.on}
                onTrack={tool(() => {
                  ball.toggle();
                })}
                muted={muted}
                onToggleMute={tool(() => setMuted(!muted))}
                rate={rate}
                onNextRate={tool(() => setRate(nextRate(rate)))}
              />
            </View>
          </View>
        </Animated.View>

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
              missing={
                !calibration
                  ? 'Court non placé : calibrez-le dans Infos'
                  : bounces.length === 0
                    ? 'Aucun rebond trouvé sur ce point'
                    : !shown
                      ? 'Avancez jusqu’à un rebond'
                      : 'Rebond hors du court placé'
              }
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
  hidden: { opacity: 0 },
  hud: { position: 'absolute', left: 0, paddingLeft: space.l },
  reading: { position: 'absolute' },
  fadeTop: { position: 'absolute', top: 0, left: 0, right: 0, height: 96 },
  fadeBottom: { position: 'absolute', bottom: 0, left: 0, right: 0, height: 110 },
  top: { position: 'absolute' },
  center: {
    position: 'absolute',
    top: 0,
    bottom: 0,
    left: 0,
    right: 0,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bottom: { position: 'absolute', gap: space.s },
  bottomRow: { flexDirection: 'row', alignItems: 'center', gap: 18 },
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
