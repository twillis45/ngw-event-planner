// fareService — the app's ONE door to a fare lookup (owner 12/13/2026: licensed, host-started only).
// Off unless the build names a service (VITE_FARES_URL); when it is off the "Find fares" key is never drawn.
// There is no backend and no key in this repo: this only POSTs the search to the configured address and normalizes
// what comes back. Any failure is "service not reached". The e2e build may inject a fake, never a production build.
import { isFareServiceConfigured as configured, normalizeFareResponse } from '@app/lib/fareLookup';

const FARES_URL = import.meta.env.VITE_FARES_URL;
const seam = () => (typeof window !== 'undefined' && process.env.REACT_APP_API_BASE_URL === 'https://e2e-mock.invalid'
  && typeof window.__ngwFindFares === 'function' ? window.__ngwFindFares : null);

export const isFareServiceConfigured = () => !!seam() || configured(FARES_URL);

export async function findFares(search) {
  const fake = seam();
  if (fake) return fake(search);
  if (!configured(FARES_URL)) return { status: 'unreachable', searchedAt: null, offers: [] };
  try {
    const res = await fetch(String(FARES_URL).trim(), { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(search) });
    return res.ok ? normalizeFareResponse(await res.json()) : { status: 'unreachable', searchedAt: null, offers: [] };
  } catch (e) { return { status: 'unreachable', searchedAt: null, offers: [] }; }
}
