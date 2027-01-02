// GUESTS, step 1 (owner, 11/25/2026: "start the guests flow in hostv4").
// The approved prototype's Guests page, against the feature map
// (hostv2/test/guestFeatureMap.json). This step builds:
//   - the questions, one at a time at the top until answered: about how many,
//     by name or headcount, plus-ones, kids, the reply-by date (with its holiday);
//   - the page: the count line, adding names (a couple counts as two, or kept as
//     written), the list (swipe right for coming, left to remove, or tap),
//     search and filters at 8+ names, and a sheet for one guest (reply, remove);
//   - the bottom button by state.
// Every change is built by lib/guestEdits, the same builders hostv2 saves, and
// saved by the shell. What this step does not build yet (the invite, sending,
// nudges, locking the count, updates) says so and opens the current app.
import { lateChange } from '@app/lib/lateChange';
import { shareWords } from '@app/lib/shareWords';
import { Fragment, useEffect, useMemo, useRef, useState } from 'react';
import { typingIn } from './layout.js';
import { escapeBelongsToField } from './escapeOwner.js';
import { plusOneCount } from '@app/lib/plusOneCount';
import { countEdit, modeEdit, addNamesEdit, nameLines, rsvpEdit, removeGuestEdit, plusOneEdit, kidsEdit, replyByEdit, replyByProblem, replyByBounds, askLaterEdit, clearReplyByEdit, guestFieldEdit, mealEdit, listToggleEdit, kidsAddedLine, toldEdit, MEAL_PICKS, guestListCsv, replyAlertsEdit, kidsCountEdit, sameGuestEdit, whichRepliedAsk, repliedAsEdit, guestLine, addPreview, contactFields } from '@app/lib/guestEdits';
import { formatPhoneUS, cleanEmail, phoneProblem, emailProblem } from '@app/lib/contactFormat';
import { guestMeal } from '@app/lib/guestMeal';
import { guestToldMap, isTold } from '@app/lib/guestTold';
import { detectCoupleNames } from '@app/lib/guestSplit';
import { SOURCE_PLAYBOOK_TYPICAL, typicalCountLine, guestCountFor } from '@app/lib/guestCountFor';
import { confirmedRsvpCovers } from '@app/lib/confirmedCovers';
import { rsvpState } from '@app/lib/rsvp';
import { guestTally, openSeats, rosterPeople } from '@app/lib/guestTally';
import { activeReplyKey, shownGuests } from '@app/lib/guestReplyFilter';
import { trimSelection, toggleId, selectAllIds, bulkMarkEdit, bulkRemoveEdit, bulkNudgeFor, nudgeLine, selectedNames, namesLine } from '@app/lib/guestBulk';
import { lateInvite, guestRowTags, guestReachTag, findGuests, households, partyTotals, FIND_FROM, turnoutLine, notToldYet, couplesHint, replyByShown } from '@app/lib/guestRows';
import { proposeReplyBy } from '@app/lib/replyBy';
import { ALLERGENS, DIET_RULES } from '@app/lib/dietOptions';
import { nudgeRowLine, nudgeDeliveryFor, canNudgeGuest } from '@app/lib/replyNudge';
import { renamedGuestPatch, repliedAsLine, askedGuests } from '@app/lib/guestMerge';
import { guestHelperRoles, guestHelperRolesMap, helperWord } from '@app/lib/helperResponsibility';
import { helpingLine, helpingGuests } from '@app/lib/guestHelping';
import HelpingMark from '../../hostv2/src/HelpingMark.jsx';
import HelperOnlyRows, { helperOnlyShown } from '../../hostv2/src/HelperOnlyRows.jsx';
import { isCommApiConfigured, listSentMessages } from '@app/lib/commApi';
import PickOrNew from '@app/components/PickOrNew';
import { guestGroupOptions } from '@app/lib/guestGroups';
import ContactLink, { contactHref } from '../../hostv2/src/ContactLink.jsx';
import useSiblingNav from '../../hostv2/src/useSiblingNav.js';
import SiblingNav from '../../hostv2/src/SiblingNav.jsx';
import NudgeSheet from './NudgeSheet.jsx';
import GuestSelectBar, { SelectAllRow } from './GuestSelectBar.jsx';
import ImportSheet from './ImportSheet.jsx';
import LockSheet from './LockSheet.jsx';
import { replyLinkFor, linkSharedFields } from '@app/lib/inviteSend';
import { downloadCSV } from '@app/lib/download';
import { readAcct, retryPlanSave } from './sendKit.jsx';
import { linkNotReady } from './linkNotReady.js';
import { useGuestQuestions } from '@app/lib/guestUpdatesKit';
import { getLastSyncTime } from '@app/lib/api/syncState';
import { readOpenGroup, writeOpenGroup } from './viewMemory.js';
import { questionsWaitingLine } from '@app/lib/guestInbox';
import { guestPath, guestQuestions, guestAnswerKeys, answersLine, guestPathState } from '@app/lib/guestPath';
import { growToLines } from '../../hostv2/src/growToLines.js';
import { useKitHost } from './kitHost.js';
import { guestsHeadline } from '@app/lib/sectionHeadlines';
import { sliceExtents } from '@app/lib/sliceFloor';
import Sheet from './Sheet.jsx';
import { PICK_ALL } from '../lib/pickAll.js';
// Re-exported for the page's own tests, which read them from here.
export { guestQuestions, answersLine };

const REPLY = { yes: 'Coming', maybe: 'Maybe', no: 'Can’t make it', pending: 'No reply' };
const RSVP_VALUE = { yes: 'Yes', maybe: 'Maybe', no: 'No', pending: '' };
// GUESTS FOLDS AWAY (owner chose option E, 11/25/2026: "minimize lists and
// collapse where we can, hide"). The replies, folded into groups that open in
// place one at a time; a find box from FIND_FROM names (lib/guestRows: 8,
// owner 11/28/2026; it was past 20).
const GROUPS = [['yes', 'Coming'], ['maybe', 'Maybe'], ['pending', 'No reply yet'], ['no', 'Can’t make it']];
const chevDown = <svg className="gk-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M6 9l6 6 6-6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;

/** The headcount at a glance: each reply against the plan's number. */
const SEAT_CAP = 12;
export function Headcount({ counts, of, guests }) {
  const open = openSeats(of, guests);
  const parts = [[counts.yes, 'coming'], [counts.maybe, 'maybe'], [counts.pending, 'no reply'], [counts.no, 'can’t make it']].filter(([n], k) => k === 0 || n > 0);
  const said = parts.map(([n, w]) => n + ' ' + w).join(', ') + (of ? ', of ' + of : '');
  // SAID ONCE (owner, 11/30/2026): the headline above already says who's
  // coming of the plan and who hasn't replied (lib/sectionHeadlines), so the
  // line under the bar says only the rest. The bar's spoken label stays whole.
  const rest = parts.filter(([, w]) => w !== 'coming' && w !== 'no reply');
  return (<>
    <div className="hbar" data-headcount role="img" aria-label={said}>
      {(() => { const segs = [['yes', counts.yes], ['maybe', counts.maybe], ['pending', counts.pending], ['no', counts.no], ['open', open]].filter(([, n]) => n > 0); const w = sliceExtents(segs.map(([, n]) => n), 0, 1); return segs.map(([k], i) => <i key={k} className={k} style={{ flex: w[i] }} />); })()}
    </div>
    {/* THE ROOM OF SEATS (canvas GI2; ?neu=1 only): one seat per person planned for (or named, if more), a filled seat is a yes, an empty one is still open. Twelve at most, then +N; the line under it keeps the true numbers. */}
    {(() => {
      const total = Math.max(of || 0, rosterPeople(guests)); const shown = Math.min(total, SEAT_CAP);
      return total > 0 ? (
        <div className="seats" data-seats aria-hidden="true">
          {Array.from({ length: shown }, (_, k) => <i key={k} className={'seat ' + (k < counts.yes ? 'on' : 'off')} />)}
          {total > shown && <span className="seat-more">+{total - shown}</span>}
          <span className="seat-line">{counts.yes} of {total} seats filled</span>
        </div>
      ) : null;
    })()}
    {rest.length > 0 && <p className="legend" aria-hidden="true">{rest.map(([n, w], k) => <Fragment key={w}>{k ? ' · ' : ''}<b>{n}</b> {w}</Fragment>)}</p>}
  </>);
}
const longDay = (iso) => new Date(iso + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'long', month: 'long', day: 'numeric' });
const chev = <svg className="gk-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;

// THE NUMBER CAN BE TYPED (owner, 11/29/2026, "All recommendations"): from 10
// to 150 took 140 taps of +. The number is a field; − and + still step it. While
// she types, a blank or a 0 waits; leaving the field puts back the last good number.
function Stepper({ value, onChange, label }) {
  const [draft, setDraft] = useState(null);
  const typed = (s) => {
    const t = String(s).replace(/\D/g, '').slice(0, 5);
    setDraft(t);
    const n = parseInt(t, 10);
    if (n >= 1) onChange(n);
  };
  return (
    <div className="stepper">
      <input className="num" inputMode="numeric" pattern="[0-9]*" aria-label={'Number of ' + label}
        value={draft != null ? draft : String(value)} onChange={(e) => typed(e.target.value)}
        onFocus={(e) => e.target.select()} onBlur={() => setDraft(null)} />
      <span className="btns">
        <button aria-label={'Fewer ' + label} onClick={() => onChange(Math.max(1, value - 1))}>−</button>
        <button aria-label={'More ' + label} onClick={() => onChange(value + 1)}>+</button>
      </span>
    </div>
  );
}

function Rows({ items }) {
  // The current answer carries a checkmark (a single choice in a list, UX_12 §6).
  return <div className="grp" data-one-choice="">{items.map(([label, fn, on]) => <button key={label} className="row gk-go" aria-current={on || undefined} onClick={fn}><span className="nm">{label}</span>{on ? <span className="check" data-sel-mark="" aria-label="Chosen">✓</span> : chev}</button>)}</div>;
}

/** One question card. `count` is held by the page, because its answer is the bottom button. */
export function QuestionCard({ k, ev, count, setCount, save }) {
  if (k === 'count') return (<>
    <h2 className="gk-q">About how many are coming?</h2>
    <div className="grp"><Stepper value={count} onChange={setCount} label="guests" /></div>
    {guestCountFor(ev).source === SOURCE_PLAYBOOK_TYPICAL && <p className="fine" data-count-typical>{typicalCountLine(guestCountFor(ev).count)}</p>}
    <p className="fine">A guess is fine. You can change it later.</p>
  </>);
  if (k === 'mode') return (<>
    <h2 className="gk-q">Do you want to track who’s coming by name?</h2>
    <Rows items={[['Yes, I’ll list names', () => save(modeEdit('list')), ev.guestMode === 'list'], ['No, a headcount is enough', () => save(modeEdit('count')), ev.guestMode === 'count']]} />
  </>);
  if (k === 'plus') return (<>
    <h2 className="gk-q">Can guests bring someone?</h2>
    <Rows items={[['Yes, plus-ones are welcome', () => save(plusOneEdit('plus_one_ok')), ev.plusOnePolicy === 'plus_one_ok'], ['Not this time', () => save(plusOneEdit('no_plus_ones')), ev.plusOnePolicy === 'no_plus_ones']]} />
  </>);
  if (k === 'kids') return (<>
    <h2 className="gk-q">Are kids welcome?</h2>
    <Rows items={[['Kids are welcome', () => save(kidsEdit('kids_welcome')), ev.kidsPolicy === 'kids_welcome'], ['Adults only', () => save(kidsEdit('adults_only')), ev.kidsPolicy === 'adults_only']]} />
  </>);
  if (k === 'kidsCount') return <KidsCountCard ev={ev} save={save} />;
  if (k === 'replyBy') return <ReplyByCard ev={ev} save={save} />;
  return null;
}

