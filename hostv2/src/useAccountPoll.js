// A PLAN OPEN HERE SHOWS AN EDIT MADE ELSEWHERE, WITH NO RELOAD (item 44,
// owner 12/28/2026: polling, no new service). While the tab is visible, online
// and signed in, ask the account for ids and version stamps only; when one is
// newer than anything this device has, run the shell's own plan pull, which
// keeps every unsent or refused copy. Nothing is pulled while she is typing or
// an open sheet holds something she typed; it waits until that is over. A
// failed read doubles the wait; a hidden tab asks nothing.
import { useEffect } from 'react';
import { loadPlanStamps, newerThanHere } from '@app/lib/api/events';
import { isEntryField } from './keyboardSight.js';

export const POLL_MS = 30000;
export const POLL_MAX_MS = 5 * 60000;
export const BUSY_RECHECK_MS = 2000;   // no request: only "is she still typing?"

export function useAccountPoll(pullRef, signedIn) {
  useEffect(() => {
    if (!signedIn) return undefined;
    let stopped = false, timer = null, wait = POLL_MS, owed = false;
    const typed = new Set();   // fields typed in inside a sheet that is still open
    const onInput = (e) => { const t = e.target; if (t && t.closest && t.closest('[role="dialog"]')) typed.add(t); };
    const busy = () => {
      typed.forEach((el) => { if (!el.isConnected) typed.delete(el); });
      return typed.size > 0 || isEntryField(document.activeElement);
    };
    const schedule = (ms) => { if (!stopped) timer = setTimeout(tick, ms); };
    // One timer, set only when the last tick is done: two never overlap.
    async function tick() {
      if (stopped) return;
      if (document.visibilityState !== 'visible' || navigator.onLine === false) { schedule(POLL_MS); return; }
      try {
        if (!owed) owed = newerThanHere(await loadPlanStamps()).length > 0;
        if (owed && !stopped && !busy() && pullRef.current) { owed = false; await pullRef.current(); }
        wait = POLL_MS;
      } catch {
        wait = Math.min(wait * 2, POLL_MAX_MS);
      }
      schedule(owed ? BUSY_RECHECK_MS : wait);
    }
    document.addEventListener('input', onInput, true);
    schedule(POLL_MS);
    return () => { stopped = true; clearTimeout(timer); document.removeEventListener('input', onInput, true); };
  }, [signedIn, pullRef]);
}
