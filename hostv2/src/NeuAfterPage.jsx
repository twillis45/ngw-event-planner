// ─── AFTER IN THE DEPTH LOOK (?neu=1; canvas AF0–AF6, owner 12/12/2026) ──────────────────────────────────────
// How it landed, one question per screen, drawn the way the canvas draws it and not as the old page re-skinned:
//   AF1 the count on a keypad          AF2 the guests as tokens that carry a gift   AF3 the thank-you run (ThanksSheet's deck)
//   AF4 the recap, drafted on the step, ONE tap puts it on the invite link (owner 12/12/2026 reversed ruling E2, preview-then-publish)
//   AF5 one lesson          AF6 every step done, each a well
// Nothing here owns a fact or a write. The steps and their done rules are lib/afterPart's (afterPathState, AFTER_PART);
// the count and the lesson go through AfterPage's own writers (passed in), guests through the shell's writeGuest, the
// recap through patchEvent, the money rows are AfterPage's. The canvas shows the count first; the app's own path puts it
// third (owner ruling Q4, lib/afterPart): this page SHOWS the canvas order and keeps the app's done rules.
// Every step is a module-level component (not one made inside a render): an input's focus must survive the page
// re-rendering on a save (#417, the gift amount that was never stored).
import { Fragment, useEffect, useRef, useState } from 'react';
import { isSolemnEvent } from '@app/lib/solemn';
import { Glyph } from './glyphs';
import AfterGuestLines from './AfterGuestLines.jsx';
import { NeuVenueKick } from './NeuVenuePage.jsx';
import { afterPathState, AFTER_PART, afterOpenStep } from '@app/lib/afterPart';
import { giftCashTotal, isAbsentGiver } from '@app/lib/giftLog';
import { draftRecap } from '@app/lib/doItForMe';
import { getLesson } from '@app/lib/eventMemory';
import { useHandoff } from './NeuHandoff.js';
import { announce } from './neuAnnounce.js';
import { getEventSyncStatus, SYNC_STATUS } from '@app/lib/api/syncState';
import { STATUS } from './statusLegend.js';
import { useBx, BxPair, BxPane } from './NeuBx.jsx';
import { useIpadP } from './NeuIpadP.jsx';
import TOK from './neuTokens.json';
import { MONEY_HINT, typedMoney } from '@app/lib/vendorMoney';

const ORDER = ['turnout', 'thanks', 'recap', 'lesson'];
const MARK = TOK.glyph.size.mark;
const led = <i className="neu-led" aria-hidden="true" />;
const named = (g) => !!(g && String(g.name || '').trim());
const initials = (n) => String(n || '').trim().split(/\s+/).slice(0, 2).map((w) => w[0] || '').join('').toUpperCase();
// After a write that raises an Undo, the keyboard's place goes to that Undo (the control that was pressed may be gone: the step moves on).
const SWIPE = TOK.size.swipe;
const SLOP = TOK.size.swipeSlop;
const first = (n) => String(n || '').trim().split(/\s+/)[0] || '';
// A REPEAT TAP DOES NOT FALL THROUGH TO THE NEXT STEP'S LIT KEY (reviewer 12/12: the second tap of a quick double-tap on "Mark all"
// landed on the recap's Publish key and put the recap on the guest invite link). While the next step is still arriving (the
// handoff's own times: the card blooms for bloom/2, then the step rises over settle), a pointer tap on a lit key within one tap
// size of the tap that moved the page on is that same finger again and is ignored. A tap elsewhere, a later tap, and the keyboard
// (a click with no pointer, detail 0) go through.
const SETTLE = TOK.motion.dur.bloom / 2 + TOK.motion.dur.settle;
const TAP_R = TOK.size.tap;

// A FAILED SAVE TO THE ACCOUNT IS SAID, QUIETLY (reviewer 12/12: offline, "Marked 5 thanked" reached the toast and the failed sync said nothing).
// This reads the one sync record (lib/api/syncState) and writes nothing. It speaks only when the record says a write to the account
// genuinely failed (sync-failed), or is waiting while the phone is offline. A plan that is only ever on this device has no account
// write to fail, so it says nothing: "Marked 5 thanked" is true there (it is saved on the device).
const syncSaid = (event) => {
  let st = null;
  try { st = getEventSyncStatus(event); } catch { st = null; }
  const offline = typeof navigator !== 'undefined' && navigator.onLine === false;
  if (st === SYNC_STATUS.SYNC_FAILED) return 'Saved on this device. We couldn’t reach your account, and we’ll try again.';
  if (st === SYNC_STATUS.PENDING && offline) return 'Saved on this device. You’re offline, so your account will catch up when you’re back.';
  return '';
};
function SyncLine({ event }) {
  const [line, setLine] = useState(() => syncSaid(event));
  const told = useRef('');
  useEffect(() => {
    const read = () => setLine(syncSaid(event));
    read();
    const t = setInterval(read, 2500);
    window.addEventListener('online', read); window.addEventListener('offline', read);
    return () => { clearInterval(t); window.removeEventListener('online', read); window.removeEventListener('offline', read); };
  }, [event]);
  useEffect(() => { if (line && told.current !== line) announce(line); told.current = line; }, [line]);
  return line ? <p className="neu-af-fine" data-sync-line>{line}</p> : null;
}