// HOW MANY ARE KIDS (owner, 11/28/2026, call A): a headcount plan with kids
// welcome; the food plan sizes kids lighter.
function KidsCountCard({ ev, save }) {
  const of = Math.max(0, Number(guestCountFor(ev).count) || 0);
  const [n, setN] = useState(0);
  return (<>
    {/* One guest reads as one (live check, 11/29/2026: "How many of your 1 are kids?"). */}
    <h2 className="gk-q">{of === 1 ? 'Is your one guest a kid?' : 'How many of your ' + of + ' are kids?'}</h2>
    <div className="grp"><div className="stepper">
      <span className="num" aria-live="polite" data-kids-count>{n}</span>
      <span className="btns">
        <button aria-label="Fewer kids" onClick={() => setN((x) => Math.max(0, x - 1))}>−</button>
        <button aria-label="More kids" onClick={() => setN((x) => (of ? Math.min(of, x + 1) : x + 1))}>+</button>
      </span>
    </div></div>
    <div className="grp"><button className="row gk-go" data-kids-save onClick={() => save(kidsCountEdit(ev, n))}><span className="nm">{n ? 'That’s ' + n + (n === 1 ? ' kid' : ' kids') : 'No kids'}</span>{chev}</button></div>
    <p className="fine">The food plan sizes kids lighter.</p>
  </>);
}

// The proposal's reasoning is one tap down (UX_12 §1.4), so the screen stays a question.
function ReplyByCard({ ev, save }) {
  const [why, setWhy] = useState(false);
  const [picked, setPicked] = useState('');
  const problem = picked ? replyByProblem(ev, picked) : null;
  {
    let prop = null;
    try { prop = proposeReplyBy(ev); } catch { prop = null; }
    return (<>
      <h2 className="gk-q">When should replies be in by?</h2>
      <div className="grp">
        {prop && prop.iso && !prop.tooClose && (
          <button className="row gk-go" onClick={() => save(replyByEdit(prop.iso))}>
            <span className="nm">{longDay(prop.iso)}<small>Our suggestion</small>{prop.holiday && <small className="hol" data-holiday>That’s {prop.holiday}. Keep it, or pick another date.</small>}</span>{chev}
          </button>
        )}
        {/* iPad's picker changes the field as soon as it is touched, so a pick
            waits for a tap on "Use <date>" (owner, 11/25/2026: the date kept
            coming back after Undo). */}
        <label className="row">Pick another date
          <input type="date" className="datein" aria-label="Reply-by date" {...replyByBounds(ev)} value={picked} onChange={(e) => setPicked(e.target.value)} />
        </label>
        {picked && !problem && (
          <button className="row gk-go" onClick={() => save(replyByEdit(picked))}><span className="nm">Use {longDay(picked)}</span>{chev}</button>
        )}
        {String(ev.rsvpDeadline || '').trim() && <button className="row gk-go" onClick={() => save(clearReplyByEdit())}>No reply-by date</button>}
      </div>
      {picked && problem && <p className="fine" data-problem>{problem}</p>}
      {prop && prop.tooClose && <p className="fine">{prop.why}</p>}
      {prop && !prop.tooClose && (why ? <p className="fine" data-why>{prop.why}</p> : <p className="fine"><button className="link" onClick={() => setWhy(true)}>Why this date</button></p>)}
    </>);
  }
}

/** Your answers: every question again, in a sheet, to change one. */
function AnswersSheet({ ev, save, onDone }) {
  const [count, setCount] = useState(Number(ev.guestEstimate) || 20);
  return (
    <Sheet label="Your answers" onDone={onDone}>
      <div className="grabber" aria-hidden="true" />
      <div className="sheethead"><h2>Your answers</h2><button className="link" onClick={onDone}>Done</button></div>
      {guestAnswerKeys(ev).map((k) => (
        <div key={k} className="gk-card" data-answer={k}>
          <QuestionCard k={k} ev={ev} count={count} setCount={setCount} save={save} />
          {k === 'count' && Number(ev.guestEstimate) !== count && <button className="link" onClick={() => save(countEdit(ev, count))}>Plan for {count}</button>}
        </div>
      ))}
    </Sheet>
  );
}

/** A row that follows the finger: right past 90px marks coming, left removes. Taps open the guest. */
// SWIPE DOES THE REST (owner, 11/26/2026), the iOS Mail way. Right reveals
// Coming and Maybe; a full swipe right does Coming. Left reveals Can't make it,
// No reply and Remove; a full swipe left does Can't make it, so Remove always
// takes a deliberate tap (owner chose this; Remove keeps its Undo). One row is
// open at a time (the page holds which); a tap closes it. The axis locks to
// the way the drag starts, so scrolling never reveals anything. The same
// actions are on the guest sheet and the iPad's Y/M/X keys.
const OPEN_AT = 60; const FULL_AT = 200; const BTN = 84;
// `replies` false (a headcount host who isn't tracking them, owner 11/29/2026):
// no reply on the row and no reply swipes; a swipe left offers Remove only.
// `pick` ({ on, toggle }): SELECT MODE (owner 12/17/2026, slice 3). The row is a checkbox that toggles the guest; it has no swipe and no
// action tray, so a drag in select mode only scrolls. Everything else about the row (name, tags, reach, reply word) is the same row.
function GuestRow({ g, tags, reach, onOpen, onReply, onRemove, selected, open, setOpen, replies = true, pick = null, roles = null }) {
  const ref = useRef(null); const st = useRef(null); const dragged = useRef(false);
  const name = String(g.name || '').trim();
  const rightW = replies ? BTN * 2 : 0; const leftW = replies ? BTN * 3 : BTN;
  const rest = open === 'right' ? rightW : open === 'left' ? -leftW : 0;
  // Only the set on the side the row moves toward is shown, so the other set
  // never shows through (seen in the first render).
  const set = (x, anim) => {
    const el = ref.current; if (!el) return;
    el.style.transition = anim ? 'transform .25s cubic-bezier(0.22, 1, 0.36, 1)' : 'none'; el.style.transform = x ? 'translateX(' + x + 'px)' : '';
    if (el.parentNode) el.parentNode.dataset.dir = x > 0 ? 'right' : x < 0 ? 'left' : '';
  };
  useEffect(() => { set(rest, true); }, [rest]); // eslint-disable-line react-hooks/exhaustive-deps
  const down = (e) => { dragged.current = false; st.current = { x: e.clientX, y: e.clientY, dx: 0, axis: null }; };
  const move = (e) => {
    const s = st.current; if (!s) return;
    const dx = e.clientX - s.x; const dy = e.clientY - s.y;
    if (!s.axis && Math.hypot(dx, dy) > 8) s.axis = Math.abs(dx) > Math.abs(dy) ? 'x' : 'y'; // locks to the axis it starts on
    if (s.axis === 'x') { s.dx = replies ? dx : Math.min(dx, -rest); set(rest + s.dx, false); }
  };
  const up = () => {
    const s = st.current; st.current = null; if (!s) return;
    const x = rest + s.dx;
    if (s.axis === 'x') {
      dragged.current = true;
      // From a closed row a long swipe acts; from an open one it takes 40px past
      // the buttons, so nudging an open row never acts by accident.
      const fullRight = open === 'right' ? rightW + 40 : FULL_AT;
      const fullLeft = open === 'left' ? -(leftW + 40) : -FULL_AT;
      if (replies && x >= fullRight) { setOpen(null); set(0, true); onReply('Yes'); return; }
      if (replies && x <= fullLeft) { setOpen(null); set(0, true); onReply('No'); return; }
      const side = x > OPEN_AT && rightW ? 'right' : x < -OPEN_AT ? 'left' : null;
      setOpen(side); set(side === 'right' ? rightW : side === 'left' ? -leftW : 0, true);
      return;
    }
    if (s.axis) dragged.current = true;
  };
  // A TAP OPENS ON THE CLICK, NOT THE LIFT (owner, 12/8/2026: tapping a name on a phone opened the Allergies row):
  // opening on pointerup put the guest sheet under the finger before the browser's own click, and that click
  // landed on the sheet's Allergies row. Keyboard Enter and Space arrive here too.
  const tap = () => { if (dragged.current) { dragged.current = false; return; } if (open) { setOpen(null); set(0, true); } else onOpen(); };
  const act = (fn) => () => { setOpen(null); set(0, true); fn(); };
  const r = rsvpState(g);
  const hidden = (side) => open !== side;
  return (
    <div className="swipe">
      {!pick && replies && <div className="acts right" aria-hidden={hidden('right') || undefined}>
        <button tabIndex={hidden('right') ? -1 : 0} className="a ok" aria-label={'Mark ' + name + ' coming'} onClick={act(() => onReply('Yes'))}>Coming</button>
        <button tabIndex={hidden('right') ? -1 : 0} className="a maybe" aria-label={'Mark ' + name + ' maybe'} onClick={act(() => onReply('Maybe'))}>Maybe</button>
      </div>}
      {!pick && <div className="acts left" aria-hidden={hidden('left') || undefined}>
        {replies && <button tabIndex={hidden('left') ? -1 : 0} className="a no" aria-label={'Mark ' + name + ' can’t make it'} onClick={act(() => onReply('No'))}>Can’t make it</button>}
        {replies && <button tabIndex={hidden('left') ? -1 : 0} className="a none" aria-label={'Mark ' + name + ' no reply'} onClick={act(() => onReply(''))}>No reply</button>}
        <button tabIndex={hidden('left') ? -1 : 0} className="a rm" aria-label={'Remove ' + name} onClick={act(onRemove)}>Remove</button>
      </div>}
      <button ref={ref} className={'row guest' + (pick ? ' is-pick' : '')} data-guest={g.id} {...(pick ? { role: 'checkbox', 'aria-checked': pick.on, onClick: pick.toggle } : { 'aria-selected': selected || undefined, onClick: tap, onPointerDown: down, onPointerMove: move, onPointerUp: up, onPointerCancel: () => { st.current = null; set(rest, true); },
        onKeyDown: (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onOpen(); } } })}>
        {pick && <i className="chk" aria-hidden="true">{pick.on ? '✓' : ''}</i>}
        {/* A GUEST IS A TOKEN (canvas GI3/GI8, ?neu=1 only; kit.css keeps it hidden off the flag): her initials on a
            raised round key (drawn from data-ini, so the row's text is still only her name); the reply's own state lights it (coming, maybe) or leaves it dark (no reply). */}
        <i className={'tok r-' + (r || 'none')} data-tok aria-hidden="true" data-ini={String(g.name || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => w[0]).join('').toUpperCase()}>{roles && roles.length > 0 && <HelpingMark />}</i>
        <span className="nm"><span>{g.name}</span>{roles && roles.length > 0 && <small data-helping-line>{helpingLine(roles)}</small>}{tags && tags.length > 0 && <small data-tags>{tags.join(' · ')}</small>}{g.repliedAs && <small data-replied-as>{repliedAsLine(g.repliedAs)}</small>}{reach && <small data-reach className={'reach ' + reach.kind}>{reach.text}</small>}</span>{replies && <span className={'val' + (r === 'yes' ? ' ok' : '')}>{REPLY[r]}</span>}
      </button>
    </div>
  );
}

