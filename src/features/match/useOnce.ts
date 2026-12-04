import { useEffect, useState } from 'react';

/** True for `ms` the first time each `key` comes (undefined: nothing to say) */
export function useOnce(key: object | undefined, ms: number) {
  const [said, setSaid] = useState<object>();
  useEffect(() => {
    if (!key || key === said) return;
    const timer = setTimeout(() => setSaid(key), ms);
    return () => clearTimeout(timer);
  }, [key, said, ms]);
  return key !== undefined && key !== said;
}