function Hero({ title, sub, children }) {
  return (
    <div className="neu-af-hero">
      <h2 className="neu-af-q">{title}</h2>
      {sub ? <p className="neu-af-sub">{sub}</p> : null}
      {children}
    </div>
  );
}

// AF1 · one number, once: a carved number between two round keys. The phone's own numeric keyboard types it (tap the
// number); the keys step it. It starts EMPTY with the planned count dim; the lit key says "All N came" until the number is
// touched (the host's own claim in one tap, named), then "Record it". Recording is applyReconciliation, once per event.
// A recorded count can be wrong after the Undo notice has gone: "Change the count" reopens the picker, prefilled, and recording
// again replaces the same event's observation in place (applyReconciliation is idempotent by event), with its own Undo.
function TurnoutStep({ s, planned, record }) {
  const [v, setV] = useState('');
  const [editing, setEditing] = useState(false);
  // focus follows the control that goes: "Change the count" opens the field, and recording again brings the button back
  const inputRef = useRef(null);
  const changeRef = useRef(null);
  const back = useRef(false);
  useEffect(() => { if (editing && inputRef.current) inputRef.current.focus({ preventScroll: true }); }, [editing]);
  // a frame later: Enter is still being pressed, and a key that lands on a button as it takes focus would press it (it reopened the field)
  useEffect(() => { if (back.current && changeRef.current) { back.current = false; requestAnimationFrame(() => { if (changeRef.current) changeRef.current.focus({ preventScroll: true }); }); } });
  if (s.reconciled && !editing) {
    return (
      <Hero title={s.actual != null ? s.actual + ' came.' : 'Turnout recorded.'} sub="Turnout recorded — the next plan sizes smarter for it.">
        <button type="button" className="neu-af-key" data-turnout-change ref={changeRef} onClick={() => { setV(s.actual != null ? String(s.actual) : ''); setEditing(true); }}>Change the count</button>
      </Hero>
    );
  }
  const go = (n) => { back.current = editing; record(n); setEditing(false); };
  const step = (d) => setV((cur) => String(Math.min(9999, Math.max(0, (cur === '' ? planned : Number(cur)) + d))));
  return (
    <Hero title="How many came?">
      <div className="neu-af-stepper">
        <button type="button" className="neu-af-key is-round" aria-label="One fewer" onClick={() => step(-1)}>–</button>
        <input className="neu-af-count" ref={inputRef} inputMode="numeric" pattern="[0-9]*" autoComplete="off" aria-label="Number who came"
          placeholder={String(planned)} value={v}
          onChange={(e) => setV(e.target.value.replace(/\D/g, '').slice(0, 4))}
          onKeyDown={(e) => { if (e.key === 'Enter' && v !== '') go(Number(v)); }} />
        <button type="button" className="neu-af-key is-round" aria-label="One more" onClick={() => step(1)}>+</button>
      </div>
      {/* Untouched, the lit key SAYS the claim ("All 6 came") and records it: the host's own statement in one tap, never the plan's
          guess taken silently. Once the number moves it reads "Record it". */}
      <button type="button" className="neu-af-cta" data-turnout-record onClick={() => go(v === '' ? planned : Number(v))}>{led}{editing ? 'Update it' : v === '' ? 'All ' + planned + ' came' : 'Record it'}</button>
      {editing ? <button type="button" className="neu-af-plain" onClick={() => setEditing(false)}>Keep it as is</button> : null}
      <p className="neu-af-fine">{planned + ' planned' + (s.yes ? ' · ' + s.yes + ' said yes' : '') + '. One number, once: your next plan sizes the food and chairs from it.'}</p>
    </Hero>
  );
}

