// ─── THE INVITE CARD IS THE EDITOR (the depth look, ?neu=1; canvas IV0–IV7) ──
// Under the flag, "Design your invite" is the card itself, not a form beside it:
//   tap a part to change it   the words (IV2), who it's from (IV6: Hosted by,
//                             the photo, how guests reach you) and Replies by
//   swipe for the next look   the 16 looks, in lib/inviteLooks's order, as
//                             "N of 16 looks" over the look's name (IV3);
//                             pinch, or the quiet "See all 16", shows the grid
//   hold to turn it over      the back (IV4): the layout, which colour is the
//                             paper, Replies by, Artwork
// A paper carries Foil and Finish keys (IV5: lookFoils, lookFinishes). What is
// missing and optional sits ON the card as a dashed socket ("Replies by +",
// "+ How guests reach you"); a missing day, time or place sits there too, in
// the needs-you light. One lit key under the card: "Looks right".
// NOTHING IS INVENTED: every control saves through the same edit the plain page
// uses (lib/inviteDesign inviteDesignEdit, lib/guestEdits replyByEdit), the
// looks are lib/inviteLooks's, and the card is the guest's own page in the
// preview frame (InviteV2, same-origin), never a drawing of it.
// Off the flag this file is never reached (InviteDesignPage renders the plain page).
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { inviteLooks, lookIndexFor, lookColors, lookArrangements, lookFoils, lookFinishes, sameLook } from '@app/lib/inviteLooks';
import { parseInviteStyle } from '@app/lib/inviteTone';
import { suggestedInviteLine, INVITE_MESSAGE_MAX } from '@app/lib/inviteDeck';
import { hostNameFor } from '@app/lib/hostNameFor';
import { contactForStore, contactProblem, formatPhoneUS } from '@app/lib/contactFormat';
import { inviteDesignEdit, storedInviteMessage, INVITE_LAYOUTS } from '@app/lib/inviteDesign';
import { replyByEdit, clearReplyByEdit, replyByProblem } from '@app/lib/guestEdits';
import { readProfile } from '@app/guestsKit/sendKit.jsx';
import { useKitHost } from '@app/guestsKit/kitHost.js';
import Sheet from '@app/guestsKit/Sheet.jsx';
import { SEND_HOLD_MS, holdProgress } from './neuMode.js';

export const GUEST_W = 390;                  // the page a guest opens is drawn at a phone's width
const TRY = '~neu';                          // the card's own frame id, so a look tried on never reaches the saved plan's frame
const STEP_MIN = 40;                         // a sideways drag past this steps one look
const PINCH_IN = 0.78;                       // two fingers closing to this much of where they began is a pinch

/** The invite step's picture needs the same hand-over the Your invite frame uses (src/guestsKit/InvitePreview). */
export const handToTheCardFrame = (plan) => {
  try {
    if (typeof window === 'undefined' || !plan || plan.id == null) return;
    (window.__ngwInvitePreviewPlans = window.__ngwInvitePreviewPlans || {})[String(plan.id) + TRY] = plan;
  } catch { /* the frame falls back to the saved list */ }
};

const longDay = (iso) => { try { return new Date(String(iso).slice(0, 10) + 'T12:00:00').toLocaleDateString(undefined, { weekday: 'short', month: 'short', day: 'numeric' }); } catch { return String(iso || ''); } };

/** The guest's page (its face), drawn whole and scaled to the room; or at a fixed width, cropped to `crop` px high
 *  (the step's small picture; the words view, which keeps `focus` in view while she types). */
