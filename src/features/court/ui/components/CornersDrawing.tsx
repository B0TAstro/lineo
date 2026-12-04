import { StyleSheet } from 'react-native';
import Svg, { Polygon, Polyline } from 'react-native-svg';

import { colors } from '@/shared/ui/theme';

import { CourtLinesOverlay } from './CourtLinesOverlay';
import type { Calibration, CourtGeometry } from '../../logic/courtGeometry';
import type { Point } from '../../logic/homography';
import { svgPoints } from '../../logic/svgPoints';

/** The points joined in the order they were placed; from 4, the court's area and its lines */
export function CornersDrawing({
  points,
  calibration,
  geometry,
  toView,
}: {
  points: Point[];
  calibration: Calibration | undefined;
  geometry: CourtGeometry | undefined;
  toView: (p: Point) => Point;
}) {
  return (
    <>
      <Svg style={StyleSheet.absoluteFill} pointerEvents="none">
        {calibration ? (
          <Polygon
            points={svgPoints(calibration.corners.map(toView))}
            fill={colors.accent}
            fillOpacity={0.12}
          />
        ) : (
          <Polyline points={svgPoints(points)} fill="none" stroke={colors.accent} strokeWidth={2} />
        )}
      </Svg>
      {geometry && <CourtLinesOverlay geometry={geometry} mode="contain" />}
    </>
  );
}
