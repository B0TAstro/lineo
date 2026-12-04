import { useState } from 'react';

import { PointTracks } from './logic/PointTracks';

/** The ball tracking kept for the whole match: created once by the match screen */
export function usePointTracks(): PointTracks {
  const [tracks] = useState(() => new PointTracks());
  return tracks;
}
