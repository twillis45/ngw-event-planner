// ─── NEXT STEP ON A DESKTOP AND AN IPAD HELD SIDEWAYS (canvas NV1-D, NV1-IL; owner 12/12/2026: "for desktop you should be
// referencing the desktop renders in canvas") ─────────────────────────────────────────────────────────────────────────────
// The pieces the board has that the phone's question page does not. Every one reads the plan's own numbers, handed in by the
// host shell (the ribbon, the who-is-confirmed groups, the guest count); nothing here decides what the next step is.
//   NeuDnProgress  the plan's parts as a segmented bar (done, open, now) and the line that opens What's counted
//   NeuDnKicker    the part the question is about, in the plate, above the sentence
//   NeuDnKeys      "Enter does it" under the lit key, and the Enter key itself (never while she types or a sheet is open)
//   NeuDnTiles     the tile of what is waiting on others (only when there is something, and only what is counted)
// There is no "later" key and no "Today's session" tile: the elegant hero has no set-it-aside action, and the plan keeps no
// count of a session. The board's two have no honest source yet, so they are not drawn (see the notes in the spec).
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import './neu.css';
import { Glyph } from './glyphs';

export function NeuDnProgress({ ribbon, open, onToggle }) {
  if (!ribbon || !ribbon.parts || !ribbon.parts.length) return null;
  return (
    <div className="neu-dn-prog" data-dn-prog>
      <span className="neu-dn-segs" aria-hidden="true">
        {ribbon.parts.map((p) => <i key={p.id} className="neu-dn-seg" data-dn-seg data-state={p.handled ? 'done' : p.now ? 'now' : 'open'} />)}
      </span>
      <button type="button" className="neu-dn-line" data-dn-prog-line aria-expanded={open} aria-controls="whats-counted" onClick={onToggle}>
        {'Plan parts · ' + ribbon.done + ' of ' + ribbon.total}<span className="neu-dn-dot"> · </span><b>{open ? 'What’s counted ▴' : 'What’s counted ▾'}</b>
      </button>
    </div>
  );
}

export function NeuDnKicker({ label, why }) {
  if (!label) return null;
  return <p className="neu-dn-kicker" data-dn-kicker>{label + (why ? ' · ' + why : '')}</p>;
}

const TYPING = 'button, a[href], input, select, textarea, summary, [contenteditable], [role="button"]';
const LIT_KEY = '.board[data-shell-view="next"] > .hero > .escreen .cta:not([disabled])';

export function NeuDnKeys({ active }) {
  const [has, setHas] = useState(false);
  const wrap = useRef(null);
  // the hint is said only while there is a lit key to press (it reads the screen after every render)
  useLayoutEffect(() => {
    const k = document.querySelector(LIT_KEY);
    const on = !!(k && k.getClientRects().length);
    if (on !== has) setHas(on);
  });
  useEffect(() => {
    if (!active) return undefined;
    const onKey = (e) => {
      if (e.key !== 'Enter' || e.defaultPrevented || e.repeat || e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
      const t = document.activeElement;
      // a field, or a control Enter already presses, keeps its own Enter; a picked answer (a radio) is the one exception:
      // Enter there confirms the pick, the way the lit key under it does
      if (t && t !== document.body && t.closest && t.closest(TYPING) && !t.matches('[role="radio"]')) return;
      const key = document.querySelector(LIT_KEY);
      if (!key || !key.getClientRects().length) return;
      e.preventDefault();
      key.click();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active]);
  return has ? (
    <p className="neu-dn-keys" data-dn-keys ref={wrap} aria-hidden="true"><kbd><Glyph name="enter" /></kbd>does it</p>
  ) : null;
}

export function NeuDnTiles({ waiting }) {
  if (!waiting || !(waiting.n > 0)) return null;
  return (
    <div className="neu-dn-tiles" data-dn-tiles>
      <div className="neu-dn-tile" data-dn-tile="waiting">
        <span className="neu-dn-tile-h"><span className="neu-dn-tile-t" data-dn-tile-t>Waiting on others</span><span className="neu-dn-tile-n" data-dn-tile-n>{waiting.n}</span></span>
        <small>{waiting.words}</small>
      </div>
    </div>
  );
}
