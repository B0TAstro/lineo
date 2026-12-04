import type { ReactNode } from 'react';
import { StyleSheet, View } from 'react-native';
import Svg, { Line, Polyline } from 'react-native-svg';

import { colors } from '@/shared/ui/theme';

import type { CourtGeometry } from '../../logic/courtGeometry';
import type { fit } from '../../logic/fit';
import type { Point } from '../../logic/homography';
import { svgPoints } from '../../logic/svgPoints';

const LOUPE = 120;
const ZOOM = 3;
/** The loupe sits beside the point, up and to the left: the finger hides what is under it */
const LOUPE_GAP = 16;

/**
 * The live image around the point being placed, magnified, beside it: a cross on the point, and
 * the lines as they stand, to put the corner exactly on the angle of the court's lines
 */
export function Loupe({
  point,
  view,
  picture,
  live,
  points,
  geometry,
}: {
  point: Point;
  view: { width: number; height: number };
  picture: ReturnType<typeof fit>;
  live: ReactNode;
  points: Point[];
  geometry: CourtGeometry | undefined;
}) {
  const origin = picture.toView({ x: 0, y: 0 });
  const corner = picture.toView({ x: 1, y: 1 });
  const width = (corner.x - origin.x) * ZOOM;
  const height = (corner.y - origin.y) * ZOOM;
  // The magnified picture, placed so the point falls in the loupe's centre
  const left = LOUPE / 2 - (point.x - origin.x) * ZOOM;
  const top = LOUPE / 2 - (point.y - origin.y) * ZOOM;
  const zoomed = (p: Point) => ({ x: p.x * width, y: p.y * height });

  // Up and to the left of the point, unless the screen's edge is there
  const beside = (position: number, size: number) =>
    Math.min(
      position - LOUPE - LOUPE_GAP >= 0 ? position - LOUPE - LOUPE_GAP : position + LOUPE_GAP,
      size - LOUPE,
    );

  return (
    <View
      pointerEvents="none"
      style={[
        styles.loupe,
        { left: beside(point.x, view.width), top: beside(point.y, view.height) },
      ]}
    >
      <View style={{ position: 'absolute', left, top, width, height }}>
        {live}
        <Svg style={StyleSheet.absoluteFill}>
          {geometry ? (
            geometry.lines.map((line, i) => {
              const from = zoomed(line.from);
              const to = zoomed(line.to);
              return (
                <Line
                  key={i}
                  x1={from.x}
                  y1={from.y}
                  x2={to.x}
                  y2={to.y}
                  stroke={colors.accent}
                  strokeWidth={2}
                />
              );
            })
          ) : (
            <Polyline
              points={svgPoints(points.map(zoomed))}
              fill="none"
              stroke={colors.accent}
              strokeWidth={2}
            />
          )}
        </Svg>
      </View>
      <View style={styles.crossH} />
      <View style={styles.crossV} />
    </View>
  );
}

const styles = StyleSheet.create({
  loupe: {
    position: 'absolute',
    width: LOUPE,
    height: LOUPE,
    borderRadius: LOUPE / 2,
    borderWidth: 2,
    borderColor: colors.text,
    overflow: 'hidden',
    backgroundColor: colors.bg,
  },
  crossH: {
    position: 'absolute',
    left: LOUPE / 2 - 8,
    top: LOUPE / 2 - 1,
    width: 16,
    height: 2,
    backgroundColor: colors.text,
  },
  crossV: {
    position: 'absolute',
    left: LOUPE / 2 - 1,
    top: LOUPE / 2 - 8,
    width: 2,
    height: 16,
    backgroundColor: colors.text,
  },
});