// A guest as a token: initials, a light (thanked), and a gift badge when a gift is logged. In Thanked mode it also swipes
// (owner 12/12/2026): right thanks, left skips, past a distance from neuTokens (size.swipe). The drag picks its axis after a small
// slop (size.swipeSlop) and a vertical one is left to the page, so it never fights a scroll (touch-action: pan-y). A swipe is never
// the only way: a tap thanks (aria-pressed), Shift+ArrowRight thanks, Shift+ArrowLeft skips
// (plain arrows move between guests: the tray is one tab stop).
function Token({ x, pressed, onPick, onSwipe, tabIndex, onFocus }) {
  const { g } = x;
  const thanked = g.thankYouSent === true;
  const skipped = !thanked && g.thankYouSkipped === true;
  const drag = useRef(null);
  const dragged = useRef(false);
  const reset = (el) => { drag.current = null; if (el) el.style.removeProperty('--neu-swipe'); };
  const down = (e) => {
    dragged.current = false;
    if (!onSwipe || (e.pointerType === 'mouse' && e.button !== 0)) return;
    drag.current = { x: e.clientX, y: e.clientY, id: e.pointerId, axis: null };
  };
  const move = (e) => {
    const d = drag.current;
    if (!d || e.pointerId !== d.id) return;
    const dx = e.clientX - d.x, dy = e.clientY - d.y;
    if (!d.axis) {
      if (Math.abs(dx) < SLOP && Math.abs(dy) < SLOP) return;
      d.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y';
      dragged.current = true;                       // past the slop it is a drag, not a tap
      if (d.axis === 'x') { try { e.currentTarget.setPointerCapture(e.pointerId); } catch { /* the drag still reads */ } }
    }
    if (d.axis !== 'x') return;
    e.currentTarget.style.setProperty('--neu-swipe', Math.max(-SWIPE, Math.min(SWIPE, dx)) + 'px');
  };
  const up = (e) => {
    const d = drag.current;
    reset(e.currentTarget);
    if (d && d.axis === 'x' && Math.abs(e.clientX - d.x) >= SWIPE) onSwipe(e.clientX > d.x ? 'thank' : 'skip', x);
  };
  return (
    <button type="button" className="neu-af-token" data-skipped={skipped ? '' : undefined} aria-pressed={pressed}
      aria-label={g.name + (skipped ? ' (skipped)' : '')} aria-keyshortcuts={onSwipe ? 'Shift+ArrowRight Shift+ArrowLeft' : undefined} tabIndex={tabIndex} onFocus={onFocus}
      onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={(e) => reset(e.currentTarget)}
      onClick={() => { if (dragged.current) { dragged.current = false; return; } onPick(x.i); }}
      onKeyDown={onSwipe ? (e) => { if (e.shiftKey && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) { e.preventDefault(); e.stopPropagation(); onSwipe(e.key === 'ArrowRight' ? 'thank' : 'skip', x); } } : undefined}>
      <span className="neu-af-disc">
        {initials(g.name)}
        {thanked ? <span className="neu-af-tick" aria-hidden="true"><Glyph name="tick" tone="ok" size={14} /></span> : <i className="neu-light is-open" aria-hidden="true" />}
        {g.giftReceived ? <span className="neu-af-badge" aria-hidden="true"><Glyph name="gift" size={12} /></span> : null}
      </span>
      <span className="neu-af-name">{first(g.name)}</span>
      <span className="neu-af-word">{thanked ? 'Thanked' : skipped ? 'Skipped' : STATUS.open.word}</span>
    </button>
  );
}

// A TRAY OF TOKENS IS ONE TAB STOP (reviewer 12/12: 200 guests were 200 tab stops, with Mark all after the last). The tray is a labeled
// group; Tab lands on one token (the one that last had the keyboard), the arrows move along it, Home and End jump to its ends, and
// Enter or Space marks as a tap does. Each token keeps its name and aria-pressed.
function Tray({ label, xs, pressedOf, onPick, onSwipe }) {
  const [at, setAt] = useState(0);
  const ref = useRef(null);
  const n = xs.length;
  const stop = Math.max(0, Math.min(at, n - 1));
  const onKeyDown = (e) => {
    const k = e.key;
    if (e.shiftKey) return;
    const to = k === 'ArrowRight' || k === 'ArrowDown' ? stop + 1 : k === 'ArrowLeft' || k === 'ArrowUp' ? stop - 1 : k === 'Home' ? 0 : k === 'End' ? n - 1 : null;
    if (to == null) return;
    e.preventDefault();
    const j = Math.max(0, Math.min(n - 1, to));
    setAt(j);
    const el = ref.current && ref.current.querySelectorAll('.neu-af-token')[j];
    if (el) el.focus();
  };
  return (
    <div className="neu-af-tray" role="group" aria-label={label} ref={ref} onKeyDown={onKeyDown}>
      {xs.map((x, j) => <Token key={x.i} x={x} pressed={pressedOf(x)} onPick={() => onPick(x)} onSwipe={onSwipe} tabIndex={j === stop ? 0 : -1} onFocus={() => setAt(j)} />)}
    </div>
  );
}

// What a gift was, and what it came to: optional, typed under the tray for the guest whose gift was just marked. A gift is
// marked by tapping the token; this never has to be filled in for it to count.
function GiftFields({ x, writeGuest, toast }) {
  const { g, i } = x;
  return (
    <div className="neu-af-card" data-gift-row={g.id || i}>
      <div className="neu-af-card-head">{g.name}</div>
      <div className="neu-af-gift" key={g.id || i}>
        <input className="neu-af-field" maxLength={80} placeholder="What it was (optional)" aria-label={'What ' + g.name + ' gave'} defaultValue={g.giftWhat || ''}
          onBlur={(e) => { const v = e.target.value.trim(); if (v !== String(g.giftWhat || '')) writeGuest(i, { giftWhat: v }, null); }} />
        <input className="neu-af-field" type="text" inputMode="decimal" autoComplete="off" placeholder="$" aria-label={'Cash or card amount from ' + g.name}
          defaultValue={Number(g.giftCash) > 0 ? String(g.giftCash) : ''}
          onBlur={(e) => { const read = typedMoney(e.target.value); if (read === null) { toast(MONEY_HINT); return; } const n = Number(read); if (n !== (Number(g.giftCash) || 0)) writeGuest(i, { giftCash: n }, null); }} />
      </div>
    </div>
  );
}

