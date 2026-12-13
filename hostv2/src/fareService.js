// fareService — the app's ONE door to a fare lookup (owner 12/13/2026: licensed, host-started only).
// The backend (backend/app/routers/fares.py) holds the Duffel key; this only asks it. The service counts as ON only when the
// backend itself says it is configured (GET /api/fares/status), so "Find fares" is never drawn over a service that is not set up.
// Any failure is "service not reached". The e2e build may inject a fake, never a production build.
import { useEffect, useState } from 'react';
import { fareEndpoints, fareRequestBody, normalizeFareResponse } from '@app/lib/fareLookup';

const endpoints = () => fareEndpoints(import.meta.env.VITE_FARES_URL, process.env.REACT_APP_API_BASE_URL);
const seam = () => (typeof window !== 'undefined' && process.env.REACT_APP_API_BASE_URL === 'https://e2e-mock.invalid'
  && typeof window.__ngwFindFares === 'function' ? window.__ngwFindFares : null);

// What the backend said about itself, asked once per page load.
let known = null;          // null = not asked yet, true/false = answered
let asking = null;
const listeners = new Set();
function ask() {
  const ep = endpoints();
  if (known !== null || asking || !ep) return;
  asking = fetch(ep.status).then((r) => (r.ok ? r.json() : null)).then((j) => { known = !!(j && j.configured === true); })
    .catch(() => { known = false; }).finally(() => { asking = null; listeners.forEach((f) => f()); });
}

export const isFareServiceConfigured = () => !!seam() || known === true;

/** The same answer as a hook, so the key appears once the backend has said yes. */
export function useFareServiceOn() {
  const [, tick] = useState(0);
  useEffect(() => { const f = () => tick((n) => n + 1); listeners.add(f); ask(); return () => listeners.delete(f); }, []);
  return isFareServiceConfigured();
}

export async function findFares(search) {
  const fake = seam();
  if (fake) return fake(search);
  const ep = endpoints();
  if (!ep) return { status: 'unreachable', searchedAt: null, offers: [] };
  try {
    const res = await fetch(ep.search, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(fareRequestBody(search)) });
    return res.ok ? normalizeFareResponse(await res.json()) : { status: 'unreachable', searchedAt: null, offers: [] };
  } catch (e) { return { status: 'unreachable', searchedAt: null, offers: [] }; }
}