export function NeuCardPicture({ plan, room, width, crop, focus, src, plain, title = 'The page guests open', onBox }) {
  handToTheCardFrame(plan);
  const key = useMemo(() => { try { return JSON.stringify(plan); } catch { return String(Math.random()); } }, [plan]);
  const wrap = useRef(null);
  const [box, setBox] = useState(null);                 // { h: the page's height, s: its scale, top: where `focus` sits }
  const roomRef = useRef(room); roomRef.current = room;
  const onBoxRef = useRef(onBox); onBoxRef.current = onBox;
  const rw = room ? room.w : 0, rh = room ? room.h : 0;
  const fixed = !!width;
  useEffect(() => {
    if ((!fixed && !roomRef.current) || (fixed && !focus)) return undefined;
    const ifr = wrap.current && wrap.current.querySelector('iframe');
    if (!ifr) return undefined;
    let raf = 0; let ro = null;
    const measure = () => {
      const d = ifr.contentDocument; const root = d && d.getElementById('root');
      const r = roomRef.current;
      if (!root || !d.querySelector('.inv2-sheet')) return;
      const h = Math.ceil(root.getBoundingClientRect().height);
      if (!h) return;
      if (fixed) {
        const f = focus ? d.querySelector(focus) : null;
        const top = f ? Math.round(f.getBoundingClientRect().top) : 0;
        setBox((b) => (b && b.h === h && b.top === top ? b : { h, s: width / GUEST_W, top }));
        return;
      }
      if (!r || !(r.h > 0) || !(r.w > 0)) return;
      const s = Math.max(0.1, Math.min(1, r.h / h, r.w / GUEST_W));
      setBox((b) => (b && b.h === h && Math.abs(b.s - s) < 0.002 ? b : { h, s }));
    };
    const soon = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(measure); };
    const watch = () => {
      try {
        if (ro) ro.disconnect();
        const W = ifr.contentWindow; const root = ifr.contentDocument && ifr.contentDocument.getElementById('root');
        if (W && W.ResizeObserver && root) { ro = new W.ResizeObserver(soon); ro.observe(root); }
      } catch { /* measured on load and resize instead */ }
      soon();
    };
    ifr.addEventListener('load', watch);
    if (ifr.contentDocument && ifr.contentDocument.readyState === 'complete') watch();
    soon();
    return () => { cancelAnimationFrame(raf); if (ro) ro.disconnect(); ifr.removeEventListener('load', watch); };
  }, [key, rw, rh, fixed, width, focus]);
  const scaled = !fixed && box;
  useEffect(() => { if (onBoxRef.current) onBoxRef.current(scaled ? { w: Math.round(GUEST_W * box.s), h: Math.round(box.h * box.s), s: box.s } : null); }, [scaled, box]);
  // The frame is its own document: it has the invite's palette but not the depth look's status lights, so hand them over.
  useEffect(() => {
    const ifr = wrap.current && wrap.current.querySelector('iframe');
    if (!ifr) return undefined;
    const lend = () => {
      try {
        const from = getComputedStyle(document.documentElement); const to = ifr.contentDocument.documentElement.style;
        ['--neu-status-now', '--neu-status-needs'].forEach((v) => to.setProperty(v, from.getPropertyValue(v)));
      } catch { /* the sockets keep their ink */ }
    };
    ifr.addEventListener('load', lend); lend();
    return () => ifr.removeEventListener('load', lend);
  }, [key]);
  const s = fixed ? width / GUEST_W : (box ? box.s : 0.5);
  const pageH = box ? box.h : (fixed ? 1000 : 900);
  const frame = fixed
    ? { width, height: crop || Math.round(pageH * s) }
    : { width: Math.round(GUEST_W * s), height: Math.round(pageH * s) };
  // keep the part she is writing in view: the page slides up until it sits a third of the way down
  const slide = fixed && focus && box && crop ? Math.max(0, Math.min(box.h * s - crop, box.top * s - crop * 0.3)) : 0;
  const id = String(plan.id) + TRY;
  return (
    <div ref={wrap} className="neu-iv-pic" style={frame} data-neu-card-picture data-fit={fixed ? 'fixed' : (scaled ? 'whole' : 'measuring')}>
      <iframe key={key} title={title} tabIndex={-1} aria-hidden="true" loading="lazy" src={(src ? src(id) : './?invite-preview=' + encodeURIComponent(id)) + (plain ? '&edit=card' : '&edit=1')}
        style={{ width: GUEST_W, height: pageH, transform: 'scale(' + s + ')', transformOrigin: '0 0', marginTop: slide ? -Math.round(slide) : undefined }} />
    </div>
  );
}

/** FULL SIZE (owner 12/10 13:57: "need a way to enlarge views, details don't show well on phone"). The guest's
 *  page at its real width over the whole screen, scrolled like a guest scrolls it, pinch to look closer. One
 *  key closes it. Used wherever the card is shown small: the design page and the Next step's picture. */
export function NeuCardFull({ plan, src, onClose, title = 'Your invite, full size' }) {
  handToTheCardFrame(plan);
  const id = String(plan.id) + TRY;
  const done = useRef(null);
  useEffect(() => {
    try { done.current && done.current.focus({ preventScroll: true }); } catch { /* focus is a nicety */ }
    const esc = (e) => { if (e.key === 'Escape') onClose(); };
    window.addEventListener('keydown', esc);
    const prev = document.body.style.overflow; document.body.style.overflow = 'hidden';
    return () => { window.removeEventListener('keydown', esc); document.body.style.overflow = prev; };
  }, [onClose]);
  if (typeof document === 'undefined') return null;
  return createPortal(
    <div data-neu="1" className="neu-ivfull" role="dialog" aria-modal="true" aria-label={title} data-iv-full>
      <div className="neu-ivfull-head">
        <span className="neu-ivfull-t">{title}</span>
        <button ref={done} type="button" className="neu-ivfull-done" data-iv-full-done onClick={onClose}>Done</button>
      </div>
      <iframe className="neu-ivfull-page" title="The page guests open" src={(src ? src(id) : './?invite-preview=' + encodeURIComponent(id)) + '&edit=card'} />
      <p className="neu-ivfull-hint">Scroll it as a guest would · pinch to look closer</p>
    </div>,
    document.body
  );
}