// AF2 · who came, as tokens, and the fewest taps to say so (owner 12/12/2026: "always minimize clicks"). A token IS the
// control: in Thanked mode one tap marks that guest thanked (a RECORD; it sends nothing), in Gift mode one tap marks a gift
// received. "Mark all N thanked" does the whole list in ONE write, and the toast keeps its Undo. Guests who couldn't come are
// tokens too in Gift mode (one tap, not a dropdown); a dropdown only takes over past eight, where a grid would be a wall.
const MANY_ABSENT = 8;
function ThanksStep({ event, fmt, writeGuest, writeGuests, setSheet, toast }) {
  const [mode, setMode] = useState('thanks');
  const [last, setLast] = useState(null);
  const [markedAll, setMarkedAll] = useState(false);
  const all = (event.guests || []).map((g, i) => ({ g, i })).filter((x) => named(x.g));
  const yes = all.filter((x) => x.g.rsvp === 'Yes');
  // A guest she skipped stays skipped: not in Mark all's count or its write (audit DL11, 12/29/2026).
  const unthanked = yes.filter((x) => x.g.thankYouSent !== true && x.g.thankYouSkipped !== true);
  const thanked = yes.filter((x) => x.g.thankYouSent === true).length;
  const skipped = yes.length - thanked - unthanked.length;
  if (!all.length) {
    return (
      <Hero title="Write the thank-yous." sub="One note for everyone, written from your plan.">
        <button type="button" className="neu-af-cta" data-thanks-open onClick={() => setSheet({ kind: 'thanks' })}>{led}Write the thank-yous</button>
      </Hero>
    );
  }
  const gifted = all.filter((x) => isAbsentGiver(x.g) && x.g.giftReceived);
  const couldAdd = all.filter((x) => isAbsentGiver(x.g) && !x.g.giftReceived && ['No', 'Maybe'].includes(x.g.rsvp));
  const asTokens = mode === 'gift' && couldAdd.length <= MANY_ABSENT;
  const away = (asTokens ? [...gifted, ...couldAdd] : gifted).sort((p, q) => p.i - q.i);
  const cash = giftCashTotal(event);
  const giftCount = all.filter((x) => x.g.giftReceived).length;
  const tap = ({ g, i }) => {
    const who = g.name || 'Guest';
    if (mode === 'thanks') writeGuest(i, { thankYouSent: !g.thankYouSent }, g.thankYouSent ? who + ' is not marked thanked.' : 'Marked ' + who + ' thanked.');
    else { writeGuest(i, { giftReceived: !g.giftReceived }, g.giftReceived ? 'Gift from ' + who + ' removed.' : 'Noted a gift from ' + who + '.'); setLast(g.giftReceived ? null : i); }
  };
  const swipe = (dir, { g, i }) => {
    const who = g.name || 'Guest';
    if (dir === 'thank') { if (g.thankYouSent !== true) writeGuest(i, { thankYouSent: true, thankYouSkipped: false }, 'Marked ' + who + ' thanked.'); }
    else writeGuest(i, { thankYouSent: false, thankYouSkipped: true }, 'Skipped ' + who + ' — left unthanked.');
  };
  const pressedOf = (x) => (mode === 'thanks' ? x.g.thankYouSent === true : !!x.g.giftReceived);
  const lastGuest = mode === 'gift' && last != null ? all.find((x) => x.i === last) : null;
  return (
    <div className="neu-af-block" id="after-gifts" data-gift-log>
      <div className="neu-af-seg" role="group" aria-label="What a tap marks">
        <button type="button" aria-pressed={mode === 'thanks'} onClick={() => setMode('thanks')}>Thanked</button>
        <button type="button" aria-pressed={mode === 'gift'} onClick={() => setMode('gift')}>Gift</button>
      </div>
      <p className="neu-af-sub">{mode === 'thanks' ? thanked + ' of ' + yes.length + ' thanked. Tap a guest to thank; swipe left to skip.' : giftCount + (giftCount === 1 ? ' gift' : ' gifts') + ' noted. Tap who sent one.'}</p>
      <Tray label="Guests who said yes" xs={yes} pressedOf={pressedOf} onPick={tap} onSwipe={mode === 'thanks' ? swipe : undefined} />
      {/* Mark all stays in the page once it has been used (reviewer 12/12: it vanished under the keyboard's focus, and focus fell to the
          top of the page). Used up, it says "All N thanked" and does nothing; aria-disabled, not disabled, so focus can stay on it. */}
      {mode === 'thanks' && (unthanked.length >= 2 || markedAll) ? (
        <button type="button" className="neu-af-key" data-thanks-all aria-disabled={unthanked.length < 2 ? 'true' : undefined}
          onClick={() => {
            if (unthanked.length < 2) return;
            setMarkedAll(true);
            writeGuests(unthanked.map((x) => x.i), { thankYouSent: true }, 'Marked ' + unthanked.length + ' thanked.');
          }}>
          {unthanked.length >= 2 ? 'Mark all ' + unthanked.length + ' thanked' : skipped ? thanked + ' thanked · ' + skipped + ' skipped' : 'All ' + yes.length + ' thanked'}
        </button>
      ) : null}
      {away.length > 0 ? (
        <>
          <span className="neu-af-label">Couldn’t come{mode === 'gift' ? '' : ', sent a gift'}</span>
          <Tray label={mode === 'gift' ? 'Guests who couldn’t come' : 'Guests who couldn’t come and sent a gift'} xs={away} pressedOf={pressedOf} onPick={tap} onSwipe={mode === 'thanks' ? swipe : undefined} />
        </>
      ) : null}
      {mode === 'gift' && couldAdd.length > MANY_ABSENT ? (
        <div className="neu-af-add">
          <select defaultValue="" aria-label="Add a gift from someone who couldn’t come"
            onChange={(e) => { const v = e.target.value; e.target.value = ''; if (v === '') return; const i = Number(v); writeGuest(i, { giftReceived: true }, 'Noted a gift from ' + (all.find((x) => x.i === i) || { g: {} }).g.name + '.'); setLast(i); }}>
            <option value="">A gift from someone who couldn’t come…</option>
            {couldAdd.map(({ g, i }) => <option key={i} value={i}>{g.name}</option>)}
          </select>
        </div>
      ) : null}
      {lastGuest && lastGuest.g.giftReceived ? <GiftFields x={lastGuest} writeGuest={writeGuest} toast={toast} /> : null}
      <div className="neu-af-row" data-gift-cash>
        <span>Cash and gift cards</span>
        <span className="neu-af-rowv">{fmt(cash.total)}{cash.from ? ' from ' + cash.from : ''}</span>
      </div>
      {mode === 'gift'
        ? <p className="neu-af-fine">Your record, not a bank. Noting a gift only records it here; nothing is charged or sent.</p>
        : <p className="neu-af-fine">Your record, not a bank. Marking thanked only checks them off here; it sends nothing.</p>}
      {/* ONE lit key, and in Gift mode it is about gifts: with gifts noted it opens the thank-yous (each note names its gift); with
          none it says the gifts are done and goes back to Thanked. */}
      {mode === 'gift' && giftCount === 0
        ? <button type="button" className="neu-af-cta" data-gifts-done onClick={() => setMode('thanks')}>{led}Done with gifts</button>
        : <button type="button" className="neu-af-cta" data-thanks-open onClick={() => setSheet({ kind: 'thanks' })}>{led}{mode === 'gift' ? 'Thank them for the gifts' : 'Write the thank-yous'}</button>}
    </div>
  );
}

