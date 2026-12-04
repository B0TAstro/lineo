import { useEffect, useRef, useState } from 'react';
import { usePanGesture } from 'react-native-gesture-handler';

import { clampToPicture, nearestPoint } from './logic/cornerTouch';
import { type Calibration, courtGeometry } from './logic/courtGeometry';
import { fit, PICTURE_16_9 } from './logic/fit';
import type { Point } from './logic/homography';
import { orderCorners } from './logic/orderCorners';

/** A finger this close to a point (in pt) takes it, instead of placing a new one */
const GRAB = 44;
/** Holding a point this long brings up the loupe (moving it does too) */
const HOLD_MS = 200;

/**
 * The 4 corners being placed by hand, over the picture shown whole (`contain`): touch to place a
 * point, touch one and slide to move it, hold it for the loupe. From the 4th, the calibration
 * they make, turned by « Pivoter »
 */
export function useCornerPlacement(
  initial: Calibration | undefined,
  /** The live image for the loupe: the camera draws into it while on */
  onMagnify: (on: boolean) => void,
) {
  const [view, setView] = useState({ width: 0, height: 0 });
  const [points, setPoints] = useState<Point[]>(initial ? [...initial.corners] : []);
  const [turns, setTurns] = useState(initial?.turns ?? 0);
  // A court found by itself may stand on a smaller rectangle than the doubles court (the one whose
  // 4 corners are in the picture). The points left still stand for its corners: only once they are
  // all removed are the points placed afresh the doubles court's again
  const [reference, setReference] = useState(initial?.reference ?? 'doubles');
  const [active, setActive] = useState<number>();
  const [loupe, setLoupe] = useState(false);
  const hold = useRef<ReturnType<typeof setTimeout>>(undefined);
  // Closed with a finger still down: the loupe must not open on a screen that is gone
  useEffect(() => () => clearTimeout(hold.current), []);
  const picture = fit(view, PICTURE_16_9, 'contain');
  const { toView, toPicture } = picture;

  const calibration: Calibration | undefined =
    points.length === 4 ? { corners: orderCorners(points), reference, turns } : undefined;
  const geometry = calibration && courtGeometry(calibration);

  const showLoupe = (on: boolean) => {
    setLoupe(on);
    onMagnify(on);
  };

  const gesture = usePanGesture({
    runOnJS: true,
    minDistance: 0,
    onBegin: (e) => {
      const at = { x: e.x, y: e.y };
      let index = nearestPoint(points.map(toView), at, GRAB);
      if (index === undefined && points.length < 4) {
        index = points.length;
        setPoints([...points, clampToPicture(toPicture(at))]);
      }
      if (index === undefined) return;
      setActive(index);
      clearTimeout(hold.current);
      hold.current = setTimeout(() => showLoupe(true), HOLD_MS);
    },
    onUpdate: (e) => {
      if (active === undefined) return;
      const moved = clampToPicture(toPicture({ x: e.x, y: e.y }));
      setPoints((current) => current.map((p, i) => (i === active ? moved : p)));
      if (!loupe) showLoupe(true);
    },
    onFinalize: () => {
      clearTimeout(hold.current);
      setActive(undefined);
      showLoupe(false);
    },
  });

  /** « Annuler »: the last point back */
  const undo = () => {
    setPoints(points.slice(0, -1));
    if (points.length === 1) setReference('doubles');
  };
  /** « Pivoter »: the court turned a quarter (its symmetry cannot be told from the image) */
  const rotate = () => setTurns((turns + 1) % 4);

  return {
    view,
    setView,
    picture,
    points,
    active,
    loupe,
    calibration,
    geometry,
    gesture,
    undo,
    rotate,
  };
}