// A schematic of each layout, drawn in the look's own colours (the app's Tile pattern: nothing is rendered twice).
function LayoutThumb({ kind, c }) {
  return (
    <svg className="neu-iv-thumb" viewBox="0 0 76 56" aria-hidden="true">
      <rect x="0.5" y="0.5" width="75" height="55" rx="7" fill={c.paper} stroke={c.line || c.ink} />
      {kind === 'glance' ? (<>
        <rect x="10" y="9" width="40" height="5" rx="2.5" fill={c.ink} />
        {[20, 28, 36].map((y) => (<g key={y}>
          <rect x="10" y={y} width="14" height="3" rx="1.5" fill={c.ink} opacity=".45" />
          <rect x="34" y={y} width="30" height="3" rx="1.5" fill={c.ink} />
          <rect x="10" y={y + 5} width="54" height="0.8" fill={c.ink} opacity=".25" />
        </g>))}
        <rect x="22" y="46" width="32" height="6" rx="3" fill={c.accent} />
      </>) : (<>
        <rect x="26" y="8" width="24" height="2.5" rx="1.2" fill={c.ink} opacity=".5" />
        <rect x="14" y="14" width="48" height="6" rx="3" fill={c.ink} />
        <rect x="22" y="24" width="32" height="3" rx="1.5" fill={c.ink} opacity=".55" />
        <rect x="32" y="31" width="12" height="1.4" rx="0.7" fill={c.accent} />
        <rect x="20" y="36" width="36" height="3" rx="1.5" fill={c.ink} opacity=".8" />
        <rect x="22" y="46" width="32" height="6" rx="3" fill={c.accent} />
      </>)}
    </svg>
  );
}

function LookTile({ c }) {
  return (
    <svg className="neu-iv-tile-sw" viewBox="0 0 60 44" aria-hidden="true">
      <rect x="0.5" y="0.5" width="59" height="43" rx="6" fill={c.paper} stroke={c.line || c.ink} />
      <rect x="10" y="12" width="40" height="5" rx="2.5" fill={c.ink} />
      <rect x="16" y="22" width="28" height="3" rx="1.5" fill={c.ink} opacity=".55" />
      <rect x="18" y="30" width="24" height="7" rx="3.5" fill={c.accent} />
    </svg>
  );
}

const chev = (d) => <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true"><path d={d} fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;

