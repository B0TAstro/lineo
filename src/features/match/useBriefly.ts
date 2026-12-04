import { useEffect, useState } from 'react';

/** True for `ms` each time `on` becomes true */
export function useBriefly(on: boolean, ms: number) {
  const [over, setOver] = useState(false);
  useEffect(() => {
    if (!on) return;
    const timer = setTimeout(() => setOver(true), ms);
    return () => {
      clearTimeout(timer);
      setOver(false);
    };
  }, [on, ms]);
  return on && !over;
}
