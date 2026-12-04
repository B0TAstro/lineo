import createQrCode from 'qrcode-generator';
import { memo, useMemo } from 'react';
import Svg, { Path, Rect } from 'react-native-svg';

/** Black on white: scanners read the contrast, not the app's colours */
const DARK = '#000000';
const LIGHT = '#FFFFFF';
/** Quiet zone around the code, in modules, as scanners expect */
const QUIET = 2;

/**
 * Draws a QR code as one SVG path, in module units scaled to `size`:
 * one native view instead of one per module, and no seams between them
 */
export const QrCode = memo(function QrCode({ value, size }: { value: string; size: number }) {
  const { count, path } = useMemo(() => {
    const qr = createQrCode(0, 'M');
    qr.addData(value);
    qr.make();
    const modules = qr.getModuleCount();
    // Each run of dark modules on a row is one rectangle: fewer edges for the renderer to smooth
    let d = '';
    for (let r = 0; r < modules; r++) {
      for (let c = 0; c < modules; c++) {
        if (!qr.isDark(r, c)) continue;
        const start = c;
        while (c + 1 < modules && qr.isDark(r, c + 1)) c++;
        d += `M${start + QUIET} ${r + QUIET}h${c - start + 1}v1h${start - c - 1}z`;
      }
    }
    return { count: modules, path: d };
  }, [value]);

  const side = count + 2 * QUIET;
  return (
    <Svg width={size} height={size} viewBox={`0 0 ${side} ${side}`}>
      <Rect width={side} height={side} fill={LIGHT} />
      <Path d={path} fill={DARK} />
    </Svg>
  );
});
