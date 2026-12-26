// ─── THE IPAD HELD UPRIGHT (canvas NV1-IP, YP1-IP, FD-IP, TD5-IP; owner 12/12/2026: "ipad and mobile are the priorities") ───
// One place that says WHEN the shell is an upright iPad: 768 to 1023 wide, the same band neu-vp-shell.css calls "held upright", where the glass
// dock stays and the board is one wide column of plates (the phone's screens, laid out for 820, not stretched). The phone (under 768) and the
// sidebar layouts (1024 and up) never see it. The CSS (neu-ip.css) uses this same media query, so the markup and the stylesheet cannot disagree.
import { useEffect, useState } from 'react';
import { usePortrait, readPortrait } from '@app/lib/viewport';

export const IPAD_P_QUERY = '(min-width: 768px) and (max-width: 1023.98px)';
// ONE PANE AND A MENU BUTTON (UX_13 §1; owner 12/26/2026, "Approve the quiet iPad version"): 601 to 1023 wide, held upright. Wider than the plate
// band above (which starts at 768), so an iPad's split screen and Slide Over are in it; 600 and below is the phone. neu-pane.css names the same width.
export const ONE_PANE_QUERY = '(min-width: 600.02px) and (max-width: 1023.98px)';

const matches = (query) => { try { return window.matchMedia(query).matches; } catch { return false; } };
/** True while `query` matches; follows it live. */
function useMedia(query) {
  const [on, setOn] = useState(() => matches(query));
  useEffect(() => {
    let mq; try { mq = window.matchMedia(query); } catch { return undefined; }
    const f = () => setOn(mq.matches);
    f();
    mq.addEventListener ? mq.addEventListener('change', f) : mq.addListener(f);
    return () => (mq.removeEventListener ? mq.removeEventListener('change', f) : mq.removeListener(f));
  }, [query]);
  return on;
}

/** True while the viewport is the upright iPad's band. One media query, one place. */
export function useIpadP() { return useMedia(IPAD_P_QUERY); }

/** True on an upright screen between the phone and 1024. Upright is the app's own reading (lib/viewport), so a keyboard is not a turn. */
export function useOnePane() {
  // Two listeners wake this; the answer is read at once from both, not from what each last kept. A phone turned back upright woke one before the
  // other, was one pane for a single draw, and the key she was on was replaced (heroTellsTheTruth R3).
  usePortrait();
  useMedia(ONE_PANE_QUERY);
  return matches(ONE_PANE_QUERY) && readPortrait();
}