export default function NeuInviteDesign({ ev, save, status, backRow, onBack, backTo }) {
  const [full, setFull] = useState(false);
  const kitHost = useKitHost();
  const profile = useMemo(readProfile, []);
  const suggestion = useMemo(() => suggestedInviteLine(ev), [ev]);
  const looks = useMemo(() => inviteLooks(ev), [ev]);
  const n = looks.length;
  const current = lookIndexFor(looks, ev.inviteStyle);

  // ── the look on the card: held by its look, not its place (as the plain deck does)
  const [want, setWant] = useState(() => looks[current].value);
  const exact = looks.findIndex((l) => l.value === want);
  const shown = exact >= 0 ? exact : lookIndexFor(looks, want);
  const goTo = (i) => setWant(looks[Math.min(n - 1, Math.max(0, i))].value);
  const go = (d) => goTo(shown + d);
  const card = looks[shown];
  const w = parseInviteStyle(want), c = parseInviteStyle(card.value);
  const keyed = (k) => k === 'palette' || k === 'paper';
  const look = keyed(c.kind) && w.kind === c.kind && w.key === c.key ? { ...card, value: want } : card;
  const hers = sameLook(look.value, ev.inviteStyle);
  const st = parseInviteStyle(ev.inviteStyle);
  const ownPalette = keyed(c.kind) && st.kind === c.kind && st.key === c.key;
  const arrangements = lookArrangements(look.value);
  const foils = lookFoils(look.value);
  const finishes = lookFinishes(look.value);
  const isPaper = foils.length > 0;
  const colors = lookColors(ev, look.value);
  const layout = ev.inviteLayout === 'glance' ? 'glance' : 'classic';
  const crestOff = ev.inviteCrest === 'off';

  // ── what she is looking at: the front, the words, the back
  const [view, setView] = useState('front');
  const [flip, setFlip] = useState(0);                     // bumps on each turn, so the flip plays
  const turn = (to) => { setView(to); setFlip((f) => f + 1); };
  const [grid, setGrid] = useState(false);
  const [sheet, setSheet] = useState(null);               // 'who' | 'replyby'
  const [whoFocus, setWhoFocus] = useState(null);
  const [problem, setProblem] = useState('');

  // ── saving: the same edit the plain page makes
  const put = (fields, extra) => {
    const ed = inviteDesignEdit(ev, fields);
    if (ed.error) { setProblem(ed.error); return false; }
    setProblem('');
    save(extra ? { ...ed, patch: { ...ed.patch, ...extra } } : ed);
    return true;
  };
  const pickColors = (v) => { setWant(v); if (ownPalette) put({ inviteStyle: v }); };
  const looksRight = () => {
    const at = new Date().toISOString();
    if (hers) save({ patch: { inviteLooksRightAt: at }, msg: 'Your invite looks right. Anyone with your link sees it.' });
    else put({ inviteStyle: look.value }, { inviteLooksRightAt: at });
    if (onBack) onBack();
  };

  // ── the words (IV2)
  const [message, setMessage] = useState(() => String(ev.deckLine || '').trim() || suggestion);
  const [typed, setTyped] = useState(message);             // what the card wears, a beat behind the keys
  useEffect(() => { const t = setTimeout(() => setTyped(message), 450); return () => clearTimeout(t); }, [message]);
  const [host, setHost] = useState(() => hostNameFor(ev, profile) || '');
  const first = String(host || '').trim().split(/\s+/)[0] || 'you';
  const hisWords = !!storedInviteMessage(ev, message);

  // ── who it's from (IV6)
  const [contact, setContact] = useState(String(ev.hostContact || ''));
  const [contactEditing, setContactEditing] = useState(false);
  const [contactLeft, setContactLeft] = useState(false);
  const contactWhy = contactLeft ? contactProblem(contact) : null;
  const contactShown = contactEditing || contact.includes('@') ? contact : formatPhoneUS(contact);

  // ── the card on screen: the plan wearing the look and the words being typed
  const plan = useMemo(() => ({ ...ev, inviteStyle: look.value, ...(view === 'message' ? { deckLine: storedInviteMessage(ev, typed) } : null) }), [ev, look.value, view, typed]);

  // ── the room the card gets: what the stage leaves, measured
  const stage = useRef(null);
  const [room, setRoom] = useState(null);
  const [cardBox, setCardBox] = useState(null);
  useEffect(() => {
    const el = stage.current;
    if (!el) return undefined;
    const read = () => setRoom({ w: Math.max(120, el.clientWidth - 120), h: Math.max(200, el.clientHeight - 6) });
    read();
    let ro = null;
    try { ro = new ResizeObserver(read); ro.observe(el); } catch { window.addEventListener('resize', read); }
    return () => { if (ro) ro.disconnect(); window.removeEventListener('resize', read); };
  }, [view, isPaper]);
  const cardW0 = cardBox ? cardBox.w : 0;
  // ── opening a part of the card
  const open = useCallback((k) => {
    if (k === 'message') setView('message');
    else if (k === 'who') { setWhoFocus(null); setSheet('who'); }
    else if (k === 'contact') { setWhoFocus('contact'); setSheet('who'); }
    else if (k === 'replyby') setSheet('replyby');
    else if (k === 'day' && kitHost && kitHost.date) kitHost.date();
    else if (k === 'place' && kitHost && kitHost.venue) kitHost.venue();
  }, [kitHost]);

  // ── the three gestures, on the card
  const pic = useRef(null);
  const [dx, setDx] = useState(0);
  const [hold, setHold] = useState(0);
  const g = useRef(null); const pts = useRef(new Map()); const raf = useRef(0);
  const stopHold = () => { cancelAnimationFrame(raf.current); setHold(0); };
  const tickHold = (t) => {
    const s = g.current; if (!s || s.dead) return;
    const p = holdProgress(t - s.t0, SEND_HOLD_MS);
    setHold(p);
    if (p >= 1) { s.dead = true; s.held = true; setHold(0); try { if (navigator.vibrate) navigator.vibrate(12); } catch { /* no haptics here */ } turn('back'); return; }
    raf.current = requestAnimationFrame(tickHold);
  };
  const hitAt = (x, y) => {
    const ifr = pic.current && pic.current.querySelector('iframe');
    const d = ifr && ifr.contentDocument;
    if (!d) return null;
    const r = ifr.getBoundingClientRect(); const sc = r.width / GUEST_W;
    if (!(sc > 0)) return null;
    // a finger is wider than a 7px line of type: look a little around the touch too
    for (const [ox, oy] of [[0, 0], [0, -12], [0, 12], [-12, 0], [12, 0], [0, -22], [0, 22]]) {
      const el = d.elementFromPoint((x + ox - r.left) / sc, (y + oy - r.top) / sc);
      const t = el && el.closest ? el.closest('[data-edit], .inv2-hp') : null;
      if (t) return t.getAttribute('data-edit') || 'who';
    }
    return null;
  };
  const down = (e) => {
    if (e.pointerType === 'mouse' && e.button !== 0) return;
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.current.size === 1) {
      g.current = { x: e.clientX, y: e.clientY, t0: performance.now(), moved: false, side: null, dead: false, held: false, pinch: 0 };
      raf.current = requestAnimationFrame(tickHold);
    } else if (pts.current.size === 2 && g.current) {
      const [a, b] = [...pts.current.values()];
      g.current.pinch = Math.hypot(a.x - b.x, a.y - b.y) || 1; g.current.moved = true; g.current.dead = true; stopHold(); setDx(0);
    }
    try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* old browser */ }
  };
  const move = (e) => {
    const s = g.current; if (!s || !pts.current.has(e.pointerId)) return;
    pts.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    if (pts.current.size === 2 && s.pinch) {
      const [a, b] = [...pts.current.values()];
      if (Math.hypot(a.x - b.x, a.y - b.y) / s.pinch < PINCH_IN) { s.pinch = 0; setGrid(true); }
      return;
    }
    if (s.dead) return;
    const ddx = e.clientX - s.x, ddy = e.clientY - s.y;
    if (Math.abs(ddx) > 8 || Math.abs(ddy) > 8) {
      if (!s.moved) { s.moved = true; stopHold(); }
      if (s.side == null) s.side = Math.abs(ddx) > Math.abs(ddy);
      if (s.side) setDx(ddx);
    }
  };
  const up = (e) => {
    const s = g.current;
    pts.current.delete(e.pointerId);
    if (!s) return;
    if (pts.current.size > 0) return;
    g.current = null; stopHold();
    const was = dx; setDx(0);
    if (s.held || s.pinch === 0 && s.dead && s.moved) return;
    if (s.side) { const need = Math.min(STEP_MIN, Math.max(24, (cardBox ? cardBox.w : 120) / 3)); if (was <= -need) go(1); else if (was >= need) go(-1); return; }
    if (!s.moved && !s.dead) { const k = hitAt(e.clientX, e.clientY); if (k) open(k); }
  };
  const cancel = (e) => { pts.current.delete(e.pointerId); g.current = null; stopHold(); setDx(0); };
  useEffect(() => () => cancelAnimationFrame(raf.current), []);

  // ← → step a look, from the page and never from a field or a sheet
  const keys = useRef(null);
  keys.current = (e) => {
    if (view !== 'front' || sheet || grid || e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey) return;
    const a = document.activeElement;
    if (a && (a.tagName === 'INPUT' || a.tagName === 'TEXTAREA' || a.isContentEditable)) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); } else if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
  };
  useEffect(() => { const on = (e) => keys.current(e); window.addEventListener('keydown', on); return () => window.removeEventListener('keydown', on); }, []);

  // ── the back's hold, to turn it over again
  const [bHold, setBHold] = useState(0);
  const bRaf = useRef(0); const bStart = useRef(null);
  const bTick = (t) => {
    if (bStart.current == null) return;
    const p = holdProgress(t - bStart.current, SEND_HOLD_MS);
    setBHold(p);
    if (p >= 1) { bStart.current = null; setBHold(0); turn('front'); return; }
    bRaf.current = requestAnimationFrame(bTick);
  };
  const bBegin = () => { if (bStart.current != null) return; bStart.current = performance.now(); bRaf.current = requestAnimationFrame(bTick); };
  const bEnd = () => { cancelAnimationFrame(bRaf.current); bStart.current = null; setBHold(0); };
  useEffect(() => () => cancelAnimationFrame(bRaf.current), []);

  // ── the words of the page
  const eyebrow = view === 'back' ? 'The back of the card'
    : view === 'message' ? 'Your message'
    : hers && !ev.inviteLooksRightAt ? 'Your invite · made for you'
    : hers ? 'Your invite · ' + (ev.inviteLooksRightAt ? 'looks right' : 'made for you')
    : (shown + 1) + ' of ' + n + ' looks' + (isPaper ? ' · a paper' : '');
  const title = view === 'back' ? 'How it’s laid out' : view === 'message' ? 'In your words' : hers ? 'Does it look right?' : look.name;
  const back = view === 'front' ? backRow
    : <div className="navbar"><button className="backbtn" onClick={() => turn('front')} aria-label="Back to your card">{chev('M15 6l-6 6 6 6')}Your card</button></div>;

  const repliesBy = String(ev.rsvpDeadline || '').trim().slice(0, 10);
  const peekC = (i) => (i >= 0 && i < n ? lookColors(ev, looks[i].value) : null);
  const peekL = peekC(shown - 1), peekR = peekC(shown + 1);
  const cardW = cardBox ? cardBox.w : 0;

  return (<>
    <main className="view neu-iv" data-view="invite-design" data-neu-invite data-iv-view={view}>
      {back}
      {status}
      <header className="neu-iv-head">
        <span className="neu-iv-eyebrow" data-iv-eyebrow>{eyebrow}</span>
        <h1 className="neu-iv-title" data-iv-title>{title}</h1>
        <button type="button" className="neu-iv-enlarge" data-iv-fullsize aria-haspopup="dialog" aria-label="See your invite full size" onClick={() => setFull(true)}>
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M14 4h6v6M10 20H4v-6M20 4l-7 7M4 20l7-7" /></svg>
        </button>
      </header>

      {view !== 'back' && (
        <div ref={stage} className={'neu-iv-stage' + (view === 'message' ? ' is-words' : '')} data-iv-stage>
          {view === 'front' && peekL && <span className="neu-iv-peek is-l" aria-hidden="true" style={{ background: peekL.paper, right: 'calc(50% + ' + (cardW / 2 + 8) + 'px)', height: cardBox ? cardBox.h - 24 : undefined }} />}
          {view === 'front' && peekR && <span className="neu-iv-peek is-r" aria-hidden="true" style={{ background: peekR.paper, left: 'calc(50% + ' + (cardW / 2 + 8) + 'px)', height: cardBox ? cardBox.h - 24 : undefined }} />}
          <div className="neu-iv-card" key={'f' + flip} data-flip={flip ? '1' : undefined} data-iv-card data-look={look.value}
            style={{ background: colors.paper, width: view === 'message' ? undefined : (cardW0 || undefined), '--neu-iv-ink': colors.ink, '--neu-iv-paper': colors.paper, transform: dx ? 'translateX(' + dx + 'px)' : undefined, transition: dx ? 'none' : undefined, '--neu-hold': hold }}
            role="group" aria-roledescription="card" aria-label={look.name + ', ' + (shown + 1) + ' of ' + n}>
            <div className="neu-iv-face" ref={pic}>
              {view === 'message'
                ? <NeuCardPicture plan={plan} width={Math.min(300, room ? room.w + 120 - 48 : 300)} crop={room ? room.h : 220} focus="[data-invite-message]" src={kitHost && kitHost.previewSrc} />
                : <NeuCardPicture plan={plan} room={room} src={kitHost && kitHost.previewSrc} onBox={setCardBox} />}
              {view === 'front' && (
                <div className="neu-iv-hit" data-iv-hit tabIndex={0} aria-label="Your invite card. Tap a part to change it. Swipe for another look. Hold to turn it over."
                  onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={cancel} onContextMenu={(e) => e.preventDefault()} />
              )}
            </div>
            {view === 'front' && hold > 0.2 && <span className="neu-iv-holdbar" aria-hidden="true"><i style={{ transform: 'scaleX(' + hold + ')' }} /></span>}
          </div>
        </div>
      )}

      {view === 'front' && (<>
        <div className="neu-iv-dotsrow" data-iv-dotsrow>
          <button type="button" className="neu-iv-step" aria-label="Previous look" disabled={shown === 0} onClick={() => go(-1)}>{chev('M15 6l-6 6 6 6')}</button>
          <span className="neu-iv-dots" role="img" aria-label={'Look ' + (shown + 1) + ' of ' + n} data-look-dots>
            {looks.map((l, i) => <span key={l.value || 'today'} className={'neu-iv-dot' + (i === shown ? ' is-on' : '')} />)}
          </span>
          <button type="button" className="neu-iv-step" aria-label="Next look" disabled={shown === n - 1} onClick={() => go(1)}>{chev('M9 6l6 6-6 6')}</button>
        </div>
        <p className="neu-iv-hint" data-iv-hint>Tap to change · Swipe for another · Hold to turn over</p>
        {full && <NeuCardFull plan={plan} src={kitHost && kitHost.previewSrc} onClose={() => setFull(false)} />}
        <div className="neu-iv-alt" data-iv-alt>
          <button type="button" className="neu-iv-quiet" data-iv-words onClick={() => open('message')}>Your words</button>
          <button type="button" className="neu-iv-quiet" data-iv-who onClick={() => open('who')}>Who it’s from</button>
          <button type="button" className="neu-iv-quiet" data-iv-seeall aria-haspopup="dialog" onClick={() => setGrid(true)}>See all {n}</button>
          <button type="button" className="neu-iv-quiet" data-iv-turn onClick={() => turn('back')}>Turn it over</button>
        </div>

        {isPaper && (
          <div className="neu-iv-panel" data-iv-paper>
            <span className="neu-iv-lbl">Foil</span>
            <div className="neu-iv-seg" role="group" aria-label="Foil" data-foil-keys>
              {foils.map((f) => <button key={f.name} type="button" className="neu-iv-segkey" aria-pressed={sameLook(f.value, look.value)} onClick={() => pickColors(f.value)}>{f.name}</button>)}
            </div>
            <span className="neu-iv-lbl">Finish</span>
            <div className="neu-iv-seg" role="group" aria-label="Finish" data-finish-keys>
              {finishes.map((f) => <button key={f.name} type="button" className="neu-iv-segkey" aria-pressed={sameLook(f.value, look.value)} onClick={() => pickColors(f.value)}>{f.name}</button>)}
            </div>
          </div>
        )}
        {problem && <p className="fine warn" data-design-problem>{problem}</p>}
        <button type="button" className="primary neu-iv-key" data-looks-right onClick={looksRight}>Looks right</button>
      </>)}

      {view === 'message' && (
        <div className="neu-iv-words" data-iv-words>
          <div className="neu-iv-wordsrow">
            <span className="neu-iv-count num" data-message-count>{message.length} / {INVITE_MESSAGE_MAX}</span>
            <span className="neu-iv-signed" data-signed-note>{hisWords
              ? (String(host || '').trim() ? 'Signed “— ' + first + '.” These are your words.' : 'These are your words.')
              : 'Our line for this event, unsigned. Write your own and it’s signed with your name.'}</span>
            <button type="button" className="neu-iv-start" data-start-over onClick={() => { setMessage(suggestion); setTyped(suggestion); put({ message: suggestion }); }}>Start over</button>
          </div>
          <textarea className="neu-iv-field" rows={3} aria-label="Your message" maxLength={INVITE_MESSAGE_MAX} value={message} autoFocus
            onChange={(e) => setMessage(e.target.value)} onBlur={() => put({ message })} placeholder={suggestion} />
          <p className="neu-iv-fine">The first thing guests read, under your event’s name. <span className="neu-iv-count" data-msg-count>{message.length} / {INVITE_MESSAGE_MAX}</span></p>
        </div>
      )}

      {view === 'back' && (
        <div key={'b' + flip} className="neu-iv-backface" data-flip="1" data-iv-back>
          <div className="neu-iv-panel is-back">
            <div className="neu-iv-layouts" role="group" aria-label="Layout" data-layout-keys>
              {INVITE_LAYOUTS.map(([v, name]) => (
                <button key={v} type="button" className="neu-iv-lay" aria-pressed={layout === v} data-layout={v} onClick={() => { if (layout !== v) put({ inviteLayout: v }); }}>
                  <LayoutThumb kind={v} c={colors} />
                  <span className="neu-iv-layname">{name}</span>
                </button>
              ))}
            </div>
            {arrangements.length > 1 && (<>
              <span className="neu-iv-lbl">Which colour is the paper, the words, the accent</span>
              <div className="neu-iv-arr" role="group" aria-label="Colors" data-colors-keys>
                {arrangements.map((a) => (
                  <button key={a.value} type="button" className="neu-iv-swkey" aria-pressed={sameLook(a.value, look.value)} aria-label={a.name} onClick={() => pickColors(a.value)}>
                    <span className="neu-iv-sw is-paper" style={{ background: a.swatch.paper }} /><span className="neu-iv-sw" style={{ background: a.swatch.ink }} /><span className="neu-iv-sw" style={{ background: a.swatch.accent }} />
                  </button>
                ))}
              </div>
            </>)}
            <div className="neu-iv-rule" aria-hidden="true" />
            <button type="button" className="neu-iv-row" data-back-replyby onClick={() => setSheet('replyby')}>
              <span className={'neu-iv-led' + (repliesBy ? ' is-off' : '')} aria-hidden="true" />
              <span className="neu-iv-rowt"><span>Replies by</span><small>{repliesBy ? longDay(repliesBy) : 'Not set'}</small></span>
            </button>
            {kitHost && kitHost.hasArtwork && (
              <button type="button" className="neu-iv-row" data-back-artwork aria-pressed={!crestOff} onClick={() => put({ inviteCrest: crestOff ? '' : 'off' })}>
                <span className="neu-iv-led is-off" aria-hidden="true" />
                <span className="neu-iv-rowt"><span>Artwork</span><small>{crestOff ? 'Words only' : 'On the invite'}</small></span>
                <span className="neu-iv-rowa">{crestOff ? 'Put it back' : 'Take it off'}</span>
              </button>
            )}
          </div>
          {problem && <p className="fine warn" data-design-problem>{problem}</p>}
          <button type="button" className="neu-iv-turn" data-iv-turnback style={{ '--neu-hold': bHold }}
            onPointerDown={(e) => { try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* old browser */ } bBegin(); }}
            onPointerUp={bEnd} onPointerCancel={bEnd} onContextMenu={(e) => e.preventDefault()}
            onClick={(e) => { if (e.detail === 0) turn('front'); }}>
            <span className="neu-iv-turnfill" aria-hidden="true" />
            <span className="neu-iv-turnl">{bHold > 0 ? 'Keep holding' : 'Hold again to turn it back'}</span>
          </button>
        </div>
      )}
    </main>

    {grid && (
      <Sheet label="All looks" onDone={() => setGrid(false)}>
        <div className="grabber" aria-hidden="true" />
        <div className="sheethead"><h2>All {n} looks</h2><button className="link" onClick={() => setGrid(false)}>Done</button></div>
        <div className="neu-iv-grid" data-looks-grid>
          {looks.map((l, i) => (
            <button key={l.value || 'today'} type="button" className="neu-iv-tile" data-look-tile={l.value} aria-pressed={i === shown} aria-current={i === current ? 'true' : undefined}
              aria-label={l.name + (i === current ? ', on your invite' : '')} onClick={() => { goTo(i); setGrid(false); }}>
              <LookTile c={lookColors(ev, l.value)} />
              <span className="neu-iv-tname">{l.name}</span>
              {i === current && <span className="neu-iv-here" aria-hidden="true" />}
            </button>
          ))}
        </div>
      </Sheet>
    )}

    {sheet === 'who' && (
      <Sheet label="Who it’s from" onDone={() => setSheet(null)}>
        <div className="grabber" aria-hidden="true" />
        <div className="sheethead"><h2>Who it’s from</h2><button className="link" onClick={() => setSheet(null)}>Done</button></div>
        <div className="sendbody neu-iv-who" data-iv-who-sheet>
          <label className="lbl" htmlFor="neu-iv-host">Hosted by</label>
          <input id="neu-iv-host" className="gk-field" aria-label="Hosted by" maxLength={120} value={host} placeholder="Dana, or Dana & Sam"
            onChange={(e) => setHost(e.target.value)} onBlur={() => put({ hostName: host })} />
          {kitHost && kitHost.photoRow
            ? <div data-photo-row>{kitHost.photoRow(host)}</div>
            : kitHost && kitHost.photo
            ? <p className="fine"><button className="link" data-add-photo onClick={kitHost.photo}>Add a photo</button></p>
            : <p className="fine">Your photo is added in the current app for now. <a className="link" href="../hostv2/">Open the current app</a></p>}
          <label className="lbl" htmlFor="neu-iv-contact">How guests reach you</label>
          <input id="neu-iv-contact" className="gk-field" aria-label="How guests reach you" inputMode="email" maxLength={120} value={contactShown}
            autoFocus={whoFocus === 'contact'} placeholder="A cell phone number or an email" aria-invalid={problem || contactWhy ? true : undefined}
            aria-describedby={contactWhy ? 'neu-iv-contact-problem' : undefined} data-contact-kind="contact"
            onFocus={() => setContactEditing(true)}
            onChange={(e) => setContact(e.target.value)}
            onBlur={() => { const saved = contactForStore(contact); setContactEditing(false); setContactLeft(true); setContact(saved); put({ hostContact: saved }); }} />
          {contactWhy ? <p className="fine warn" id="neu-iv-contact-problem" role="status" data-contact-problem="contact" data-design-problem>{contactWhy}</p>
            : problem ? <p className="fine warn" data-design-problem>{problem}</p>
            : <p className="fine">Shows as a “Message {first}” link. Your number is never printed on the invite.</p>}
        </div>
      </Sheet>
    )}

    {sheet === 'replyby' && (
      <ReplyBySheet ev={ev} save={save} onDone={() => setSheet(null)} />
    )}
  </>);
}

