// Re-render once the world airport list has loaded, so a town can resolve to an airport code (lib/flightSearch).
import { useEffect, useState } from 'react';
import { loadWorldAirports } from '@app/lib/airports';

export default function useWorldAirports() {
  const [, tick] = useState(0);
  useEffect(() => { let on = true; loadWorldAirports().then(() => { if (on) tick((n) => n + 1); }); return () => { on = false; }; }, []);
}
