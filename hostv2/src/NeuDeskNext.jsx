// ─── NEXT STEP ON A DESKTOP AND AN IPAD HELD SIDEWAYS (canvas NV1-D, NV1-IL; owner 12/12/2026: "for desktop you should be
// referencing the desktop renders in canvas") ─────────────────────────────────────────────────────────────────────────────
// The pieces the board has that the phone's question page does not. Every one reads the plan's own numbers, handed in by the
// host shell (the ribbon, the who-is-confirmed groups, the guest count); nothing here decides what the next step is.
//   NeuDnProgress  the plan's parts as a segmented bar (done, open, now) and the line that opens What's counted
//   NeuDnKicker    the part the question is about, in the plate, above the sentence
//   NeuDnKeys      "Enter does it" under the lit key, and the Enter key itself (never while she types or a sheet is open)
//   NeuDnTiles     the tile of what is waiting on others (only when there is something, and only what is counted)
//   NeuDnTiles     the two tiles: what is due today and what is waiting on others, each a count from the plan's own readers
//                  (0 is said as 0, with an honest line; the tile is never hidden)
// "L later" sets the step aside the way the phone's "Set aside" does (the host hands in that same action); it is drawn and
// answered only while that action can really be set aside (a critical step cannot), so the hint is never a promise.
import { Fragment, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { Ref } from './Ref.jsx';
import './neu.css';
import { Glyph } from './glyphs';
import { planPartsCount, planPartsOpenName } from '@app/lib/planProgress';
import { STATUS } from './statusLegend';

export function NeuDnProgress({ ribbon, needs = [], open, onToggle }) {
  // The count's words and the one open part's name come from the one reader (lib/planProgress).
  const openName = planPartsOpenName(ribbon);
  // THE NAME IS SAID WHOLE OR NOT AT ALL (owner's iPad, 12/29/2026: "Expected costs ar..."; as on a sideways phone, 12/28/2026): a fragment says
  // nothing, and the lines under the bar name the part. Read after every render and whenever the line's own width moves.
  const lineRef = useRef(null);
  const nameRef = useRef(null);
  const fit = () => {
    const el = nameRef.current;
    if (!el) return;
    el.removeAttribute('data-cut');
    if (el.scrollWidth > el.clientWidth) el.setAttribute('data-cut', '');
  };
  useLayoutEffect(fit);
  useEffect(() => {
    if (!lineRef.current || typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(fit);
    ro.observe(lineRef.current.parentElement);
    return () => ro.disconnect();
  }, []);
  if (!ribbon || !ribbon.parts || !ribbon.parts.length) return null;
  return (
    <div className="neu-dn-prog" data-dn-prog>
      {/* Amber is said as well as drawn: the bar is named for the parts that need her, and is decoration when none does. */}
      <span className="neu-dn-segs" {...(needs.length ? { role: 'img', 'aria-label': STATUS.needs.word + ': ' + needs.map((n) => n.name).join(', ') } : { 'aria-hidden': true })}>
        {ribbon.parts.map((p) => <i key={p.id} className="neu-dn-seg" data-dn-seg data-part={p.id} data-state={p.handled ? 'done' : p.now ? 'now' : needs.some((n) => n.id === p.id) ? 'needs' : 'open'} />)}
      </span>
      <button type="button" ref={lineRef} className="neu-dn-line" data-dn-prog-line aria-expanded={open} aria-controls="whats-counted" onClick={onToggle}>
        <span className="neu-dn-count">{'Plan parts · ' + planPartsCount(ribbon)}</span>{openName && <span className="neu-dn-open" data-dn-open ref={nameRef}><span className="neu-dn-dot"> · </span>{openName}</span>}<span className="neu-dn-dot"> · </span><b>{open ? 'What’s counted ▴' : 'What’s counted ▾'}</b>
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

export function NeuDnKeys({ active, later }) {
  const [has, setHas] = useState(false);
  const wrap = useRef(null);
  const laterRef = useRef(later);
  laterRef.current = later;
  // the hint is said only while there is a lit key to press (it reads the screen after every render)
  useLayoutEffect(() => {
    const k = document.querySelector(LIT_KEY);
    const on = !!(k && k.getClientRects().length);
    if (on !== has) setHas(on);
  });
  useEffect(() => {
    if (!active) return undefined;
    const onKey = (e) => {
      if (e.defaultPrevented || e.repeat || e.metaKey || e.ctrlKey || e.altKey) return;
      const isEnter = e.key === 'Enter' && !e.shiftKey;
      const isLater = (e.key === 'l' || e.key === 'L') && !!laterRef.current;
      if (!isEnter && !isLater) return;
      // a dialog or sheet that is open owns the keyboard
      if (document.querySelector('[role="dialog"], [aria-modal="true"]')) return;
      const t = document.activeElement;
      // the haptic tap's hidden switch is not a field or a control: WebKit can leave focus on it, and it takes no typing
      if (t && t !== document.body && t.closest && !t.closest('[data-neu-press-tap]')) {
        // a field keeps its keys (L is a letter there)
        if (t.closest('input, select, textarea, [contenteditable]:not([contenteditable="false"])')) return;
        // a control Enter already presses keeps its own Enter; a picked answer (a radio) is the one exception:
        // Enter there confirms the pick, the way the lit key under it does
        if (isEnter && t.closest(TYPING) && !t.matches('[role="radio"]')) return;
      }
      const key = document.querySelector(LIT_KEY);
      if (!key || !key.getClientRects().length) return;
      e.preventDefault();
      if (isEnter) key.click(); else laterRef.current();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [active]);
  return has ? (
    <p className="neu-dn-keys" data-dn-keys ref={wrap}>
      <span className="neu-dn-hint" data-dn-hint="enter" aria-hidden="true"><kbd><Glyph name="enter" /></kbd>does it</span>
      {later && <button type="button" className="neu-dn-hint" data-dn-hint="later" aria-keyshortcuts="L" onClick={later}><kbd>L</kbd>later</button>}
    </p>
  ) : null;
}

export function NeuDnTiles({ session, waiting }) {
  if (!session && !waiting) return null;
  const tile = (key, title, n, words) => (
    <div className="neu-dn-tile" data-dn-tile={key} key={key}>
      <span className="neu-dn-tile-h"><span className="neu-dn-tile-t" data-dn-tile-t>{title}</span><span className="neu-dn-tile-n" data-dn-tile-n>{n}</span></span>
      <small>{words}</small>
    </div>
  );
  return (
    <div className="neu-dn-tiles" data-dn-tiles>
      {session && tile('session', 'Today’s session', session.n,
        session.n > 0 ? <>due today{session.late > 0 ? <> · <Ref to={session.lateTo || 'tasks'}>{session.late} late</Ref></> : null}</>
          : session.late > 0 ? <Ref to={session.lateTo || 'tasks'}>{session.late} late</Ref> : 'nothing due today')}
      {waiting && tile('waiting', 'Waiting on others', waiting.n,
        waiting.n > 0 ? (waiting.pieces ? waiting.pieces.map((p, i) => <Fragment key={p.to}>{i ? ', ' : ''}<Ref to={p.to}>{p.word}</Ref></Fragment>) : waiting.words) : 'no one to wait on')}
    </div>
  );
}
