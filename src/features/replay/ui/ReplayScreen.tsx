import { memo } from 'react';

import type { PointTracks } from '@/features/ball-tracking';
import { type Calibration, type CourtGeometry, useClipCourt } from '@/features/court';
import { DEV_TOOLS } from '@/shared/lib/devTools';
import type { Terrain } from '@/sports/tennis';

import { ClipPlayer } from './components/ClipPlayer';
import { DecisionPanel, type Side } from './components/DecisionPanel';
import type { PointNav } from './components/PlayerTopBar';
import { decisionPanelWidth } from '../logic/decisionPanelWidth';
import type { ReplayOutcome } from '../logic/outcome';
import type { ReplayClip } from '../logic/toReplayClips';
import { useDevVideos } from '../useDevVideos';

type Props = {
  clips: readonly ReplayClip[];
  initialIndex: number;
  fps: number;
  /** The setting: the assisted reading card once the point is tracked */
  assistedReading: boolean;
  trackingShowsCourt: boolean;
  replayStart: 'start' | 'end';
  terrain: Terrain;
  /** The ball tracking kept for the match: moving between points loses none of it */
  tracks: PointTracks;
  /** This phone's court calibration, if any: for the match's points (a test video finds its own) */
  courtLines: CourtGeometry | undefined;
  /** The same court as placed: what a bounce is measured on */
  calibration: Calibration | undefined;
  sides: readonly [Side, Side];
  onOutcome: (outcome: ReplayOutcome) => void;
  onClose: () => void;
};

/** Dev builds only: where the search for a test video's court stands, next to its title */
const DEV_COURT = {
  searching: 'court : recherche…',
  found: 'court trouvé',
  missing: 'court introuvable',
} as const;

export const ReplayScreen = memo(function ReplayScreen({
  clips,
  initialIndex,
  fps,
  assistedReading,
  trackingShowsCourt,
  replayStart,
  terrain,
  tracks,
  courtLines,
  calibration,
  sides,
  onOutcome,
  onClose,
}: Props) {
  // Dev builds only: test videos instead of the match's points
  const {
    shown,
    index,
    setIndex,
    dev,
    toggle: toggleDevVideos,
  } = useDevVideos(clips, initialIndex);
  const clip = shown[index];
  // A test video has its own court, found in the video: this camera did not film it
  const devCourt = useClipCourt(dev ? clip?.segments[0] : undefined, terrain);
  if (!clip) return null;

  const point: PointNav = {
    section: `${clip.subtitle} · ${index + 1}/${shown.length}${dev && clip.segments.length > 0 ? ` · ${DEV_COURT[devCourt.status]}` : ''}`,
    title: clip.title,
    onPrevious: index > 0 ? () => setIndex(index - 1) : undefined,
    onNext: index < shown.length - 1 ? () => setIndex(index + 1) : undefined,
  };
  return (
    <ClipPlayer
      key={clip.key}
      segments={clip.segments}
      fps={clip.fps ?? fps}
      terrain={terrain}
      tracks={tracks}
      courtLines={dev ? devCourt.geometry : courtLines}
      calibration={dev ? devCourt.calibration : calibration}
      assistedReading={assistedReading}
      trackingShowsCourt={trackingShowsCourt}
      replayStart={replayStart}
      point={point}
      panelWidth={decisionPanelWidth(sides)}
      renderPanel={
        // A test video is not a point of the match: nothing to decide
        dev
          ? undefined
          : (close) => <DecisionPanel sides={sides} onOutcome={onOutcome} onClose={close} />
      }
      devVideos={DEV_TOOLS ? { on: dev, onToggle: toggleDevVideos } : undefined}
      onClose={onClose}
    />
  );
});