// Replies by: the same field, check and edit as the Rules page's (lib/guestEdits).
function ReplyBySheet({ ev, save, onDone }) {
  const [problem, setProblem] = useState('');
  const replyBy = String(ev.rsvpDeadline || '').trim().slice(0, 10);
  const pick = (iso) => {
    if (!iso) return;
    const why = replyByProblem(ev, iso);
    setProblem(why || '');
    if (!why) save(replyByEdit(iso));
  };
  return (
    <Sheet label="Replies by" onDone={onDone}>
      <div className="grabber" aria-hidden="true" />
      <div className="sheethead"><h2>Replies by</h2><button className="link" onClick={onDone}>Done</button></div>
      <div className="sendbody" data-iv-replyby-sheet>
        <div className="addrow" data-reply-by>
          <input className="gk-field" type="date" aria-label="Replies by" value={replyBy} max={String(ev.date || '').slice(0, 10) || undefined}
            onChange={(e) => pick(e.target.value)} />
          {replyBy && <button className="link" data-reply-by-clear onClick={() => { setProblem(''); save(clearReplyByEdit()); }}>Take it off</button>}
        </div>
        {problem ? <p className="fine warn" data-reply-by-problem>{problem}</p>
          : <p className="fine">{replyBy ? 'Your invite asks for replies by then, and the nudges read it.' : 'No reply-by date shows on your invite until you set one.'}</p>}
      </div>
    </Sheet>
  );
}