/** A text field that saves when she leaves it (no line, no save per keystroke). */
// A FIELD SHOWS WHAT THE PLAN NOW SAYS (owner, live 2314e8e1, 11/29/2026: an
// import gave Ada an email, her pane's Email button appeared, and her Email field
// stayed empty). A field takes the plan's value whenever she isn't typing in it,
// so an import, Undo, another tab or a guest's own reply shows at once.
function useFollow(value) {
  const ref = useRef(null);
  const [v, setV] = useState(value || '');
  useEffect(() => {
    if (ref.current && ref.current === document.activeElement) return;
    setV(value || '');
  }, [value]);
  return [ref, v, setV];
}

function Field({ label, value, onSave, type = 'text', placeholder, invalid, format }) {
  const [ref, v, setV] = useFollow(value);
  return (
    <input ref={ref} className="gk-field" type={type} aria-label={label} placeholder={placeholder || label} value={v} aria-invalid={invalid || undefined}
      onChange={(e) => setV(e.target.value)}
      onBlur={() => { const out = format ? format(v) : v.trim(); setV(out); if (out !== String(value || '')) onSave(out); }} />
  );
}

// Diet and allergies in little space (owner chose "A + B", 11/25/2026): a row
// that opens a checklist, and what is picked shown under it as chips that
// remove it. Nothing picked, the row alone.
// CONTACT (owner, 11/26/2026): a phone formats as it's typed; leaving the field
// saves it; what's wrong shows in one line once she has left it (lib/contactFormat,
// the same rules hostv2 uses).
function ContactField({ kind, label, value, onSave }) {
  const [ref, v, setV] = useFollow(value);
  const [left, setLeft] = useState(false);
  const problem = left ? (kind === 'phone' ? phoneProblem(v) : emailProblem(v)) : null;
  return (<>
    <input ref={ref} className="gk-field" type={kind === 'phone' ? 'tel' : 'email'} inputMode={kind === 'phone' ? 'tel' : 'email'} autoComplete="off"
      aria-label={label} placeholder={label} value={v} aria-invalid={problem ? true : undefined}
      aria-describedby={problem ? 'cp-' + kind : undefined}
      onChange={(e) => setV(kind === 'phone' ? formatPhoneUS(e.target.value) : e.target.value)}
      onBlur={() => { const out = kind === 'phone' ? formatPhoneUS(v) : cleanEmail(v); setV(out); setLeft(true); if (out !== String(value || '')) onSave(out); }} />
    {problem && <p className="fine warn" id={'cp-' + kind} data-contact-problem={kind}>{problem}</p>}
  </>);
}

function ListRow({ label, on, onOpen, onRemove }) {
  const set = Array.isArray(on) ? on : [];
  return (<>
    <button className="row gk-go" onClick={onOpen}><span className="nm">{label}</span>{!set.length && <span className="val">None</span>}{chev}</button>
    {set.length > 0 && <div className="gk-chips wrap picked">{set.map((x) => <button key={x} aria-label={'Remove ' + x} onClick={() => onRemove(x)}>{x} <span aria-hidden="true">✕</span></button>)}</div>}
  </>);
}

function Checklist({ label, items, on, onTap, onDone, back }) {
  const set = Array.isArray(on) ? on : [];
  return (<>
    <button className="link back" onClick={onDone}>‹ {back}</button>
    <h3 className="lbl">{label}</h3>
    <p className="fine" data-pick-all>{PICK_ALL}</p>
    <div className="grp" role="group" aria-label={label}>
      {items.map((x) => <button key={x} className="row gk-go" data-pick-many="" aria-pressed={set.includes(x)} onClick={() => onTap(x)}><span className="nm">{x}</span>{set.includes(x) ? <span className="check" data-sel-mark="" aria-hidden="true">✓</span> : null}</button>)}
    </div>
  </>);
}

function MealPick({ label, value, onPick }) {
  const v = guestMeal({ meal: value }); // no pick reads as Standard (lib/guestMeal)
  const opts = MEAL_PICKS.includes(v) ? MEAL_PICKS : [...MEAL_PICKS, v];
  return (
    <select className="gk-field" aria-label={label} value={v} onChange={(e) => onPick(e.target.value)}>
      {opts.map((m) => <option key={m} value={m}>{m}</option>)}
    </select>
  );
}

// How the last email nudge went, from the server's own report (lib/commApi,
// the read the old sheet made): only for a guest nudged by email, on a plan
// saved to an account, so a signed-out plan asks the server for nothing.
function useSentMail(ev, g) {
  const [mail, setMail] = useState(null);
  const emailed = /email/.test(String((g && g.nudgedVia) || ''));
  useEffect(() => {
    if (!emailed || !isCommApiConfigured() || !getLastSyncTime(ev.id)) { setMail(null); return undefined; }
    let dead = false;
    listSentMessages(ev.id).then((r) => { if (!dead) setMail(r); }).catch(() => {});
    return () => { dead = true; };
  }, [ev.id, emailed]);
  return mail;
}

// THE DEPTH LOOK'S GUEST, ONE READER: the phone's sheet and every wide layout (the pair's right plate, the split and compact panes) draw the guest from the same `neu` branch below (its reply keys, its +1 row), so no width lacks what another says.
export const neuGuestOn = (host) => !!(host && host.neuGuests);

