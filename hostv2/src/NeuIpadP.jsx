// ─── THE IPAD HELD UPRIGHT (canvas NV1-IP, YP1-IP, FD-IP, TD5-IP; owner 12/12/2026: "ipad and mobile are the priorities") ───
// One place that says WHEN the shell is an upright iPad: 768 to 1023 wide, the same band neu-vp-shell.css calls "held upright", where the glass
// dock stays and the board is one wide column of plates (the phone's screens, laid out for 820, not stretched). The phone (under 768) and the
// sidebar layouts (1024 and up) never see it. The CSS (neu-ip.css) uses this same media query, so the markup and the stylesheet cannot disagree.
import { useEffect, useState } from 'react';

export const IPAD_P_QUERY = '(min-width: 768px) and (max-width: 1023.98px)';
const read = () => { try { return window.matchMedia(IPAD_P_QUERY).matches; } catch { return false; } };

/** True while the viewport is the upright iPad's band. One media query, one place. */
export function useIpadP() {
  const [on, setOn] = useState(read);
  useEffect(() => {
    let mq; try { mq = window.matchMedia(IPAD_P_QUERY); } catch { return undefined; }
    const f = () => setOn(mq.matches);
    f();
    mq.addEventListener ? mq.addEventListener('change', f) : mq.addListener(f);
    return () => (mq.removeEventListener ? mq.removeEventListener('change', f) : mq.removeListener(f));
  }, []);
  return on;
}