// AF4 · what guests will see on the invite link. The note arrives drafted and editable right on the step; ONE tap puts it there and
// the toast keeps its Undo (owner 12/12/2026 reversed ruling E2, "preview, then publish", of 11/24/2026: the draft IS the preview).
function RecapStep({ event, profile, isPast, patchEvent, recapDraft, setRecapDraft, albumDraft, setAlbumDraft }) {
  // The note arrives DRAFTED (the app's own draft, editable) so the host reviews instead of facing a blank page. Only when there
  // is no note yet, and only once.
  useEffect(() => {
    if (recapDraft.trim() || String(event.recapNote || '').trim()) return;
    try { const body = String((draftRecap(event, profile) || {}).body || ''); if (body) setRecapDraft(body); } catch { /* a blank note is still a note */ }
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  const note = recapDraft.trim();
  const clean = albumDraft.trim();
  const albumOk = !clean || /^https?:\/\//i.test(clean);
  const dirty = note !== String(event.recapNote || '').trim() || clean !== String(event.albumUrl || '').trim();
  const live = !!(event.recapNote || event.albumUrl);
  const any = !!(note || clean);
  return (
    <Hero title="Say thank you to everyone."
      sub={live && !dirty ? 'This is on your invite link now.' : (isPast ? 'Drafted for you; change anything. ' : isSolemnEvent(event) ? 'On your invite link, guests see it afterward. ' : 'On your invite link, guests see it once the party’s over. ') + 'One tap puts it on your invite link, and Undo takes it back.'}>
      <label className="neu-af-label" htmlFor="v2-recap-note">A note to everyone</label>
      <textarea id="v2-recap-note" className="neu-af-field" placeholder="For example: “What a day. Thank you all for coming.”" value={recapDraft} onChange={(e) => setRecapDraft(e.target.value)} />
      <label className="neu-af-label" htmlFor="v2-recap-album">Photo album link</label>
      <input id="v2-recap-album" className="neu-af-field" type="url" inputMode="url" placeholder="Google Photos, iCloud, a shared drive…" value={albumDraft} onChange={(e) => setAlbumDraft(e.target.value)} />
      {clean && !albumOk ? <p className="neu-af-fine" role="alert">Add the full link (starts with https://) so it opens for guests.</p> : null}
      <button type="button" className="neu-af-cta" data-recap-publish disabled={!dirty || !albumOk}
        onClick={() => patchEvent({ recapNote: note, albumUrl: clean }, any ? 'It’s on your invite link now.' : 'Recap taken down.')}>
        {led}{any ? 'Put it on the invite link' : 'Take it down'}
      </button>
    </Hero>
  );
}

// AF5 · the one thing she would tell herself; it comes back when she plans the next one of these.
function LessonStep({ event, lessonDraft, setLessonDraft, saveLesson }) {
  const saved = getLesson(event);
  const type = event.type ? (/^[aeiou]/i.test(String(event.type)) ? 'an ' : 'a ') + String(event.type).toLowerCase() : 'one of these';
  return (
    <Hero title="One lesson." sub={saved ? 'Saved — it’ll come back when you plan the next one.' : 'It comes back the next time you plan ' + type + '.'}>
      <textarea id="v2-lesson" className="neu-af-field" aria-label="Lesson for next time" placeholder="What would you do differently?" value={lessonDraft} onChange={(e) => setLessonDraft(e.target.value)} />
      <button type="button" className="neu-af-cta" data-lesson-save disabled={lessonDraft.trim() === saved} onClick={saveLesson}>{led}{saved ? 'Update it' : 'Save it'}</button>
    </Hero>
  );
}

// AF6 · every step is a well that opens its own screen: a light for where it stands, its name, what it came to. On the phone it
// is the all-done screen; on a wide screen it is the left plate and the step on the right follows the row you tap (no navigation).
function DonePlate({ s }) {
  return (
    <div className="neu-af-done">
      <span className="neu-af-donemark" aria-hidden="true"><Glyph name="tick" tone="ok" size={MARK} /></span>
      <p>
        {/* "That’s everyone" is a claim about thank-yous, so it needs a named yes. */}
        {s.yes ? <b>That’s everyone.</b> : null}
        <span>{((s.yes ? (s.thanked < s.yes ? 'Every yes is thanked or skipped.' : 'Every yes has a thank-you.') : '') + (s.actual != null ? ' ' + s.actual + ' came.' : '') + (s.recapLive ? ' The recap is on your invite link.' : '')).trim()}</span>
      </p>
    </div>
  );
}

function StepRows({ s, steps, open, here, setView }) {
  return (
    <div className="neu-af-rows">
      {steps.map((st) => (
        <button key={st.k} type="button" className="neu-af-row" data-step-row={st.k} aria-current={here === st.k ? 'true' : undefined} onClick={() => setView(st.k)}>
          <i className={'neu-light ' + (st.done(s) ? 'is-done' : st === open ? 'is-now' : 'is-open')} aria-hidden="true" />
          <span>{st.label}</span>
          <span className="neu-af-rowv">{st.value(s)}</span>
        </button>
      ))}
    </div>
  );
}

function TakeDown({ s, patchEvent, setRecapDraft, setAlbumDraft }) {
  return s.recapLive ? (
    <button type="button" className="neu-af-plain" data-recap-takedown
      onClick={() => { patchEvent({ recapNote: '', albumUrl: '' }, 'Recap taken down.'); setRecapDraft(''); setAlbumDraft(''); }}>
      Take the recap down
    </button>
  ) : null;
}

function DoneStep({ s, steps, setView, patchEvent, setRecapDraft, setAlbumDraft }) {
  return (
    <div className="neu-af-block">
      <DonePlate s={s} />
      <StepRows s={s} steps={steps} open={null} here={null} setView={setView} />
      <TakeDown s={s} patchEvent={patchEvent} setRecapDraft={setRecapDraft} setAlbumDraft={setAlbumDraft} />
    </div>
  );
}

// The money, one row: what is left to settle, and the lines behind it when she opens it.
function MoneyRow({ rows, headroom }) {
  const [open, setOpen] = useState(false);
  if (!rows.length) return <div className="neu-af-row" data-after-money><span>The money</span><span className="neu-af-rowv">{headroom}</span></div>;
  return (
    <>
      <button type="button" className="neu-af-row" data-after-money aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span>The money</span><span className="neu-af-rowv">{headroom}</span><Glyph name="caret" open={open} size={12} />
      </button>
      {open ? (
        <div className="neu-af-rows">
          {rows.map((r) => (r.go
            ? <button key={r.key} type="button" className="neu-af-row" aria-label={'Open ' + r.label} onClick={r.go}><span>{r.label}</span><span className="neu-af-rowv">{r.val}</span></button>
            : <div key={r.key} className="neu-af-row"><span>{r.label}</span><span className="neu-af-rowv">{r.val}</span></div>))}
        </div>
      ) : null}
    </>
  );
}

export default function NeuAfterPage(p) {
  const { event, profile, isPast, guests, fmt, elegantMode, titleHead, setSheet, headerMenu, giftsAsked, albumAsked,
    recapDraft, setRecapDraft, albumDraft, setAlbumDraft, lessonDraft, setLessonDraft,
    patchEvent, writeGuest, writeGuests, toast, guestPhotoList, guestQuestionsWaiting, moneyRows, headroom, recordTurnout, saveLesson } = p;
  const s = afterPathState(event, { isPast, profile, planned: guests, giftsAsked, albumAsked, recapDraft, albumDraft });
  const steps = ORDER.map((k) => AFTER_PART.steps.find((st) => st.k === k)).filter((st) => st && (!st.when || st.when(s)));
  const open = afterOpenStep(steps, s);
  const marks = steps.map((st) => ({ k: st.k, label: st.label, state: st.done(s) ? 'done' : st === open ? 'now' : 'open' }));
  // The route that opened After names its step (after-gifts → the thank-yous, after-album → the recap); else the first open one.
  const routed = giftsAsked !== albumAsked ? (giftsAsked ? 'thanks' : 'recap') : null;
  const [view, setView] = useState(routed);
  const cur = view && steps.some((st) => st.k === view) ? view : (open ? open.k : (steps.length ? 'done' : 'none'));
  const bodyRef = useRef(null);
  // a finished step flies into its light and the next one rises (canvas P1); the page still owns every fact
  useHandoff(cur, steps.map((st) => st.k), (k) => { const st = steps.find((x) => x.k === k); return !!st && st.done(s); }, bodyRef);
  // FOCUS DOES NOT FALL TO THE TOP OF THE PAGE (reviewer 12/12). A step finishing moves the page on, and the key that finished it (Mark all)
  // leaves with the step. When the keyboard was on something that went, it goes to the new step's heading (or the step itself), where
  // the toast's Undo is one Tab away (HostShellV2); it never drops to the body.
  const lastCur = useRef(cur);
  const tap = useRef({ last: null, origin: null, until: 0 });
  // The control the keyboard was on can go (the step moves on) or stop answering (a published recap has nothing more to publish):
  // wherever that leaves focus on the body, it goes to the step's heading, never to the top of the page (reviewer 12/12).
  const held = useRef(null);
  const holdFocus = (e) => { held.current = e.target; };
  useEffect(() => {
    const h = held.current;
    if (!h) return;
    const a = document.activeElement;
    if (!(h.isConnected === false || h.disabled) || (a && a !== document.body && a !== h)) return;
    held.current = null;
    const root = bodyRef.current;
    const t = root && (root.querySelector('h2') || root);
    if (!t) return;
    t.setAttribute('tabindex', '-1'); t.setAttribute('data-neu-ax-focus', '');
    try { t.focus({ preventScroll: true }); } catch { /* fine */ }
  });
  const guardTap = (e) => {
    if (!e.detail) return;                                                    // the keyboard (and a screen reader) is never held back
    const t = tap.current, now = performance.now();
    const lit = e.target && e.target.closest && e.target.closest('.neu-af-cta');
    if (lit && now < t.until && t.origin && Math.hypot(e.clientX - t.origin.x, e.clientY - t.origin.y) < TAP_R) { e.preventDefault(); e.stopPropagation(); return; }
    t.last = { x: e.clientX, y: e.clientY, at: now };
  };
  useEffect(() => {
    if (lastCur.current === cur) return;
    lastCur.current = cur;
    const hold = tap.current, now = performance.now();
    hold.origin = hold.last && now - hold.last.at < SETTLE ? hold.last : null;
    hold.until = now + SETTLE;
    const a = document.activeElement;
    if (a && a !== document.body) return;
    const root = bodyRef.current;
    const t = root && (root.querySelector('h2') || root);
    if (!t) return;
    t.setAttribute('tabindex', '-1'); t.setAttribute('data-neu-ax-focus', '');
    try { t.focus({ preventScroll: true }); } catch { /* fine */ }
  }, [cur]);
  const label = cur === 'done' ? 'All done' : cur === 'none' ? '' : (steps.find((st) => st.k === cur) || {}).label;
  // The upright iPad (768 to 1023) takes the same two plates, stacked by neu-ip.css: the phone's column there was a 520px card
  // beside a dead column (round-4 review, 12/12/2026). It has no sidebar, so it keeps the page's own head (the plan's name, its door).
  const bx = useBx(), ipadP = useIpadP();
  const wide = bx || ipadP;
  const idLine = (() => {
    const nm = String(event.name || '').trim();
    let d = '';
    try { if (event.date) d = new Date(event.date + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }); } catch { d = ''; }
    return [nm, d].filter(Boolean).join(' · ');
  })();
  // TWO PANES (canvas BX-after, 1440 and 1180): the steps on the left, the one you are on on the right. All done shows the
  // last step on the right (the lesson, canvas AF5) beside the all-done plate (AF6); a tap on a row changes the right plate.
  const shown = cur === 'done' ? (steps[steps.length - 1] || {}).k : cur;
  // The one copy of the steps, for every layout, keyed by the plan: a count half typed or "All thanked" belongs to the event it
  // was made on (audit DL5).
  const stepEl = (k) => (<Fragment key={event.id}>
    {k === 'turnout' && <TurnoutStep s={s} planned={guests || 0} record={recordTurnout} />}
    {k === 'thanks' && <ThanksStep event={event} fmt={fmt} writeGuest={writeGuest} writeGuests={writeGuests} setSheet={setSheet} toast={toast} />}
    {k === 'recap' && <RecapStep event={event} profile={profile} isPast={isPast} patchEvent={patchEvent}
      recapDraft={recapDraft} setRecapDraft={setRecapDraft} albumDraft={albumDraft} setAlbumDraft={setAlbumDraft} />}
    {k === 'lesson' && <LessonStep event={event} lessonDraft={lessonDraft} setLessonDraft={setLessonDraft} saveLesson={saveLesson} />}
  </Fragment>);
  if (wide && cur !== 'none') {
    return (
      <section className="neu-af" role="main" data-after-page data-after-neu data-after-wide data-after-step={cur} data-after-shown={shown} data-after-all={!open ? '' : undefined} onClickCapture={guardTap} onFocusCapture={holdFocus}>
        <h2 className="day-title neu-page-name">After</h2>
        {/* ONE HEAD (canvas BX-after-D): the sidebar already carries the plan's name and the menu, so the page does not stack a menu, a date and a
            name over its title; the plan and its date are the one quiet line that opens the left plate, as the board draws it. */}
        {!bx && elegantMode ? titleHead(null) : null}
        <BxPair>
          <BxPane label="Your steps" data-after-steps>
            {bx && idLine ? <p className="neu-am-id" data-am-id>{idLine}</p> : null}
            <h1 className="neu-af-title">{isSolemnEvent(event) ? 'Afterward.' : isPast ? 'How it landed.' : 'How it’ll land.'}</h1>
            {marks.length > 0 ? <NeuVenueKick steps={marks} label={label} /> : null}
            {!open ? <DonePlate s={s} /> : null}
            <StepRows s={s} steps={steps} open={open} here={shown} setView={setView} />
            <TakeDown s={s} patchEvent={patchEvent} setRecapDraft={setRecapDraft} setAlbumDraft={setAlbumDraft} />
          </BxPane>
          <BxPane label={(steps.find((st) => st.k === shown) || {}).label} data-after-detail>
            <div className="neu-af-body" ref={bodyRef}>
              {stepEl(shown)}
              {isPast ? <AfterGuestLines guestPhotoList={guestPhotoList} guestQuestionsWaiting={guestQuestionsWaiting} setSheet={setSheet} /> : null}
              <MoneyRow rows={moneyRows || []} headroom={headroom} />
              <SyncLine event={event} />
            </div>
          </BxPane>
        </BxPair>
      </section>
    );
  }
  return (
    <section className="neu-af" role="main" data-after-page data-after-neu data-after-step={cur} onClickCapture={guardTap} onFocusCapture={holdFocus}>
      {elegantMode && (!headerMenu ? titleHead(null) : titleHead(
        <button className="ev-eyebrow tt-menu" onClick={() => setSheet({ kind: 'nav' })} aria-haspopup="true" aria-label="Menu">
          <span className="eb-menu" aria-hidden="true"><span /><span /><span /></span>
        </button>
      ))}
      {/* the page's name, in the row above the plate off the sidebar (neu-panel-top.css; owner 12/25/2026); the sidebar names it on a rail */}
      <h2 className="day-title neu-page-name">After</h2>
      <h1 className="neu-af-title">{isSolemnEvent(event) ? 'Afterward.' : isPast ? 'How it landed.' : 'How it’ll land.'}</h1>
      {marks.length > 0 ? <NeuVenueKick steps={marks} label={label} /> : null}
      <div className="neu-af-body" ref={bodyRef}>
      {stepEl(cur)}
      {cur === 'done' && <DoneStep s={s} steps={steps} setView={setView} patchEvent={patchEvent} setRecapDraft={setRecapDraft} setAlbumDraft={setAlbumDraft} />}
      {cur === 'none' && <p className="neu-af-sub">After the day: how many came, the thank-yous and gifts, a recap for guests, and one lesson for next time.</p>}
      {isPast ? <AfterGuestLines guestPhotoList={guestPhotoList} guestQuestionsWaiting={guestQuestionsWaiting} setSheet={setSheet} /> : null}
      <MoneyRow rows={moneyRows || []} headroom={headroom} />
      <SyncLine event={event} />
      </div>
    </section>
  );
}