// ONE GUEST (feature map: guest sheet). Every change is a lib/guestEdits edit,
// the ones hostv2's guest editor saves: reply, meal and needs, their +1 (when
// plus-ones are welcome), children (when kids are welcome), how to reach them,
// "I told them myself" (a record only), remove.
export function GuestDetail({ ev, g, i, save, onDone, keys, onNudge, neu = false }) {
  const r = rsvpState(g);
  const name = String(g.name || '').trim();
  const first = name.split(/\s+/)[0] || 'them';
  // THE REST OF ONE GUEST (G2c-2b-1, owner 11/28/2026; UX_12 §8a): rename in
  // place, call / text / email, a group, nudge her alone, "Helping with".
  const email = String(g.email || '').trim();
  const roles = (() => { try { return guestHelperRoles(ev, g.id); } catch { return []; } })();
  // THE HELPING LIST (owner 12/19/2026, Option 1): in the depth look, on the phone's sheet and the wide pane alike, the jobs as a list with each one's state.
  const inDepth = !!(useKitHost() || {}).neuGuests;
  const helpList = roles.length > 0 ? (<div className="neu-g-help" data-helping-list>
    <p className="neu-g-fine"><HelpingMark /> Helping with</p>
    <ul>{roles.map((x) => <li key={x.itemType + ':' + x.itemId}><span>{x.label}</span><small>{helperWord(x.status)}</small></li>)}</ul>
  </div>) : null;
  const canNudge = !!onNudge && canNudgeGuest(ev, g);
  const sentMail = useSentMail(ev, g);
  const nudgeLine = nudgeRowLine(g, nudgeDeliveryFor(g, sentMail));
  const rename = (el) => {
    const p = renamedGuestPatch(g, el.value);
    if (!p) { el.value = g.name || ''; return; }
    save(guestFieldEdit(ev, i, p, (name || 'This guest') + ' is now ' + p.name + '.'));
  };
  const kids = Number(g.kids) || 0;
  const plusOk = ev.plusOnePolicy === 'plus_one_ok' || !!String(g.plusOne || '').trim();
  const kidsOk = ev.kidsPolicy === 'kids_welcome' || kids > 0;
  const told = isTold(guestToldMap(ev), g.id);
  const field = (fields) => save(guestFieldEdit(ev, i, fields, null));
  const [list, setList] = useState(null); // 'diets' | 'allergens' while its checklist is open
  const toggle = (f) => (x) => save(listToggleEdit(ev, i, f, x, name));
  const [panel, setPanel] = useState(null); // the depth look's one open row: 'meal' | 'plus' | 'kids'
  if (list) return <Checklist label={list === 'diets' ? 'Diet' : 'Allergies'} items={list === 'diets' ? DIET_RULES : ALLERGENS} on={g[list]} onTap={toggle(list)} onDone={() => setList(null)} back={first} />;
  // ONE GUEST, IN THE DEPTH LOOK (canvas GA1; hostv2 ?neu=1, the phone sheet only): her reply first as three keys, then
  // rows that open in place (meal and needs, her +1, children), how to reach her, her group, and the quiet acts. The
  // same fields and the same edits as below; only the order and the surfaces change.
  if (neu) {
    const mealBits = [guestMeal(g), ...(Array.isArray(g.diets) ? g.diets : []), ...(Array.isArray(g.allergens) ? g.allergens : []), String(g.needs || '').trim()].filter(Boolean);
    const plusName = String(g.plusOne || '').trim();
    const row = (k, label, val, body) => (<>
      <button type="button" className="neu-g-row" data-neu-row={k} aria-expanded={panel === k} onClick={() => setPanel(panel === k ? null : k)}>
        <span className="neu-g-rowl">{label}</span><span className="neu-g-rowv">{val}</span>{panel === k ? chevDown : chev}
      </button>
      {panel === k && <div className="neu-g-panel" data-neu-panel={k}>{body}</div>}
    </>);
    return (<div className="neu-g-guest" data-neu-guest>
      <div className="neu-g-seg" role="group" aria-label="Reply">
        {['yes', 'maybe', 'no'].map((k) => <button key={k} type="button" aria-pressed={r === k} onClick={() => save(rsvpEdit(ev, i, r === k ? '' : RSVP_VALUE[k]))}>{REPLY[k]}</button>)}
      </div>
      <p className="neu-g-fine">{r === 'pending' ? 'No reply yet. Tap one to mark it for them.' : 'Tap the lit one again for no reply.'}</p>
      {row('meal', 'Meal and needs', mealBits.length ? mealBits.slice(0, 2).join(' · ') + (mealBits.length > 2 ? ' +' + (mealBits.length - 2) : '') : 'None yet', (<>
        <MealPick label={'Meal for ' + name} value={g.meal} onPick={(m) => save(mealEdit(ev, i, 'meal', m, name))} />
        <div className="grp lists">
          <ListRow label="Diet" on={g.diets} onOpen={() => setList('diets')} onRemove={toggle('diets')} />
          <ListRow label="Allergies" on={g.allergens} onOpen={() => setList('allergens')} onRemove={toggle('allergens')} />
        </div>
        <Field label="Other needs" placeholder="Anything else, if any" value={g.needs} onSave={(v) => field({ needs: v })} />
      </>))}
      {plusOk && row('plus', 'Their +1', plusName || (!plusOneCount(g) ? 'None yet' : r === 'yes' ? 'Coming · name not given' : 'Name not given'), (<>
        <Field label="Plus one name" placeholder="Their +1’s name, if any" value={g.plusOne} onSave={(v) => field({ plusOne: v })} />
        {plusOneCount(g) > 0 && (<>
          <MealPick label={'Meal for ' + (plusName || 'their +1')} value={g.plusOneMeal} onPick={(m) => save(mealEdit(ev, i, 'plusOneMeal', m, plusName || 'Their +1'))} />
          <Field label={'Dietary needs for ' + (plusName || 'their +1')} placeholder="Dietary needs, if any" value={g.plusOneNeeds} onSave={(v) => field({ plusOneNeeds: v })} />
        </>)}
      </>))}
      {kidsOk && row('kids', 'Children', kids ? String(kids) : 'None', (<>
        <div className="stepper">
          <span className="num" data-kids>{kids}</span>
          <span className="btns">
            <button aria-label={'Remove a child from ' + name + '’s party'} onClick={() => field({ kids: Math.max(0, kids - 1) })}>−</button>
            <button aria-label={'Add a child to ' + name + '’s party'} onClick={() => save(guestFieldEdit(ev, i, { kids: kids + 1 }, kidsAddedLine(kids + 1, name)))}>+</button>
          </span>
        </div>
        <p className="fine">Children count in the food plan at a lighter portion.</p>
      </>))}
      <div className="neu-g-two">
        <label className="neu-g-lab">Phone<ContactField kind="phone" label="Phone" value={g.phone} onSave={(v) => field({ phone: v })} /></label>
        <label className="neu-g-lab">Email<ContactField kind="email" label="Email" value={g.email} onSave={(v) => field({ email: v })} /></label>
      </div>
      {(contactHref('call', g.phone) || contactHref('email', g.email)) && (
        <div className="seg reach" role="group" aria-label={'Reach ' + first}>
          <ContactLink kind="call" value={g.phone} name={first} />
          <ContactLink kind="text" value={g.phone} name={first} />
          <ContactLink kind="email" value={g.email} name={first} />
        </div>
      )}
      <label className="neu-g-lab">Group<PickOrNew className="gk-field" label="Group" noneLabel="No group" newLabel="New group…" options={guestGroupOptions(ev.guests, g.group)} value={g.group} onPick={(v) => { if (v !== String(g.group || '')) field({ group: v }); }} /></label>
      <label className="neu-g-lab">Name<input key={g.id + '|' + name} className="gk-field" aria-label="Name" defaultValue={name} autoComplete="off"
        onBlur={(e) => rename(e.currentTarget)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }} /></label>
      {helpList}
      <div className="neu-g-quiet">
        <button type="button" className="neu-g-plain" data-told aria-pressed={told} onClick={() => save(toldEdit(ev, g.id, name, 'other', new Date().toISOString()))}>I told {first} myself{told ? ' ✓' : ''}</button>
        {canNudge && <button type="button" className="neu-g-plain" data-nudge-one onClick={() => onNudge(g.id)}>Nudge {first}{nudgeLine ? <small>{nudgeLine}</small> : null}</button>}
        <button type="button" className="neu-g-plain is-danger" onClick={() => { onDone(); save(removeGuestEdit(ev, i)); }}>Remove {name || 'this guest'}</button>
      </div>
      <p className="neu-g-fine">Every change saves as you make it, with Undo.</p>
    </div>);
  }
  return (<>
        <input key={g.id + '|' + name} className="gk-field" aria-label="Name" defaultValue={name} autoComplete="off"
          onBlur={(e) => rename(e.currentTarget)} onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); e.currentTarget.blur(); } }} />
        {/* CONTACT COMES WITH THE NAME (owner, 12/5/2026): how to reach them
            sits right under the name, not below the meal and the +1. */}
        <h3 className="lbl">How to reach them</h3>
        <ContactField kind="phone" label="Phone" value={g.phone} onSave={(v) => field({ phone: v })} />
        <ContactField kind="email" label="Email" value={g.email} onSave={(v) => field({ email: v })} />
        {roles.length > 0 && (inDepth ? helpList : <p className="fine" data-helping>Helping with: {roles.map((x) => x.label).join(', ')}</p>)}
        {(contactHref('call', g.phone) || contactHref('email', g.email)) && (
          <div className="seg reach" role="group" aria-label={'Reach ' + first}>
            {/* A glyph and a word (ContactLink): the row already names the guest, so the word is the act. */}
            <ContactLink kind="call" value={g.phone} name={first} />
            <ContactLink kind="text" value={g.phone} name={first} />
            <ContactLink kind="email" value={g.email} name={first} />
          </div>
        )}
        {canNudge && (
          <div className="grp">
            <button className="row gk-go" data-nudge-one onClick={() => onNudge(g.id)}>
              <span className="nm">Nudge {first}{nudgeLine && <small>{nudgeLine}</small>}</span>{chev}
            </button>
          </div>
        )}
        <h3 className="lbl">Reply</h3>
        <div className="seg" role="group" aria-label="Reply">
          {['yes', 'maybe', 'no', 'pending'].map((k) => <button key={k} aria-pressed={r === k} onClick={() => save(rsvpEdit(ev, i, RSVP_VALUE[k]))}>{k === 'pending' ? 'No reply' : REPLY[k]}</button>)}
        </div>
        <h3 className="lbl">Meal</h3>
        <MealPick label={'Meal for ' + name} value={g.meal} onPick={(m) => save(mealEdit(ev, i, 'meal', m, name))} />
        {/* Diet and allergies asked apart, from the guest form's own lists
            (owner, 11/25/2026); the free text is for anything else. */}
        <div className="grp lists">
          <ListRow label="Diet" on={g.diets} onOpen={() => setList('diets')} onRemove={toggle('diets')} />
          <ListRow label="Allergies" on={g.allergens} onOpen={() => setList('allergens')} onRemove={toggle('allergens')} />
        </div>
        <Field label="Other needs" placeholder="Anything else, if any" value={g.needs} onSave={(v) => field({ needs: v })} />
        {plusOk && (<>
          <h3 className="lbl">Their +1</h3>
          <Field label="Plus one name" placeholder="Their +1’s name, if any" value={g.plusOne} onSave={(v) => field({ plusOne: v })} />
          {plusOneCount(g) > 0 && (<>
            <MealPick label={'Meal for ' + (String(g.plusOne || '').trim() || 'their +1')} value={g.plusOneMeal} onPick={(m) => save(mealEdit(ev, i, 'plusOneMeal', m, String(g.plusOne || '').trim() || 'Their +1'))} />
            <Field label={'Dietary needs for ' + (String(g.plusOne || '').trim() || 'their +1')} placeholder="Dietary needs, if any" value={g.plusOneNeeds} onSave={(v) => field({ plusOneNeeds: v })} />
          </>)}
        </>)}
        {kidsOk && (<>
          <h3 className="lbl">Children</h3>
          <div className="grp"><div className="stepper">
            <span className="num" data-kids>{kids}</span>
            <span className="btns">
              <button aria-label={'Remove a child from ' + name + '’s party'} onClick={() => field({ kids: Math.max(0, kids - 1) })}>−</button>
              <button aria-label={'Add a child to ' + name + '’s party'} onClick={() => save(guestFieldEdit(ev, i, { kids: kids + 1 }, kidsAddedLine(kids + 1, name)))}>+</button>
            </span>
          </div></div>
          <p className="fine">Children count in the food plan at a lighter portion.</p>
        </>)}
        <PickOrNew className="gk-field" label="Group" noneLabel="No group" newLabel="New group…" options={guestGroupOptions(ev.guests, g.group)} value={g.group} onPick={(v) => { if (v !== String(g.group || '')) field({ group: v }); }} />
        <div className="grp" style={{ marginTop: 16 }}>
          <button className="row gk-go" data-told aria-pressed={told} onClick={() => save(toldEdit(ev, g.id, name, 'other', new Date().toISOString()))}>
            <span className="nm">I told {first} myself<small>A note for you. Nothing is sent.</small></span>{told ? <span className="check" aria-label="Done">✓</span> : null}
          </button>
          <button className="row danger" onClick={() => { onDone(); save(removeGuestEdit(ev, i)); }}>Remove {name || 'this guest'}</button>
        </div>
        {keys && <p className="keys" data-keys><span><kbd>↑</kbd> <kbd>↓</kbd> next name</span><span><kbd>/</kbd> find</span><span><kbd>N</kbd> add a name</span><span><kbd>Y</kbd> <kbd>M</kbd> <kbd>X</kbd> reply</span></p>}
  </>);
}

// NEXT-THROUGH (owner, 12/15/2026: "guests lists should be swipe or click through to next"): one opened guest, with Previous / "3 of 12"
// / Next, swipe and arrow keys, in the order and filter of the list she came from (`ids`). The shared hook and keys
// (hostv2/src/useSiblingNav, SiblingNav); nothing here is its own swipe code.
function GuestStage({ ids, g, onGo, children }) {
  const nav = useSiblingNav({ ids, currentId: g.id, onGo, noun: 'guest', name: g.name });
  return (<div {...nav.stageProps}><SiblingNav nav={nav} className="gk-sibnav" />{children}</div>);
}

// On a phone, one guest is a sheet (UX_12); on an iPad it is the detail pane,
// or a pushed page in portrait (UX_13). The same detail in each.
function GuestSheet({ ev, g, i, save, onDone, onNudge, ids, onGo }) {
  const name = String(g.name || '').trim();
  const host = useKitHost();
  return (
    <Sheet label={name} onDone={onDone}>
      <div className="grabber" aria-hidden="true" />
      <div className="sheethead"><h2>{name}</h2><button className="link" onClick={onDone}>Done</button></div>
      <GuestStage ids={ids} g={g} onGo={onGo}><GuestDetail key={g.id} ev={ev} g={g} i={i} save={save} onDone={onDone} onNudge={onNudge} neu={neuGuestOn(host)} /></GuestStage>
    </Sheet>
  );
}

