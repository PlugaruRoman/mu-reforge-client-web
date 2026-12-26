import { useEffect, useState } from 'react';
import { serverNow } from '@/controllers/net/serverTime';

/** The shared clock, re-read once a second while mounted. */
export function useNow(): number {
  const [now, setNow] = useState(() => serverNow());
  useEffect(() => {
    const id = setInterval(() => setNow(serverNow()), 1000);
    return () => clearInterval(id);
  }, []);
  return now;
}