export default function GuestsPage({ ev, save, sample, nav, status, onInvite, onInviteLate, onUpdates, layout = 'phone', openSheet = null, handoff = null, answersCheck = null, agesAsk = null }) {
  const host = useKitHost();
  const qs = guestQuestions(ev);
  const [count, setCount] = useState(() => Number(ev.guestEstimate) || Number(guestCountFor(ev).count) || 20);
  const [text, setText] = useState('');
  // The add box's own "Email or phone" for one guest (owner, 12/5/2026).
  const [contact, setContact] = useState('');
  const [contactLeft, setContactLeft] = useState(false);
  const [couple, setCouple] = useState(null); // { lines, guests } after a couple was split
  const [find, setFind] = useState('');
  const [helpOn, setHelpOn] = useState(false); // the Helping key (depth look): only guests who have a job on the plan
  const [replyKey, setReplyKey] = useState(null); // the reply tile in force ('yes' | 'maybe' | 'pending' | 'no'); lib/guestReplyFilter
  const [open, setOpen] = useState(null);
  const [answers, setAnswers] = useState(false);
  // openSheet 'nudge': hostv2's nudge door under ?parts=new (one invite path, 12/2/2026). 'lock': a count step she ticked (12/28/2026).
  const [sheet, setSheet] = useState(() => (openSheet === 'nudge' || openSheet === 'lock' ? openSheet : null)); // 'nudge' | 'lock' | 'add' | 'more' | 'import'
  const [nudgeOnly, setNudgeOnly] = useState(null); // a guest id: the guest sheet's "Nudge Ava"
  const nudgeOne = (id) => { if (layout === 'phone') setOpen(null); setNudgeOnly(id); };
  // The one open group. undefined: not yet chosen (on an iPad split, the
  // selected guest's group opens, so the selection is in view); null: all closed.
  // Remembered per plan in this browser, never in the plan (owner, 11/26/2026:
  // "remember the open group across reloads").
  const [group, setGroupState] = useState(() => readOpenGroup(ev.id));
  const setGroup = (k) => { setGroupState(k); writeOpenGroup(ev.id, k); };
  const [waiting, setWaiting] = useState(0);
  const [swiped, setSwiped] = useState(null); // the one row swiped open: { id, side }
  // SELECT MODE (owner 12/17/2026, slice 3): pick several names, then mark, nudge or remove them in one go. The depth look only (the host hands it in).
  const selectOn = !!(host && host.neuGuests);
  const [selecting, setSelecting] = useState(false);
  const [picked, setPicked] = useState([]);       // ids ticked; what counts is `sel` below (ticked AND shown)
  const [nudgeMany, setNudgeMany] = useState(false);
  useGuestQuestions(getLastSyncTime(ev.id) ? ev.id : null, setWaiting);
  const [shareLine, setShareLine] = useState('');
  // SHARE THE LINK: the checked reply link (lib/inviteSend), through the phone's
  // share sheet, else copied. A completed share is the invite going out.
  const shareLink = async () => {
    setShareLine('Checking your reply link…');
    let x; try { x = await replyLinkFor(ev); } catch { x = { url: '', reason: 'unavailable' }; }
    if (!x.url) {
      // The words and the action are linkNotReady's (signed in, signed out, sample).
      const acct = await readAcct();
      const n = linkNotReady({ reason: x.reason, signedIn: acct.state === 'in', host });
      setShareLine({ text: [n.head, n.why].filter(Boolean).join(' '), action: n.action, label: n.label });
      return;
    }
    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({ ...shareWords(ev, x.url), url: x.url });
        setShareLine('');
        const f = linkSharedFields(ev, new Date().toISOString());
        if (Object.keys(f).length) save({ patch: f, msg: 'Shared — the plan counts the invite as out.' });
        return;
      } catch (e) { if (e && e.name === 'AbortError') { setShareLine(''); return; } }
    }
    try { await navigator.clipboard.writeText(x.url); setShareLine('Link copied. Paste it anywhere guests will see it.'); }
    catch { setShareLine('Your reply link: ' + x.url); }
  };
  const download = () => { const f = guestListCsv(ev); downloadCSV(f.filename, f.content); save({ patch: {}, msg: f.msg }); };
  const guests = useMemo(() => (Array.isArray(ev.guests) ? ev.guests : []), [ev]);
  const named = guests.length;
  const coming = confirmedRsvpCovers(ev);
  const planned = guestCountFor(ev).count;
  // Names stay on the page once there are any, even after the count is locked
  // (locking writes guestMode 'count', as hostv2's lock does).
  // The plan as the path reads it: one source, shared with hostv2 (lib/guestPath).
  const ps = guestPathState(ev, { waiting });
  const change = lateChange(ev);   // the day, time or place moved since the invites (lib/lateChange)
  const head = guestsHeadline(ev);
  const { byName, locked, replyByPassed, toNudge, noReach, invited, replied } = ps;

  // One guest: the name and the add box's own contact field. A list: each line
  // carries its own ("name, then email or phone"), read by lib/guestEdits.
  const addLines = nameLines(text);
  const addMany = addLines.length > 1;
  const add = () => {
    const lines = addMany ? addLines : addLines.map((name) => ({ name, contact }));
    const ed = addNamesEdit(ev, lines, { splitCouples: true });
    if (!ed) return;
    const split = addLines.some((l) => detectCoupleNames(guestLine(l).name));
    if (save(ed)) { setText(''); setContact(''); setContactLeft(false); setCouple(split ? { lines, before: guests } : null); }
  };
  const keepAsWritten = () => {
    const ed = addNamesEdit({ ...ev, guests: couple.before }, couple.lines, { splitCouples: false });
    setCouple(null); if (ed) save(ed);
  };
  const indexOf = (g) => guests.findIndex((x) => x === g || (x.id && x.id === g.id));
  // Which groups have anyone (rows), and what each says (lib/guestTally, F-09,
  // 12/3/2026): Coming and Maybe count people, as the headline does; No reply
  // and Can't make it count invitations.
  const rows = { yes: 0, maybe: 0, pending: 0, no: 0 };
  for (const g of guests) rows[rsvpState(g)] = (rows[rsvpState(g)] || 0) + 1;
  const tally = guestTally(ev);
  const counts = { yes: tally.coming, maybe: tally.maybe, pending: tally.notReplied, no: tally.cantMakeIt };
  const finding = named >= FIND_FROM && find.trim();
  const turnout = ev.invitesSentAt ? turnoutLine(ev) : null;
  const [whyTurnout, setWhyTurnout] = useState(false);
  // One guest it may be: "Is that Eve Brooks?" under the list. Two or more: "Which Maria replied?" leads the page (owner 12/26/2026).
  const sameAsks = guests.map((row) => ({ row, who: askedGuests(guests, row) })).filter((x) => x.who.length === 1);
  // Her reply came through her own invite with other details (owner, 12/4/2026).
  const replyAsks = guests.filter((g) => g && g.repliedAs && repliedAsLine(g.repliedAs));
  const untold = notToldYet(ev);
  // Who sits where at 8 or more names (its own page, UX_12 §8a); guest photos
  // from the event day (the old sheet's rule). Each opens the host's own page.
  const seatingRow = !!(host && host.seating) && named >= FIND_FROM;
  const photosRow = !!(host && host.photos) && (() => { const d = String(ev.date || '').slice(0, 10); if (!d) return false; const n = new Date(); const t = n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0'); return d <= t; })();
  // A remembered group with no one left in it falls back to the default.
  // A HEADCOUNT HOST ISN'T CHASED FOR REPLIES (owner, 11/29/2026, "All
  // recommendations"): she chose a headcount, so names she lists are just names
  // until replies are something real: an invite went out, or someone answered.
  // (Read here, above `shown`, 12/17/2026: the pair look below decides what the plate shows from it.)
  const trackReplies = ev.guestMode !== 'count' || !!ev.invitesSentAt || guests.some((g) => rsvpState(g) !== 'pending');
  // THE REPLY FILTER AND WHAT THE PLATE SHOWS (owner, 12/17/2026): on the depth look's lists (the phone, and the wide pair's left plate)
  // the four reply tiles filter the list, from 8 names. There `shown` is the filter and Find together, because that is what the plate draws;
  // the sibling walk ("1 of 9", Next, Previous) and the arrow keys read it. They used to read the opened guest's reply group, a fold
  // those lists do not have, so the walk visited people the plate was not showing. The 820 classic list keeps its group fold.
  // THE PAIR RUNS AT EVERY TABLET WIDTH (owner, 12/18/2026, "go with your recommendations"): from 601 up, once replies matter, two plates (the guests, then Updates and
  // questions), with or without the sidebar beside them. It used to be 1024 and up only, so 601-1023 fell through to the classic one-plate page.
  const pairOk = !!(host && host.neuGuestsPair) && layout !== 'phone' && !qs.length && byName && named > 0 && trackReplies;
  const neuPlate = !!(host && host.neuGuests) && (layout === 'phone' || pairOk);
  const replyOn = neuPlate ? activeReplyKey(replyKey, named) : null;
  const openGroup = group === null || (group && guests.some((g) => rsvpState(g) === group)) ? group : (layout === 'split' && guests.length ? rsvpState((open != null && guests.find((g) => g.id === open)) || guests[0]) : null);
  // WHO HAS A JOB (owner 12/19/2026): one read, helperResponsibility.guestHelperRolesMap, shared by the token, the row, the Helping key and the sheet. Depth look only.
  const helpMap = useMemo(() => (selectOn ? guestHelperRolesMap(ev) : null), [selectOn, ev]);
  const helpShown = neuPlate && helpOn && named >= FIND_FROM && helpMap && (helpingGuests(guests, helpMap).length > 0 || helperOnlyShown(ev, '').length > 0); // the key counts people with a job, the ones off the list too (HelperOnlyRows)
  const shown = neuPlate ? (helpShown ? helpingGuests : (x) => x)(shownGuests(guests, replyOn, finding ? find : ''), helpMap) : finding ? findGuests(guests, find) : openGroup ? guests.filter((g) => rsvpState(g) === openGroup) : guests;
  const opened = open != null ? guests.find((g) => g.id === open) : null;
  const tablet = layout !== 'phone';
  // WHO IS SHOWN, FOR SELECTING: exactly the rows on screen. The depth look's list is `shown` (reply filter and Find); the classic list shows a Find result,
  // every name when replies are not tracked, or the one open group, and nothing while every group is closed. A name a filter or a closed group hides is never selected.
  const selectable = !selectOn ? [] : (neuPlate || finding ? shown : !trackReplies ? guests : openGroup ? shown : []).filter((g) => g && g.id != null);
  const selectIds = selectable.map((g) => g.id);
  const sel = selecting ? trimSelection(picked, selectIds) : [];
  const startSelect = (id) => { setSwiped(null); setOpen(null); setSelecting(true); setPicked(id != null ? [id] : []); };
  const endSelect = () => { setSelecting(false); setPicked([]); setNudgeMany(false); setTimeout(() => { const m = document.querySelector('.gk .pageacts [aria-label="More"]'); if (m) m.focus({ preventScroll: true }); }, 0); };
  const markSel = (v) => { const ed = bulkMarkEdit(ev, sel, v); if (ed && save(ed) !== false) setPicked([]); };
  const removeSel = () => { const ed = bulkRemoveEdit(ev, sel); if (ed && save(ed) !== false) setPicked([]); };
  const nudgeSel = bulkNudgeFor(ev, sel);
  // THE DEPTH LOOK'S BODY (hostv2 ?neu=1, phone; canvas GI/GA): the shell hands it in through the kit host, so off the flag this is null and nothing below changes.
  // An empty list on a wider screen gets the room too (GI2): the pair and the split detail pane need names to show.
  let NeuBody = host && host.neuGuests && (!tablet || (!guests.length && !qs.length)) ? host.neuGuests : null;
  // "WHICH ONE REPLIED?" (owner 12/26/2026): the oldest waiting one, after any setup question, never over select mode. It leads the page on a phone and takes the
  // right side when wide (unless a guest is open there), and the page's bottom key steps aside while it is up.
  const q = !qs.length && !selecting ? whichRepliedAsk(ev) : null;
  const ask = q ? { q, pick: (id) => save(sameGuestEdit(ev, q.rowId, id)) } : null;
  const askAside = !!ask && layout === 'split' && !pairOk;
  // SPLIT (UX_13): the detail pane always shows someone once there are names.
  const shownGuest = layout === 'split' && !qs.length && byName ? (opened || (askAside ? null : shown[0]) || null) : null;
  // In the pair nobody is selected until a name is opened (the right plate shows Updates), so the first arrow press opens the FIRST name, not the second.
  const selectedId = layout === 'split' && !pairOk ? (shownGuest && shownGuest.id) : open;

  // KEYBOARD (UX_13 §4, owner: "keep shortcuts"): tablets only, never while typing.
  useEffect(() => {
    if (!tablet) return undefined;
    const onKey = (e) => {
      if (e.key === 'Escape') { if (typingIn(document.activeElement)) document.activeElement.blur(); else setOpen(null); return; }
      if (typingIn(document.activeElement) || e.metaKey || e.ctrlKey || e.altKey) return;
      if (selecting) return;   // select mode has its own keys (below); Y, M, X and the arrows must not mark or move a guest it is not showing
      const cur = shown.findIndex((g) => g.id === selectedId);
      const sel = shown[cur] || null;
      if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
        e.preventDefault();
        const n = shown[Math.min(shown.length - 1, Math.max(0, cur + (e.key === 'ArrowDown' ? 1 : -1)))];
        if (n) { setOpen(layout === 'split' ? n.id : n.id); const el = document.querySelector('[data-guest="' + n.id + '"]'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'nearest' }); }
      } else if (e.key === '/') { e.preventDefault(); const f = document.getElementById('findguest') || document.getElementById('addname'); if (f) f.focus(); }
      else if (e.key === 'n' || e.key === 'N') { e.preventDefault(); const f = document.getElementById('addname'); if (f) f.focus(); }
      else if (sel && (e.key === 'y' || e.key === 'Y')) save(rsvpEdit(ev, indexOf(sel), 'Yes'));
      else if (sel && (e.key === 'm' || e.key === 'M')) save(rsvpEdit(ev, indexOf(sel), 'Maybe'));
      else if (sel && (e.key === 'x' || e.key === 'X')) save(rsvpEdit(ev, indexOf(sel), 'No'));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  // ESCAPE WITH A GUEST OPEN, ON A TABLET OR DESKTOP: the handler above closes the guest, but the shell's own Escape (close this page) then saw an unhandled key
  // and left the page too. This marks THAT Escape handled, and only that one, in the capture phase (before the shell's). It leaves the key to its owner when
  // a sheet or dialog is over the guest (Add names, the nudge, any modal), when the portrait shell menu is open, when focus is in a field (a select too: the shell asks the same test, guestsKit/escapeOwner.js) or an IME is composing,
  // when select mode has the keys, or when something already handled it. Then nothing here changes: the base behavior stands.
  useEffect(() => {
    if (!tablet || open == null) return undefined;
    const onEsc = (e) => {
      if (e.key !== 'Escape' || e.defaultPrevented || e.isComposing || e.metaKey || e.ctrlKey || e.altKey) return;
      if (escapeBelongsToField(document.activeElement) || escapeBelongsToField(e.target) || selecting) return;   // the shell's own test (escapeOwner.js): a field's Escape is the field's
      if (document.querySelector('[role="dialog"][aria-modal="true"]:not([data-guests-kit]), [data-shellmenu="1"]')) return;
      e.preventDefault();
    };
    window.addEventListener('keydown', onEsc, true);
    return () => window.removeEventListener('keydown', onEsc, true);
  }, [tablet, open, selecting]);
  // SELECT MODE'S KEYS (every layout; a keyboard on a phone or an iPad too): S turns it on and off, Escape leaves it. Never while typing, never with a
  // modifier, and never while a sheet is open over the list (the guest sheet, the nudge, the More sheet): that sheet has the keyboard.
  useEffect(() => {
    if (!selectOn) return undefined;
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || typingIn(document.activeElement)) return;
      if (sheet || nudgeOnly != null || nudgeMany || answers || (opened && layout === 'phone')) return;
      if (e.key === 's' || e.key === 'S') {
        if (!byName || !named || qs.length) return;
        e.preventDefault(); if (selecting) endSelect(); else startSelect();
      } else if (e.key === 'Escape' && selecting) { e.preventDefault(); endSelect(); }   // preventDefault: the shell's own Escape (close this page) leaves a handled key alone
    };
    // Capture phase, as the vendor sheet's Escape is: this runs before the shell's, which reads defaultPrevented.
    window.addEventListener('keydown', onKey, true);
    return () => window.removeEventListener('keydown', onKey, true);
  });
  // On the way in, bring the list into view when it is below the fold (the upright iPad's page is long: the names sit under the headline and the path).
  useEffect(() => {
    if (!selecting) return undefined;
    const t = setTimeout(() => { const el = document.querySelector('[data-select-all]'); if (el && el.getBoundingClientRect().top > window.innerHeight * 0.5 && el.scrollIntoView) el.scrollIntoView({ block: 'center' }); }, 0);
    return () => clearTimeout(t);
  }, [selecting]);
  // A NAME A FILTER, FIND OR A CLOSED GROUP HIDES IS DESELECTED FOR GOOD, not parked: clearing Find must not bring ticks back that nobody can see.
  useEffect(() => { if (selecting && sel.length !== picked.length) setPicked(sel); });

  // SHIFT- OR COMMAND-CLICK A NAME, OR HOLD IT ON TOUCH, TURNS SELECT MODE ON WITH THAT GUEST TICKED. One delegated handler on the list's section, so
  // the tokens, the rows and the wide pair's plate all get it, and the row's own tap and swipe are untouched when none of this happens.
  // LONG_PRESS_MS is the platform's own press-and-hold time (iOS and Android open a context menu at about half a second); it is not a design token.
  const LONG_PRESS_MS = 500;
  const hold = useRef(null);      // { id, x, y, timer }
  const heldOpen = useRef(false); // a hold just turned select mode on: swallow the click that follows the lift
  const guestIdIn = (el) => { const t = el && el.closest ? el.closest('[data-tok],[data-guest]') : null; if (!t) return null; const raw = t.getAttribute('data-tok') || t.getAttribute('data-guest'); const g = guests.find((x) => String(x.id) === raw); return g ? g.id : null; };
  const stopHold = () => { if (hold.current) { clearTimeout(hold.current.timer); hold.current = null; } };
  useEffect(() => stopHold, []); // eslint-disable-line react-hooks/exhaustive-deps
  const selectGestures = !selectOn || !byName || qs.length || !named ? {} : {
    onClickCapture: (e) => {
      if (heldOpen.current) { heldOpen.current = false; e.preventDefault(); e.stopPropagation(); return; }
      if (selecting || !(e.shiftKey || e.metaKey || e.ctrlKey)) return;
      const id = guestIdIn(e.target); if (id == null) return;
      e.preventDefault(); e.stopPropagation(); startSelect(id);
    },
    onPointerDown: (e) => {
      stopHold(); heldOpen.current = false;
      if (selecting || e.pointerType !== 'touch') return;
      const id = guestIdIn(e.target); if (id == null) return;
      hold.current = { x: e.clientX, y: e.clientY, timer: setTimeout(() => { hold.current = null; heldOpen.current = true; startSelect(id); }, LONG_PRESS_MS) };
    },
    onPointerMove: (e) => { const h = hold.current; if (h && Math.hypot(e.clientX - h.x, e.clientY - h.y) > 8) stopHold(); },   // a drag is a scroll or a swipe, not a hold
    onPointerUp: stopHold, onPointerCancel: stopHold,
    onContextMenu: (e) => { if ((e.nativeEvent && e.nativeEvent.pointerType === 'touch') || heldOpen.current) { if (guestIdIn(e.target) != null) e.preventDefault(); } },
  };

  // THE PATH AND THE BOTTOM BUTTON come from one place (guestPath), so the lit
  // step is always the button. LOCK THE COUNT stays the button after the reply-by
  // date, and nowhere else (owner, 11/25/2026).
  const path = guestPath(ps, 'Plan for ' + count);
  const answersVal = (path.steps.find((x) => x.k === 'answers') || {}).val || '';   // "N to answer", the ones left for later too
  const focusAdd = () => { const f = document.getElementById('addname'); if (f) f.focus(); };
  const GO = {
    plan: () => save(countEdit(ev, count)),
    add: () => { if (text.trim()) add(); else focusAdd(); },
    invite: onInvite,
    lock: () => setSheet('lock'),
    nudge: () => setSheet('nudge'),
    // The first waiting guest with no phone or email, cursor in Phone.
    reach: () => {
      const id = ps.noReachIds[0];
      if (id == null) return;
      setOpen(id);
      setTimeout(() => { const f = document.querySelector('input[aria-label="Phone"]'); if (f) f.focus(); }, 0);
    },
  };
  // The wait is a line, not a button (2a): at the bottom on a phone, under the headline on a tablet.
  const waitLine = path.action && path.action.kind === 'wait' ? path.action.label : null;
  // "Add names" says who it adds once she has typed (UX_12: the label says what happens).
  const addPreviewNow = addMany ? addPreview(addLines) : null;
  const firstName = addLines.length ? guestLine(addLines[0]).name : '';
  const addLabel = addMany ? 'Add ' + addPreviewNow.count + (addPreviewNow.count === 1 ? ' guest' : ' guests') : firstName ? 'Add ' + firstName : null;
  const action = path.action && !waitLine && { label: path.action.kind === 'add' && addLabel ? addLabel : path.action.label, go: GO[path.action.kind] };
  // A step you can tap: where it leads. Later steps with nowhere to go yet are plain rows.
  const TAP = {
    answers: !qs.length ? () => setAnswers(true) : null,
    names: !byName ? null : named ? () => setSheet('add') : focusAdd,
    invite: onInvite,
    replies: ev.invitesSentAt && toNudge ? () => setSheet('nudge') : ev.invitesSentAt && noReach ? () => GO.reach() : null,
    count: replyByPassed || locked ? () => setSheet('lock') : null,
  };
  const stepRow = (st) => {
    const inner = (<>
      <span className={'mark s-' + st.state} aria-hidden="true">{st.state === 'done' ? '✓' : ''}</span>
      <span className="nm">{st.label}{st.k === 'answers' && !qs.length && <small>{answersLine(ev)}</small>}</span>
      {st.val && <span className={'val' + (st.state === 'now' ? ' next' : '')}>{st.val}</span>}
    </>);
    const a = { key: st.k, 'data-step': st.k, 'data-state': st.state, 'aria-current': st.state === 'now' ? 'step' : undefined };
    return TAP[st.k] ? <button className={'row gk-go step s-' + st.state} {...a} onClick={TAP[st.k]}>{inner}{chev}</button>
      : <div className={'row step s-' + st.state} {...a}>{inner}</div>;
  };
  const pathEl = (
    <div className="grp path" data-path aria-label="Your guests, start to finish">
      {path.steps.map(stepRow)}
      <button className="row gk-go step" data-step="updates" onClick={onUpdates}>
        <span className="mark" aria-hidden="true" /><span className="nm">Updates and questions</span>
        {waiting > 0 ? <span className="val warn" data-questions-waiting>{questionsWaitingLine(waiting)}</span>
          : change && <span className="val warn" data-late-row>{change.short}</span>}{chev}
      </button>
    </div>
  );

  // The same question in the kit's own rows (without the depth look).
  const askCard = ask && (
    <div className="grp" data-which={ask.q.rowId} role="group" aria-label={ask.q.heading}>
      <div className="row"><span className="nm">{ask.q.heading}<small>{(ask.q.of > 1 ? ask.q.n + ' of ' + ask.q.of + ' · ' : '') + ask.q.said}</small>{ask.q.note && <small>“{ask.q.note}”</small>}</span></div>
      {ask.q.choices.map((c) => <button className="row gk-go" key={String(c.id)} data-which-pick={c.id || 'else'} onClick={() => ask.pick(c.id)}><span className="nm">{c.label}<small>{c.sub}</small></span>{chev}</button>)}
      <div className="row"><span className="nm"><small>{ask.q.saved}</small></span></div>
    </div>
  );
  // The page owns its screen and its bottom button (one primary, same place).
  const actionEl = ask && !opened ? null : waitLine ? (tablet ? null : <div className="action"><p className="fine" data-nudge-wait>{waitLine}</p></div>)
    : action && <div className="action">{action.href
      ? <a className="primary" href={action.href}>{action.label}</a>
      : <button className="primary" onClick={action.go}>{action.label}</button>}</div>;
  // A row that says "Add email or phone" opens its guest with the cursor in Phone.
  const openGuest = (g) => {
    setOpen(g.id);
    if (guestReachTag(g)) setTimeout(() => { const f = document.querySelector('input[aria-label="Phone"]'); if (f) f.focus(); }, 0);
  };
  // 12/17/2026: in the wide pair a row is selected only when its guest is open; the right plate shows Updates until one is, so the first name must not look picked.
  const row = (g) => (
    <GuestRow key={g.id || g.name} g={g} tags={guestRowTags(g, guests)} reach={guestReachTag(g)} selected={!selecting && (pairOk ? g.id === open : tablet && g.id === selectedId)} onOpen={() => openGuest(g)}
      pick={selecting ? { on: sel.includes(g.id), toggle: () => setPicked(toggleId(sel, g.id)) } : null}
      open={swiped && swiped.id === g.id ? swiped.side : null} setOpen={(side) => setSwiped(side ? { id: g.id, side } : null)}
      onReply={(v) => save(rsvpEdit(ev, indexOf(g), v))} onRemove={() => save(removeGuestEdit(ev, indexOf(g)))} replies={trackReplies} roles={helpMap ? helpMap.get(g.id) : null} />
  );
  // ONE ADD BOX (owner, 12/5/2026: contact comes with the name). One guest:
  // the name, and "Email or phone (optional)" under it. A pasted list: one
  // guest per line, name then email or phone, shown before anything saves.
  const contactIssue = !addMany && contactLeft ? ((contactFields(contact) || {}).problem || null) : null;
  const addBox = (<>
    <label className="lbl" htmlFor="addname">{addMany ? 'One guest per line: name, then email or phone' : 'Add a guest'}</label>
    <div className="addrow">
      <textarea className="gk-field" id="addname" ref={(el) => growToLines(el)} rows={addMany ? 4 : 1} placeholder="For example: Jamie Lee" value={text} onChange={(e) => setText(e.target.value)} />
      {text.trim() && !addMany && <button className="link" onClick={add}>Add</button>}
    </div>
    {!addMany && (
      <input className="gk-field" id="addcontact" type="text" inputMode="email" autoComplete="off" aria-label="Email or phone (optional)" placeholder="Email or phone (optional)"
        value={contact} aria-invalid={contactIssue ? true : undefined} onChange={(e) => setContact(e.target.value)} onBlur={() => setContactLeft(true)}
        onKeyDown={(e) => { if (e.key === 'Enter' && text.trim()) { e.preventDefault(); add(); } }} />
    )}
    {contactIssue && <p className="fine warn" data-contact-problem>{contactIssue}</p>}
    {addMany ? (<>
      <h3 className="lbl">{addPreviewNow.count === 1 ? '1 guest will be added' : addPreviewNow.count + ' guests will be added'}</h3>
      <div className="grp" data-paste-preview>
        {addPreviewNow.rows.map((r, k) => <div className="row" key={k}><span className="nm">{r.name}<small className={r.warn ? 'warn' : undefined}>{r.line}</small></span></div>)}
      </div>
      {addPreviewNow.skipped > 0 && <p className="fine">{addPreviewNow.skipped === 1 ? 'A line with no name won’t be added.' : addPreviewNow.skipped + ' lines with no name won’t be added.'}</p>}
      {/* The page's own bottom button already says it on an empty list. */}
      {addPreviewNow.count > 0 && !(action && path.action.kind === 'add') && <button className="link" onClick={add}>{addLabel}</button>}
      <p className="fine">Email or phone is optional. A name alone is enough.</p>
    </>) : <p className="fine">Pasting a list? One guest per line: name, then email or phone.</p>}
    {couplesHint(ev) && <p className="fine" data-couples-hint>{couplesHint(ev)}</p>}
    {couple && <p className="gk-line" data-couple>Couples count as two people. <button className="link" onClick={keepAsWritten}>Keep as written</button></p>}
  </>);
  // SELECT ALL N: the list's first row while selecting, scoped to what is shown (a reply filter, Find, the open group).
  const selectAllEl = selecting ? <SelectAllRow selected={sel} shownIds={selectIds} onToggle={() => setPicked(selectAllIds(sel, selectIds))} /> : null;
  // THE SELECT BAR. It replaces the page's bottom key while selecting (one bar, one lit key) and carries the saved line with its Undo (the kit's own sits at
  // the top of the page). On a phone it docks at the bottom of the page. (The wide pair used to dock it at the foot of the left plate, a departure from UX_13;
  // that departure is gone: see the panel below.)
  // In the pair (every tablet width) the bar is the right plate's SELECTION PANEL instead (owner 12/18/2026): who is selected, the four mark keys, the lit nudge, Remove.
  // Done is then the top bar's one plain key (UX_13 §2: a pane's action lives in its top bar, and while selecting "Done" replaces it), so the panel carries none.
  const barEl = selecting ? <GuestSelectBar count={sel.length} nudge={nudgeSel} line={nudgeLine(nudgeSel)} saved={status}
    panel={pairOk ? { names: namesLine(selectedNames(guests, sel)), marks: sel.map((id) => guests.find((x) => x.id === id)).filter(Boolean).map(rsvpState) } : null}
    onMark={markSel} onNudge={() => setNudgeMany(true)} onRemove={removeSel} onDone={endSelect} /> : null;
  // + and ⋯, beside the title: adding names and everything else, off the page.
  const acts = (!qs.length || (byName && named > 0)) && (
    <span className="pageacts">
      {byName && named > 0 && <button className="ic" aria-label="Add names" onClick={() => setSheet('add')}>＋</button>}
      <button className="ic" aria-label="More" onClick={() => setSheet('more')}>⋯</button>
    </span>
  );
  // TWO PLATES (hostv2 ?neu=1, from 1024; canvas BX-guests): once replies matter, the reply ring and its one lit key on the left plate,
  // Updates and questions on the right. The shell hands the pair in through the kit host (off the flag it is null and nothing below
  // changes). The page's own Back, title and Add/More keys stay above the plates; the room (every guest) opens in the left plate.
  const pairShows = pairOk;
  const navInList = pairShows ? null : nav;
  if (pairShows) NeuBody = host.neuGuests;   // the room in the left plate is the depth look's own (tokens, households), as on a phone
  const lateOut = ev.invitesSentAt ? lateInvite(ev) : null;
  // The head says "Replies by Dec 24" while someone is still out; "Your answers" then leaves the day out (lib/guestRows replyByShown: one reader, said once).
  const replyByDay = replyByShown(ev, { pending: counts.pending, passed: replyByPassed, late: lateOut });
  const neuBundle = NeuBody ? { ask: askAside ? null : ask, find, setFind, replyKey: replyOn, setReplyKey, helpMap, helpOn, setHelpOn, row, selecting, selectAllEl,   // `row` is the list's own row (GuestRow, with its swipe): the depth look draws it under a reply filter, so there is one row
    inPair: pairShows, ev, save, ps, steps: path.steps, qs, count, setCount, planned, named, guests, counts, byName, trackReplies, openGuest,
    text, setText, add: () => { const ed = addNamesEdit(ev, addLines, { splitCouples: true }); if (!ed) return; const split = addLines.some((l) => detectCoupleNames(guestLine(l).name)); if (save(ed)) { setText(''); setContact(''); setCouple(split ? { lines: addLines, before: guests } : null); } },
    couple, coupleName: couple ? ((couple.lines || []).map((l) => guestLine(l).name).find((n) => detectCoupleNames(n)) || '') : '', preview: addPreviewNow, keyAdds: !!(action && path.action.kind === 'add' && addLabel), keepAsWritten, hint: couplesHint(ev), answersLine: answersLine(ev), answersVal, openAnswers: () => setAnswers(true), onUpdates, waiting, change, onInvite, late: lateOut, onInviteLate, replyByDay, openLock: () => setSheet('lock'), inviteVal: ((path.steps.find((x) => x.k === 'invite') || {}).val) || '',
    canAdd: byName && !locked,
  } : null;
  // The sheets the + and ⋯ keys open. Their own element, so the pair look (whose Replies plate shows a summary, not the list) still
  // draws them: they used to live inside the list, which that plate did not render, so + and ⋯ did nothing there.
  const sheetsEl = (<>
      {sheet === 'add' && (
        <Sheet label="Add names" onDone={() => setSheet(null)}>
          <div className="grabber" aria-hidden="true" />
          <div className="sheethead"><h2>Add names</h2><button className="link" onClick={() => setSheet(null)}>Done</button></div>
          {addBox}
        </Sheet>
      )}

      {sheet === 'more' && (
        <Sheet label="More about guests" onDone={() => setSheet(null)}>
          <div className="grabber" aria-hidden="true" />
          <div className="sheethead"><h2>Guests</h2><button className="link" onClick={() => setSheet(null)}>Done</button></div>
          {byName && (<div className="grp" data-more>
            {selectOn && named > 0 && !qs.length && <button className="row gk-go" data-select-guests onClick={() => { setSheet(null); startSelect(); }}><span className="nm">Select guests<small>Mark, nudge or remove several at once</small></span>{chev}</button>}
            <button className="row gk-go" data-share-link onClick={shareLink}><span>Share the link</span>{chev}</button>
            {named > 0 && <button className="row gk-go" data-download onClick={download}><span>Download the list</span>{chev}</button>}
            <button className="row gk-go" role="switch" aria-checked={ev.hostAlerts !== false} data-alerts onClick={() => save(replyAlertsEdit(ev))}>
              <span className="nm">Tell me when someone replies<small>By email and notifications, at most once an hour, or every 15 minutes on the day</small></span>
              <span className={'switch' + (ev.hostAlerts !== false ? ' on' : '')} aria-hidden="true" />
            </button>
          </div>)}
          <div className="grp" data-more-host>
            {host && host.qr && <button className="row gk-go" data-show-qr onClick={() => { setSheet(null); host.qr(); }}><span>Show QR code</span>{chev}</button>}
            {byName && <button className="row gk-go" data-import onClick={() => setSheet('import')}><span>Import a list</span>{chev}</button>}
          </div>
          {shareLine && <p className="fine" role="status" data-share-line>{typeof shareLine === 'string' ? shareLine : <>{shareLine.text}{shareLine.action === 'sign-in' && <> <button className="link" onClick={() => { setSheet(null); host.openSignIn(); }}>{shareLine.label}</button></>}{shareLine.action === 'try-again' && <> <button className="link" onClick={async () => { setShareLine('Checking your reply link…'); await retryPlanSave(ev); shareLink(); }}>{shareLine.label}</button></>}</>}</p>}
          {!host && <p className="fine">The QR code is in the current app for now. <a className="link" href="../hostv2/">Open the current app</a></p>}
        </Sheet>
      )}
      {sheet === 'nudge' && <NudgeSheet ev={ev} save={save} onDone={() => setSheet(null)} />}
      {sheet === 'import' && <ImportSheet ev={ev} save={save} onDone={() => setSheet(null)} />}
      {nudgeOnly != null && <NudgeSheet ev={ev} save={save} only={nudgeOnly} onDone={() => setNudgeOnly(null)} />}
      {nudgeMany && <NudgeSheet ev={ev} save={save} only={sel} onDone={() => setNudgeMany(false)} />}
      {sheet === 'lock' && <LockSheet ev={ev} save={save} onDone={() => setSheet(null)} />}
      {opened && layout === 'phone' && <GuestSheet ev={ev} g={opened} i={indexOf(opened)} save={save} onDone={() => setOpen(null)} onNudge={nudgeOne} ids={shown.map((x) => x.id)} onGo={setOpen} />}
  </>);
  const listPane = (<>
    <main className="view" data-view="guests">
    {pairShows ? null : typeof navInList === 'function' ? navInList(acts) : <>{navInList}{acts}</>}
    <section data-guests {...selectGestures}>
      {answersCheck}
      {/* THE STRONG HEADLINE (owner, 11/29/2026; UX_12 §4): who's coming of the
          plan, or the number she plans for; while a question is open, the
          question leads instead (lib/sectionHeadlines). */}
      {/* No eyebrow above the headline (owner, 11/25/2026, UX_12: "no eyebrows"):
          the figure leads, its line under it. */}
      {!NeuBody && head && <div className="gk-head" data-section-headline>
        <p className="gk-head-fig">{head.figure}</p>
        {head.sub && <p className="gk-head-sub">{head.sub}</p>}
      </div>}
      {/* A PART HANDS OVER (hostv2 ?neu=1 only; canvas HO2): once the count is
          locked, the host passes the done card in; nothing here otherwise. */}
      {locked > 0 && !qs.length && handoff}
      {waitLine && tablet && <p className="fine" data-nudge-wait>{waitLine}</p>}
      {!NeuBody && !trackReplies && named > 0 && !qs.length && <p className="sub" data-on-list>{'Planning around ' + planned + ' · ' + named + ' on the list'}{sample ? ' · Sample' : ''}</p>}
      {!NeuBody && planned && !(byName && named > 0 && !qs.length) && <p className="sub">{locked ? 'Locked at ' + locked : 'Planning for ' + planned}{byName && !qs.length ? ' · ' + named + ' named · ' + coming + ' coming' : ''}{sample ? ' · Sample' : ''}</p>}
      {/* The saved line is drawn once: in the wide pair the pair draws it above the plates (12/17/2026: it was drawn here too, inside the Replies plate). */}
      {!pairShows && !selecting && status}
      {!NeuBody && !askAside && ask && askCard}
      {NeuBody && <NeuBody p={neuBundle} />}
      {!NeuBody && qs.length > 0 && <div className="gk-card" data-question={qs[0]}><QuestionCard k={qs[0]} ev={ev} count={count} setCount={setCount} save={save} />
        <p className="fine"><button className="link" data-decide-later onClick={() => save(askLaterEdit(ev, qs[0]))}>Decide later</button></p></div>}

      {answers && <AnswersSheet ev={ev} save={save} onDone={() => setAnswers(false)} />}
      {!NeuBody && named > 0 && byName && !qs.length && trackReplies && <Headcount counts={counts} of={locked || planned} guests={ev.guests} />}
      {!NeuBody && named > 0 && byName && !qs.length && (() => {
        const t = partyTotals(guests);
        const bits = [t.plusOnes ? '+' + t.plusOnes + (t.plusOnes === 1 ? ' plus-one' : ' plus-ones') : '', t.kids ? t.kids + (t.kids === 1 ? ' kid' : ' kids') : ''].filter(Boolean);
        return bits.length ? <p className="fine" data-party>{bits.join(' · ')}{t.kids ? '. Food sizes kids lighter.' : '.'}</p> : null;
      })()}
      {/* THE REST OF THE LIST (G2c-2b-2b; owner, 11/28/2026; UX_12 §8a, render screen 1). */}
      {named > 0 && byName && !qs.length && turnout && (
        <p className="fine" data-turnout>{turnout.line} {whyTurnout ? <span data-turnout-why>{turnout.why}.</span> : <button className="link" onClick={() => setWhyTurnout(true)}>How we got this</button>}</p>
      )}
      {!qs.length && byName && sameAsks.map(({ row, who: [who] }) => {
        return (
          <div className="grp" key={'same-' + row.id} data-same={row.id} role="group" aria-label={'Is ' + row.name + ' ' + who.name + '?'}>
            <div className="row"><span className="nm">“{row.name}” replied. Is that {who.name}?</span></div>
            <button className="row gk-go" data-same-yes onClick={() => save(sameGuestEdit(ev, row.id, true))}><span className="nm">Same person</span>{chev}</button>
            <button className="row gk-go" data-same-no onClick={() => save(sameGuestEdit(ev, row.id, false))}><span className="nm">Different people</span>{chev}</button>
          </div>
        );
      })}
      {!qs.length && byName && replyAsks.map((g) => (
        <div className="grp" key={'as-' + g.id} data-replied-as-ask={g.id} role="group" aria-label={g.name + ' replied with other details'}>
          <div className="row"><span className="nm">{g.name}<small>{repliedAsLine(g.repliedAs)}</small></span></div>
          <button className="row gk-go" data-replied-as-use onClick={() => save(repliedAsEdit(ev, g.id, true))}><span className="nm">Use these details</span>{chev}</button>
          <button className="row gk-go" data-replied-as-keep onClick={() => save(repliedAsEdit(ev, g.id, false))}><span className="nm">Keep yours</span>{chev}</button>
        </div>
      ))}
      {!qs.length && byName && untold && <p className="fine warn" data-untold>{untold.line}</p>}
      {/* A question screen stays one question (UX_12: 40 words or fewer); the path returns once it's answered. */}
      {!NeuBody && !qs.length && <><h3 className="sh">Your guests, start to finish</h3>{pathEl}</>}

      {!NeuBody && !qs.length && !byName && (<>
        <h3 className="sh">Headcount</h3>
        <div className="grp"><div className="row">Planning around<span className="val">{planned}</span></div>
          <button className="row gk-go" onClick={() => save(modeEdit('list'))}>Switch to a list of names{chev}</button></div>
      </>)}

      {/* The roster stays under a waiting question (Guests round 1, F1, 12/15/2026): a question can wait for weeks and the names must not. */}
      {!NeuBody && byName && named > 0 && (<>
        {named >= FIND_FROM && <input className="gk-field" id="findguest" type="search" placeholder="Find someone on the list" aria-label="Find someone on the list" value={find}
          // THE FIRST LETTER BRINGS THE RESULTS UP (audit 12/17/2026, D8): on a phone the box sat low and the first results were under the bottom key.
          onChange={(e) => { const v = e.target.value; if (!find.trim() && v.trim() && e.currentTarget.scrollIntoView) e.currentTarget.scrollIntoView({ block: 'start' }); setFind(v); }} />}
        {finding ? (
          shown.length ? <div className="grp" data-names>{selectAllEl}{shown.map(row)}</div> : <p className="fine">No one here matches.</p>
        ) : !trackReplies ? (
          <div className="grp" data-names>{selectAllEl}{guests.map(row)}</div>
        ) : (
          <div className="grp" data-groups>
            {GROUPS.filter(([k]) => rows[k] > 0).map(([k, l]) => (
              <Fragment key={k}>
                <button className="row gk-go" data-group={k} aria-expanded={openGroup === k} onClick={() => setGroup(openGroup === k ? null : k)}>
                  <span className={'gk-dot ' + k} aria-hidden="true" /><span className="nm">{l}</span><span className="val">{counts[k]}</span>{openGroup === k ? chevDown : chev}
                </button>
                {openGroup === k && <div className="inset" data-names>{selectAllEl}{(() => {
                  // Read by group (Family, Friends) once any guest has one; everyone else last.
                  const h = households(shown);
                  return h ? h.map((x) => (
                    <Fragment key={'h-' + x.group}>
                      <p className="hh" data-household={x.group || 'none'}>{x.group || 'Everyone else'} · {x.guests.length}</p>
                      {/* A HOUSEHOLD IS A TRAY (canvas GI, GI3; ?neu=1 only: kit.css keeps the wrapper out of the layout off the flag). The group is the guest's own `group` (Family, Friends), as read by lib/guestRows households(). */}
                      <div className="hh-tray" data-tray={x.group || 'none'}>{x.guests.map(row)}</div>
                    </Fragment>
                  )) : shown.map(row);
                })()}</div>}
              </Fragment>
            ))}
          </div>
        )}
        {!selecting && <HelperOnlyRows ev={ev} find={finding ? find : ''} />}
      </>)}

      {!qs.length && byName && named > 0 && (seatingRow || photosRow) && (
        <div className="grp" data-links>
          {seatingRow && <button className="row gk-go" data-seating onClick={host.seating}><span className="nm">Who sits where<small>{named} names</small></span>{chev}</button>}
          {photosRow && <button className="row gk-go" data-photos onClick={host.photos}><span className="nm">Photos from guests</span>{chev}</button>}
        </div>
      )}

      {!NeuBody && !qs.length && byName && !named && (<>
        <p className="fine">Add who’s coming. Email or phone is how the invite reaches them.</p>
        {addBox}
      </>)}

      {/* An optional question comes after the list: first in the page it sat under the top bar's keys, and pushed the count down a phone. */}
      {!qs.length && !selecting && agesAsk}

      {!pairShows && sheetsEl}
    </section>
    </main>
    {pairShows ? null : selecting ? barEl : actionEl}
  </>);
  if (!tablet) return listPane;
  if (pairShows) {
    const Pair = host.neuGuestsPair;
    return (
      <Pair p={{
        ask, ev, save, counts, of: locked || planned, named, replyKey: replyOn, setReplyKey, toNudge, noReach, sample, status: selecting ? null : status, barEl, selecting,
        chrome: typeof nav === 'function' ? nav(acts) : <>{nav}{acts}</>,
        listEl: listPane, onNudge: () => setSheet('nudge'), nudgeLabel: path.action && path.action.kind === 'nudge' ? path.action.label : null,
        // The step the list is on, when it is one a key can do from here (send the invite, lock the count, add how to reach them): the one lit key before there is anyone to nudge.
        keyAction: action && ['invite', 'lock', 'reach'].includes(path.action.kind) && action.go ? { label: action.label, go: action.go } : null,
        opened: opened ? { id: opened.id, name: opened.name } : null,
        // The right plate's own rows and its keyboard line (the pair draws them; nothing here is counted twice): Your invite and Your answers, and whether Find exists to be told of.
        onInvite, inviteVal: ((path.steps.find((x) => x.k === 'invite') || {}).val) || '', openAnswers: () => setAnswers(true), answersLine: answersLine(ev, replyByDay ? ['replyBy'] : []), answersVal,
        late: lateOut, replyByDay, hasFind: named >= FIND_FROM, onDone: endSelect,
        detailEl: opened ? <GuestStage ids={shown.map((x) => x.id)} g={opened} onGo={setOpen}><h2 className="dhead" data-sib-heading>{opened.name}</h2><GuestDetail key={opened.id} ev={ev} g={opened} i={indexOf(opened)} save={save} onDone={() => setOpen(null)} keys onNudge={nudgeOne} neu={neuGuestOn(host)} /></GuestStage> : null,
        closeGuest: () => setOpen(null), sheetsEl,
      }} />
    );
  }
  // iPad (UX_13): the list pane with its action in its bar; beside it (split) or
  // over it (compact, a pushed page) the guest.
  const detailGuest = layout === 'split' ? shownGuest : opened;
  return (
    <div className={'gsplit ' + layout} data-layout={layout}>
      <div className="listpane">{listPane}</div>
      {layout === 'split' && (
        <aside className="gk-gdetail" data-detail aria-label="Guest">
          {detailGuest
            ? <GuestStage ids={shown.map((x) => x.id)} g={detailGuest} onGo={setOpen}><h2 className="dhead" data-sib-heading>{detailGuest.name}</h2><GuestDetail key={detailGuest.id} ev={ev} g={detailGuest} i={indexOf(detailGuest)} save={save} onDone={() => setOpen(null)} keys onNudge={nudgeOne} neu={neuGuestOn(host)} /></GuestStage>
            : askAside ? askCard : <p className="gk-empty">{named ? 'Pick a name to see their reply, meal and how to reach them.' : 'Names you add show here, one at a time.'}</p>}
        </aside>
      )}
      {layout === 'compact' && detailGuest && (
        <aside className="gk-gdetail pushedpane" data-detail aria-label={detailGuest.name}>
          <div className="navbar"><button className="backbtn" onClick={() => setOpen(null)} aria-label="Back to Guests"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M15 6l-6 6 6 6" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" /></svg>Guests</button></div>
          <GuestStage ids={shown.map((x) => x.id)} g={detailGuest} onGo={setOpen}>
            <h2 className="dhead" data-sib-heading>{detailGuest.name}</h2>
            <GuestDetail key={detailGuest.id} ev={ev} g={detailGuest} i={indexOf(detailGuest)} save={save} onDone={() => setOpen(null)} keys onNudge={nudgeOne} neu={neuGuestOn(host)} />
          </GuestStage>
        </aside>
      )}
    </div>
  );
}
