// ─── GUESTS, IN THE DEPTH LOOK (?neu=1 only; canvas families GI and GA) ───────
// The Guests part page's body as the canvas draws it: step lights over a counts
// header, the five questions asked as ONE sentence of keys (GI1), the room of
// tokens with households as trays (GI2, GI3, GI3b), replies as tokens (GI7), and
// one guest opened from a token (GA1, the sheet in GuestsPage).
//
// It reads and writes the plan through the same builders the old page uses
// (lib/guestEdits, lib/guestPath, lib/guestRows); nothing here invents a number
// or a name. GuestsPage hands it to the kit through KitHostContext (neuGuests), so
// the shared kit keeps no import of this file and the page without ?neu=1 is
// untouched. The invite, sending and nudging stay in the kit: this page links to
// them (the page's own bottom key, "Updates and questions").
import { plusOneCount } from '@app/lib/plusOneCount';
import { useState } from 'react';
import HoldToSend from './HoldToSend.jsx';
import { AdultsOnlyWarning, AgeGroups } from './GuestAnswers.jsx';
import { modeEdit, plusOneEdit, kidsEdit, replyByEdit, replyByProblem, replyByBounds, askLaterEdit, clearReplyByEdit, kidsCountEdit } from '@app/lib/guestEdits';
import { growToLines } from './growToLines.js';
import { guestOpenQuestions } from '@app/lib/guestPath';
import { proposeReplyBy } from '@app/lib/replyBy';
import { guestCountFor, typicalCountLine, SOURCE_PLAYBOOK_TYPICAL } from '@app/lib/guestCountFor';
import { rsvpState } from '@app/lib/rsvp';
import { openSeats } from '@app/lib/guestTally';
import { households, findGuests, FIND_FROM, replyByShown } from '@app/lib/guestRows';
import { filterGuestsByReply, replyFilterApplies } from '@app/lib/guestReplyFilter';
import { ReplyStrip, ReplyLine, HelpingKey } from './NeuReplyKeys.jsx';
import HelpingMark from './HelpingMark.jsx';
import HelperOnlyRows, { helperOnlyShown } from './HelperOnlyRows.jsx';
import { helpingAria, helpingGuests } from '@app/lib/guestHelping';
import { questionsWaitingLine } from '@app/lib/guestInbox';
import { daysSinceNudge, nudgedRecently, NUDGE_GAP_DAYS } from '@app/lib/replyNudge';

const SEATS_SHOWN = 12;
// The add key leaves the cursor in the box, so the keyboard stays up for the next name.
const keepField = (e) => e.preventDefault();
// A touch keyboard has no Shift+Return, so there Return starts the next line and the key adds (owner 12/30/2026: "Can't put multiple lines").
const touchFirst = () => !!(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
const shortDay = (iso) => { try { return new Date(String(iso).slice(0, 10) + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' }); } catch { return ''; } };
const dayWords = (iso) => { try { return new Date(String(iso).slice(0, 10) + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' }); } catch { return ''; } };
export const firstOf = (n) => String(n || '').trim().split(/\s+/)[0] || '';
export const tokLabel = (n) => { const t = String(n || '').trim(); return t.length <= 9 ? t : firstOf(t); };
export const initials = (n) => String(n || '').trim().split(/\s+/).filter(Boolean).slice(0, 2).map((w) => [...w][0]).join('').toUpperCase(); // [...w][0]: a whole character, so an emoji name is not cut in half
const chev = <svg className="neu-g-chev" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 6l6 6-6 6" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" /></svg>;

/** Five round lights, one per step of the part (done, now, open), the step's name and how many are done. */
export function GuestStepLights({ steps }) {
  const list = steps || [];
  const now = list.find((s) => s.state === 'now');
  const done = list.filter((s) => s.state === 'done').length;
  return (
    <div className="neu-g-steps" data-neu-g-steps role="group" aria-label={'Guests, step ' + Math.min(list.length, done + 1) + ' of ' + list.length}>
      <span className="neu-g-lights" aria-hidden="true">
        {list.map((s) => <i key={s.k} data-step-light={s.k} className={'neu-light ' + (s.state === 'done' ? 'is-done' : s.state === 'now' ? 'is-now' : 'is-open')} />)}
      </span>
      <span className="neu-g-stepname">{now ? now.label : 'All set'}</span>
      <span className="neu-g-stepof">{done} of {list.length}</span>
    </div>
  );
}

// One key of the sentence: carved when it holds an answer, raised and lit when it is the one left, a blank carved key when not asked yet.
function SentenceKey({ k, text, lit, on, onTap }) {
  return (
    <button type="button" className={'neu-g-skey' + (lit ? ' is-lit' : '') + (text ? '' : ' is-blank')} data-skey={k} aria-pressed={on || undefined} onClick={onTap}>
      {lit && <i className="neu-light is-now" aria-hidden="true" />}{text || '…'}
    </button>
  );
}

// An answer card under the sentence: a raised key with a light (lit when it is the saved answer) and a quiet line.
function Choice({ label, sub, on, lightOn, onTap, data, line }) {
  return (
    <button type="button" className={'neu-g-choice' + (on ? ' is-on' : '') + (line ? ' is-line' : '')} aria-pressed={on} onClick={onTap} {...data}>
      <i className={'neu-light ' + (on || lightOn ? 'is-now' : 'is-open')} aria-hidden="true" />
      <span className="neu-g-choice-l">{label}</span>{sub && <span className="neu-g-choice-s">{sub}</span>}
    </button>
  );
}

/** "Which Maria replied?" (owner: "Build it", 12/26/2026). The words are lib/guestEdits whichRepliedAsk's; a tap answers it, with Undo. */
export function WhichReplied({ q, pick }) {
  return (
    <div className="neu-g-which" data-which={q.rowId} role="group" aria-label={q.heading}>
      {q.of > 1 && <p className="neu-g-fine">{q.n} of {q.of}</p>}
      <h2 className="neu-bx-ask">{q.heading}</h2>
      <p className="neu-g-ask">{q.said}</p>
      {q.note && <p className="neu-g-fine" data-which-note>“{q.note}”</p>}
      <div className="neu-g-choices is-col">
        {q.choices.map((c) => <Choice key={String(c.id)} line label={c.label} sub={c.sub} onTap={() => pick(c.id)} data={{ 'data-which-pick': c.id || 'else' }} />)}
      </div>
      <p className="neu-g-fine">{q.saved}</p>
    </div>
  );
}

function CountKeys({ count, setCount }) {
  const [draft, setDraft] = useState(null);
  const typed = (s) => { const t = String(s).replace(/\D/g, '').slice(0, 5); setDraft(t); const n = parseInt(t, 10); if (n >= 1) setCount(n); };
  return (
    <div className="neu-g-count" role="group" aria-label="Number of guests">
      <button type="button" className="neu-g-nkey" aria-label="Fewer guests" onClick={() => setCount(Math.max(1, count - 1))}>−</button>
      <input className="neu-g-num" inputMode="numeric" pattern="[0-9]*" aria-label="Number of guests" value={draft != null ? draft : String(count)}
        onChange={(e) => typed(e.target.value)} onFocus={(e) => e.target.select()} onBlur={() => setDraft(null)} />
      <button type="button" className="neu-g-nkey" aria-label="More guests" onClick={() => setCount(count + 1)}>+</button>
    </div>
  );
}

function ReplyByChoices({ ev, save, done }) {
  const [why, setWhy] = useState(false);
  const [picked, setPicked] = useState('');
  const problem = picked ? replyByProblem(ev, picked) : null;
  let prop = null; try { prop = proposeReplyBy(ev); } catch { prop = null; }
  const saved = String(ev.rsvpDeadline || '').slice(0, 10);
  const go = (edit) => { if (save(edit) !== false) done(); };
  const suggest = prop && prop.iso && !prop.tooClose ? prop : null;
  return (<>
    <p className="neu-g-ask">When should replies be in by?</p>
    <div className="neu-g-choices">
      {suggest && <Choice data={{ 'data-reply-suggest': true }} on={saved === suggest.iso} lightOn={!saved} label={dayWords(suggest.iso)} sub={suggest.holiday ? 'Our suggestion · ' + suggest.holiday : 'Our suggestion'} onTap={() => go(replyByEdit(suggest.iso))} />}
      <label className="neu-g-choice neu-g-pickdate">
        <i className="neu-light is-open" aria-hidden="true" />
        <span className="neu-g-choice-l">Another date</span><span className="neu-g-choice-s">Pick one</span>
        <input type="date" className="neu-g-date" aria-label="Reply-by date" {...replyByBounds(ev)} value={picked} onChange={(e) => setPicked(e.target.value)} />
      </label>
    </div>
    {picked && !problem && <button type="button" className="neu-g-wide" onClick={() => go(replyByEdit(picked))}>Use {dayWords(picked)}</button>}
    {picked && problem && <p className="neu-g-fine" data-problem>{problem}</p>}
    {prop && prop.tooClose && <p className="neu-g-fine">{prop.why}</p>}
    {suggest && (why ? <p className="neu-g-fine" data-why>{suggest.why}</p> : <button type="button" className="neu-g-link" onClick={() => setWhy(true)}>Why this date</button>)}
    {saved && <button type="button" className="neu-g-link" onClick={() => go(clearReplyByEdit())}>No reply-by date</button>}
  </>);
}

function KidsCountChoices({ ev, save, done }) {
  const of = Math.max(0, Number(guestCountFor(ev).count) || 0);
  const [n, setN] = useState(0);
  return (<>
    <p className="neu-g-ask">{of === 1 ? 'Is your one guest a kid?' : 'How many of your ' + of + ' are kids?'}</p>
    <div className="neu-g-count" role="group" aria-label="Number of kids">
      <button type="button" className="neu-g-nkey" aria-label="Fewer kids" onClick={() => setN((x) => Math.max(0, x - 1))}>−</button>
      <span className="neu-g-num is-static" aria-live="polite" data-kids-count>{n}</span>
      <button type="button" className="neu-g-nkey" aria-label="More kids" onClick={() => setN((x) => (of ? Math.min(of, x + 1) : x + 1))}>+</button>
    </div>
    <button type="button" className="neu-g-wide" data-kids-save onClick={() => { if (save(kidsCountEdit(ev, n)) !== false) done(); }}>{n ? 'That’s ' + n + (n === 1 ? ' kid' : ' kids') : 'No kids'}</button>
    <p className="neu-g-fine">The food plan sizes kids lighter.</p>
  </>);
}

/** The five questions as one sentence of keys (GI1). The lit key is the one left (or the one she tapped to change). */
export function GuestSentence({ ev, qs, count, setCount, save }) {
  const [focus, setFocus] = useState(null);
  const asked = (k) => qs.includes(k);
  const openQs = guestOpenQuestions(ev);
  const open = (k) => openQs.includes(k);   // no answer yet (asked now, or left for later): its key stays blank
  const active = focus || qs[0] || null;
  const done = () => setFocus(null);
  const c = guestCountFor(ev);
  const answered = {
    count: !open('count') && c.known ? String(c.count) : '',
    mode: !open('mode') && ev.guestMode ? (ev.guestMode === 'count' ? 'by headcount' : 'by name') : '',
    plus: !open('plus') && ev.plusOnePolicy ? (ev.plusOnePolicy === 'plus_one_ok' ? 'Plus-ones welcome' : 'no plus-ones') : '',
    kids: !open('kids') && ev.kidsPolicy ? (ev.kidsPolicy === 'kids_welcome' ? 'kids welcome' : 'adults only') : '',
    replyBy: String(ev.rsvpDeadline || '').trim() ? dayWords(ev.rsvpDeadline) : '',
  };
  // The count key shows the number she is stepping while it is the question.
  const countText = active === 'count' || asked('count') ? String(count) : answered.count;
  const kidsN = ev.kidsCount != null && ev.guestMode === 'count' && ev.kidsPolicy === 'kids_welcome' && !open('kidsCount') ? (Number(ev.kidsCount) ? ev.kidsCount + (Number(ev.kidsCount) === 1 ? ' kid' : ' kids') : 'no kids') : '';
  const lit = (k) => active === k;
  const key = (k, text) => <SentenceKey k={k} text={text} lit={lit(k)} on={focus === k} onTap={() => setFocus(focus === k ? null : k)} />;
  // The reply-by key is left out when the party is too close to ask it and nothing is saved.
  const showReplyBy = open('replyBy') || !!answered.replyBy;
  const pick = (edit) => { if (save(edit) !== false) done(); };
  return (<>
    <div className="neu-g-sentence" data-neu-g-sentence>
      About {key('count', countText)} guests, {key('mode', answered.mode)}.{' '}
      {key('plus', answered.plus)}, {key('kids', answered.kids)}.
      {(kidsN || open('kidsCount')) && <> {key('kidsCount', kidsN)}.</>}
      {showReplyBy && <> Replies by {key('replyBy', answered.replyBy)}</>}
    </div>
    <p className="neu-g-fine">{qs.length ? 'Each answer is a key. Tap one to change it. The lit one is the one left.' : 'Tap a key to change an answer. The lit one is the one you are changing.'}</p>
    {active === 'count' && (<><p className="neu-g-ask">About how many are coming?</p><CountKeys count={count} setCount={setCount} />
      {c.source === SOURCE_PLAYBOOK_TYPICAL && <p className="neu-g-fine" data-count-typical>{typicalCountLine(c.count)}</p>}
      <p className="neu-g-fine">A guess is fine. You can change it later.</p></>)}
    {active === 'mode' && (<><p className="neu-g-ask">Do you want to track who’s coming by name?</p><div className="neu-g-choices is-col">
      <Choice on={ev.guestMode === 'list'} label="Yes, I’ll list names" onTap={() => pick(modeEdit('list'))} data={{ 'data-mode': 'list' }} />
      <Choice on={ev.guestMode === 'count'} label="No, a headcount is enough" onTap={() => pick(modeEdit('count'))} data={{ 'data-mode': 'count' }} />
    </div></>)}
    {active === 'plus' && (<><p className="neu-g-ask">Can guests bring someone?</p><div className="neu-g-choices">
      <Choice on={ev.plusOnePolicy === 'plus_one_ok'} label="Plus-ones welcome" onTap={() => pick(plusOneEdit('plus_one_ok'))} data={{ 'data-plus': 'ok' }} />
      <Choice on={ev.plusOnePolicy === 'no_plus_ones'} label="Not this time" onTap={() => pick(plusOneEdit('no_plus_ones'))} data={{ 'data-plus': 'no' }} />
    </div></>)}
    {active === 'kids' && (<><p className="neu-g-ask">Are kids welcome?</p><div className="neu-g-choices">
      <Choice on={ev.kidsPolicy === 'kids_welcome'} label="Kids are welcome" onTap={() => pick(kidsEdit('kids_welcome'))} data={{ 'data-kids': 'ok' }} />
      <Choice on={ev.kidsPolicy === 'adults_only'} label="Adults only" onTap={() => pick(kidsEdit('adults_only'))} data={{ 'data-kids': 'no' }} />
    </div></>)}
    {active === 'kidsCount' && <KidsCountChoices ev={ev} save={save} done={done} />}
    {active === 'replyBy' && <ReplyByChoices ev={ev} save={save} done={done} />}
    {asked(active) && <button type="button" className="neu-g-link" data-decide-later onClick={() => pick(askLaterEdit(ev, active))}>Decide later</button>}
  </>);
}

// One round token: her initials on a raised key, her first name under it. `state` is her reply once replies matter.
export function Token({ g, label, ini, state, onOpen, plus, ring, helping }) {
  const help = helping ? helpingAria(helping) : '';
  return (
    <button type="button" className={'neu-g-tok' + (plus ? ' is-plus' : '')} data-tok={g.id} data-state={state || undefined} onClick={onOpen} aria-label={(plus ? 'Plus one of ' : '') + (g.name || 'Guest') + (state ? ', ' + ({ yes: 'coming', maybe: 'maybe', no: 'can’t make it', pending: 'no reply' }[state] || '') : '') + (help ? ', ' + help : '')}>
      <span className={'neu-g-disc' + (state ? ' r-' + state : '') + (ring != null ? ' is-nudged' : '')} style={ring != null ? { '--neu-nudge': Math.round(ring * 360) + 'deg' } : undefined} data-nudge-ring={ring != null ? '' : undefined} aria-hidden="true">{ini}{help && <HelpingMark />}</span>
      <span className="neu-g-toklab">{label}</span>
      {state === 'maybe' && <span className="neu-g-tokw">Maybe</span>}
    </button>
  );
}

/** The room (GI2/GI3/GI7): one token per guest, households as trays, an empty ring for each seat still open. */
export function GuestRoom({ guests, planned, showReplies, openGuest, find, adding, reply, row, selecting, selectAll, helpMap, helpOn, others = 0 }) {
  const ringOf = (g) => { if (!showReplies || rsvpState(g) !== 'pending' || !nudgedRecently(g)) return null; return Math.max(0.12, daysSinceNudge(g) / NUDGE_GAP_DAYS); };
  // A reply filter (lib/guestReplyFilter) narrows the room the way Find does: no open seats are drawn under it.
  const found = findGuests(filterGuestsByReply(guests, reply), find);
  const shown = helpOn ? helpingGuests(found, helpMap) : found;
  const tok = (g) => {
    const st = showReplies ? rsvpState(g) : null;
    const plus = String(g.plusOne || '').trim();
    const brings = plusOneCount(g) > 0;
    return [
      <Token key={g.id || g.name} g={g} helping={helpMap ? helpMap.get(g.id) : null} ini={initials(g.name)} label={tokLabel(g.name)} state={st} ring={ringOf(g)} onOpen={() => openGuest(g)} />,
      brings ? <Token key={(g.id || g.name) + '+1'} g={g} plus ini="+1" label={firstOf(plus) || 'Their +1'} state={st} onOpen={() => openGuest(g)} /> : null,
    ];
  };
  // A household is a tray when two or more share it; one on their own is a token on the plate.
  const raw = households(shown);
  const hh = raw ? (() => { const trays = raw.filter((x) => x.group && x.guests.length > 1); const rest = raw.filter((x) => !(x.group && x.guests.length > 1)).flatMap((x) => x.guests); return trays.length ? [...trays, { group: '', guests: rest }] : null; })() : null;
  // The names being typed rise as tokens (GI3): a couple (two lines that point at each other) sits in one tray.
  const trays = []; const loose = [];
  for (let i = 0; adding && i < adding.length; i++) {
    const r = adding[i], nx = adding[i + 1];
    if (nx && r.line.startsWith('with ' + firstOf(nx.name)) && nx.line.startsWith('with ' + firstOf(r.name))) {
      const last = String(nx.name).trim().split(/\s+/).slice(-1)[0];
      trays.push({ label: last + ' household · a couple counts as two', rows: [r, nx] }); i += 1;
    } else loose.push(r);
  }
  // UNDER A REPLY FILTER THE ROOM IS ROWS (owner, 12/17/2026): the list's own row, handed in by GuestsPage (GuestRow, with its swipe), so a guest
  // can be swiped to a reply or Removed here as on the classic list. One row component: this file draws none of its own. Without a filter the tokens stay.
  // SELECT MODE (slice 3, 12/17/2026) shows the same rows with a check on each and "Select all N" first, with or without a filter; it wins over a name being typed.
  if ((reply || helpOn || selecting) && row && (selecting || !adding)) {
    return (
      <div className={'neu-g-room is-rows' + (selecting ? ' is-select' : '')} data-neu-g-room data-neu-rows>
        {shown.length ? <div className="grp" data-names>{selecting ? selectAll : null}{shown.map(row)}</div> : null}
        {(find || helpOn) && !shown.length && !others && <p className="neu-g-fine">No one here matches.</p>}
      </div>
    );
  }
  const open = find || reply || helpOn ? 0 : openSeats(planned, [...guests, ...(adding || [])]);
  const seats = Math.max(0, Math.min(open, SEATS_SHOWN - Math.min(guests.length, SEATS_SHOWN)));
  const more = open - seats;
  return (
    <div className="neu-g-room" data-neu-g-room>
      {hh ? hh.filter((x) => x.group).map((x) => (
        <div className="neu-g-tray" key={x.group} data-tray={x.group}>
          <p className="neu-g-traylab">{x.group}</p>
          <div className="neu-g-toks">{x.guests.map(tok)}</div>
        </div>
      )) : null}
      {trays.map((t) => (
        <div className="neu-g-tray" key={t.label} data-tray-new={t.label}>
          <p className="neu-g-traylab">{t.label}</p>
          <div className="neu-g-toks">{t.rows.map((r, k) => <Token key={k} g={{ id: 'new-' + t.label + k, name: r.name }} ini={initials(r.name)} label={tokLabel(r.name)} onOpen={() => {}} />)}</div>
        </div>
      ))}
      <div className="neu-g-toks is-free">
        {(hh ? (hh.find((x) => !x.group) || { guests: [] }).guests : shown).map(tok)}
        {loose.map((r, k) => <Token key={'new' + k} g={{ id: 'new-' + k, name: r.name }} ini={initials(r.name)} label={tokLabel(r.name)} onOpen={() => {}} />)}
        {Array.from({ length: seats }, (_, k) => <span key={'seat' + k} className="neu-g-seat" aria-hidden="true" />)}
      </div>
      {more > 0 && <p className="neu-g-fine neu-g-more">+{more} more seats open</p>}
      {find && !shown.length && !others && <p className="neu-g-fine">No one here matches.</p>}
    </div>
  );
}

/** GI8: everyone still out was nudged inside the 3-day gap, so there is nothing to press; the blue rings say when they can be nudged again. */
function nudgedWord(guests) {
  const out = guests.filter((g) => rsvpState(g) === 'pending');
  if (!out.length || !out.every((g) => nudgedRecently(g))) return null;
  const names = out.map((g) => firstOf(g.name));
  const list = names.length > 1 ? names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1] : names[0];
  const allToday = out.every((g) => daysSinceNudge(g) === 0);
  const last = Math.max(...out.map((g) => Date.parse(g.nudgedAt)));
  const again = shortDay(new Date(last + NUDGE_GAP_DAYS * 86400000).toISOString().slice(0, 10));
  return (
    <div className="neu-g-note neu-g-nudged" data-nudged-note>
      <b>{allToday ? 'Everyone still out was nudged today.' : 'Everyone still out was nudged recently.'}</b>
      <p>{'The blue ring around ' + list + ' fills over ' + NUDGE_GAP_DAYS + ' days. Full, they can be nudged again (from ' + again + ').'}</p>
      <p className="neu-g-nothing">Nothing to press. Replies will come to you.</p>
    </div>
  );
}

/** GI3: a line under the room for each name typed with no way to reach it. */
function AddingNotes({ rows }) {
  const none = rows.filter((r) => r.line === 'no email or phone yet');
  if (!none.length) return null;
  const line = none.length === 1 ? firstOf(none[0].name) + ' has no email or phone yet.' : none.length + ' guests have no email or phone yet.';
  return <p className="neu-g-fine neu-g-warnline" data-adding-note><i className="neu-g-dot" aria-hidden="true" />{line}</p>;
}

/** Your invite and Your answers: two rows to the pages behind them. In the body on a phone; in the wide pair they are the right plate's, under Updates and questions (NeuGuestsPair). */
export function GuestPathRows({ onInvite, inviteVal, openAnswers, answersLine, answersVal, answersFirst }) {
  const answers = openAnswers ? <button type="button" className="neu-g-row" data-neu-g-answers onClick={openAnswers}><span className="neu-g-rowl">Your answers<small>{answersLine}</small></span>{answersVal && <span className="neu-g-rowv">{answersVal}</span>}{chev}</button> : null;
  const invite = onInvite ? <button type="button" className="neu-g-row" data-step="invite" onClick={onInvite}><span className="neu-g-rowl">Your invite</span>{inviteVal && <span className="neu-g-rowv">{inviteVal}</span>}{chev}</button> : null;
  return answersFirst ? <>{answers}{invite}</> : <>{invite}{answers}</>;
}

/** The counts header (GI2, GI7): the number that matters left, the rest said short on the right. */
export function GuestCounts({ ev, ps, planned, named, counts, showReplies, onList, late, inPair, selecting, adding }) {
  // Select mode (12/17/2026) gives the list the room: the big count header goes while it is on (the four keys under it carry the counts).
  if (selecting) return null;
  // Beside the reply ring (the wide Guests screen) the number and the three counts are the ring's: only what the ring does not say stays (a late guest, the reply-by day).
  if (inPair) {
    const by = replyByShown(ev, { pending: counts.pending, passed: ps.replyByPassed, late });
    // Seats not yet named: the plan's number against the people already on the list (lib/guestTally openSeats).
    const seatsOpen = openSeats(planned, ev.guests);
    const extra = late && late.count > 0 ? [named + ' on the list', late.count + (late.count === 1 ? ' hasn’t' : ' haven’t') + ' had the invite']
      : [by ? 'Replies by ' + shortDay(by) : '', seatsOpen > 0 ? seatsOpen + (seatsOpen === 1 ? ' seat open' : ' seats open') : ''].filter(Boolean);
    return extra.length ? <p className="neu-g-fine" data-neu-g-counts>{extra.join(' · ')}</p> : null;
  }
  const open = openSeats(planned, [...((ev && ev.guests) || []), ...(adding || [])]);
  let left; let right;
  if (onList) { left = ['On the list', named]; right = planned ? ['of ' + planned + ' planned', open > 0 ? open + ' open ' + (open === 1 ? 'seat' : 'seats') : ''].filter(Boolean) : []; }
  else if (ps.locked) { left = ['Locked at', ps.locked]; right = [named + ' named']; }
  else if (showReplies) {
    const of = planned || named;
    left = ['Coming, of ' + of, counts.yes];
    right = [counts.maybe ? counts.maybe + ' maybe' : '', counts.pending ? counts.pending + ' no reply' : '', counts.no ? counts.no + ' can’t make it' : ''].filter(Boolean);
    right = [right.join(' · '), counts.pending && ev.rsvpDeadline && !ps.replyByPassed ? 'replies by ' + shortDay(ev.rsvpDeadline) : ''].filter(Boolean);
    // GA11: someone added after the invite went out is the news, so the two lines say how many are on the list and who hasn't had it.
    if (late && late.count > 0) right = [named + ' on the list', late.count + (late.count === 1 ? ' hasn’t' : ' haven’t') + ' had the invite'];
  } else if (planned) {
    left = ['Planning for', planned];
    right = [named + ' named', open > 0 ? open + ' open ' + (open === 1 ? 'seat' : 'seats') : ''].filter(Boolean);
  } else { left = ['On the list', named]; right = []; }
  return (
    <div className="neu-g-counts" data-neu-g-counts>
      <div><p className="neu-g-cl">{left[0]}</p><p className="neu-g-cn">{left[1]}</p></div>
      <div className="neu-g-cr">{right.map((l, k) => <p key={k}>{l}</p>)}</div>
    </div>
  );
}

/**
 * The page's body in the depth look. `p` is the bundle GuestsPage builds from its own state
 * (nothing here reads the plan another way): the plan, its saver, the path, the questions, the add box's state.
 */
export default function NeuGuestsBody({ p }) {
  const { ev, save, ps, steps, qs, count, setCount, planned, named, guests, counts, byName, trackReplies, openGuest, replyKey, setReplyKey, row, selecting, selectAllEl, text, setText, add, couple, coupleName, preview, keepAsWritten, hint, answersLine, openAnswers, onUpdates, waiting, change, canAdd, onInvite, inviteVal, late, onInviteLate, openLock } = p;
  // The find query is the kit's own when it hands one over (GuestsPage): the sheet's next/previous walk the list THIS box filters, so there is one query, not two.
  const [ownFind, setOwnFind] = useState('');
  const find = p.find !== undefined ? p.find : ownFind; const setFind = p.setFind || setOwnFind;
  const showReplies = trackReplies && (ps.sent || guests.some((g) => rsvpState(g) !== 'pending'));
  const asking = qs.length > 0;
  // HELPING, NOT ON THE LIST: people with a job and no guest record (helperResponsibility.helperOnlyPeople). They are not guests and never counted as one; the Helping key counts every person with a job, so its number includes them and the list says who they are.
  const helpMap = p.helpMap || null;
  const onlyAll = helperOnlyShown(ev, '').length; const onlyShown = helperOnlyShown(ev, find.trim());
  const helpN = (helpMap ? helpingGuests(guests, helpMap).length : 0) + onlyAll; const helpOn = !!p.helpOn && helpN > 0 && named >= FIND_FROM; // the key lives from FIND_FROM names, so the filter does too (as activeReplyKey does)
  const nudgedNote = showReplies ? nudgedWord(guests) : null;
  return (
    <div className="neu-g" data-neu-guests>
      {!p.inPair && !selecting && <GuestStepLights steps={steps} />}
      {!p.inPair && p.ask && <WhichReplied {...p.ask} />}
      {asking && <GuestSentence ev={ev} qs={qs} count={count} setCount={setCount} save={save} />}
      <AdultsOnlyWarning event={ev} apply={save} />
      <AgeGroups event={ev} apply={save} />
      {/* F1 (Guests round 1): the room and the add box stay under a waiting question. */}
      {(!asking || (byName && named > 0)) && (<>
        {!byName ? (
          <div className="neu-g-counts" data-neu-g-counts>
            <div><p className="neu-g-cl">Planning around</p><p className="neu-g-cn">{planned}</p></div>
            <div className="neu-g-cr"><button type="button" className="neu-g-link" onClick={() => save(modeEdit('list'))}>Switch to a list of names</button></div>
          </div>
        ) : (<>
          {preview && preview.count > 0
            ? <GuestCounts ev={ev} ps={{ ...ps, locked: 0 }} planned={planned} named={named + preview.count} counts={counts} showReplies={false} onList adding={preview.rows} />
            : <GuestCounts ev={ev} ps={ps} planned={planned} named={named} counts={counts} showReplies={showReplies} late={late} inPair={!!p.inPair && showReplies && !ps.locked} selecting={!!selecting} />}
          {/* The four reply keys at 390 (the wide pair has them as its tiles). From 8 names, the same floor as Find. */}
          {!p.inPair && showReplies && replyFilterApplies(named) && setReplyKey && <ReplyStrip counts={counts} active={replyKey} onPick={setReplyKey} />}
          {named >= FIND_FROM && <input className="neu-g-find" id="findguest" type="search" placeholder="Find someone on the list" aria-label="Find someone on the list" value={find} onChange={(e) => setFind(e.target.value)} />}
          {helpN > 0 && named >= FIND_FROM && p.setHelpOn && <HelpingKey n={helpN} on={helpOn} onTap={() => p.setHelpOn(!helpOn)} />}
          {showReplies && replyKey && <ReplyLine guests={guests} active={replyKey} onClear={() => setReplyKey(null)} />}
          <GuestRoom guests={guests} planned={planned} showReplies={showReplies} openGuest={openGuest} find={find.trim()} reply={showReplies ? replyKey : null} row={row} selecting={!!selecting} selectAll={selectAllEl} helpMap={helpMap} helpOn={helpOn} others={!selecting && !(showReplies && replyKey) ? onlyShown.length : 0} adding={preview && preview.count > 0 ? preview.rows : null} />
          {!selecting && !(showReplies && replyKey) && <HelperOnlyRows ev={ev} find={find.trim()} />}
          {preview && preview.count > 0 && <AddingNotes rows={preview.rows} />}
          {ps.locked > 0 && openLock && <p className="neu-g-fine" data-locked-note>{'Food and seats size to ' + ps.locked + '. A late reply? '}<button type="button" className="neu-g-link" onClick={openLock}>Reopen it</button></p>}
          {late && onInviteLate && (<div className="neu-g-late" data-neu-late>
            <p className="neu-g-fine">{late.line}</p>
            <HoldToSend className="neu-ivstep-send neu-g-latesend" onSend={onInviteLate}>{'Hold to ' + late.label.toLowerCase()}</HoldToSend>
          </div>)}
          {nudgedNote}
          {showReplies && named > 0 && !selecting && <p className="neu-g-fine" data-neu-g-legend>Raised = coming · Sunken = no reply · Outline = can’t make it · Amber light = maybe</p>}
          {canAdd && !selecting && (
            <div className="neu-g-add">
              <textarea id="addname" className="neu-g-addin" ref={(el) => growToLines(el)} rows={1} placeholder="Name, then email or phone" aria-label="Add a guest" value={text} onChange={(e) => setText(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey && text.trim() && !touchFirst()) { e.preventDefault(); add(); } }} />
              {preview && preview.count > 1 && !p.keyAdds   /* the page's own key already says the number: one button for one job */
                ? <button type="button" className="neu-g-addgo is-words" onMouseDown={keepField} onClick={add}>{'Add ' + preview.count + ' guests'}</button>
                : <button type="button" className="neu-g-addgo" aria-label="Add" disabled={!text.trim()} onMouseDown={keepField} onClick={add}>＋</button>}
            </div>
          )}
          {canAdd && !selecting && <p className="neu-g-fine">{named ? 'Paste a whole list: one guest per line. A name alone is enough.' : 'Paste a whole list: one guest per line. Email or phone is how the invite reaches them; a name alone is enough.'}</p>}
          {hint && <p className="neu-g-fine" data-couples-hint>{hint}</p>}
          {couple && <p className="neu-g-note" data-couple>{coupleName ? '“' + coupleName + '” became two guests.' : 'Couples count as two people.'} <button type="button" className="neu-g-link" onClick={keepAsWritten}>Keep as written</button></p>}
        </>)}
        {!asking && !p.inPair && <GuestPathRows answersFirst openAnswers={openAnswers} answersLine={answersLine} answersVal={p.answersVal} />}
      </>)}
      {!asking && !p.inPair && onInvite && <GuestPathRows onInvite={onInvite} inviteVal={inviteVal} />}
      {!asking && !p.inPair && <button type="button" className="neu-g-row" data-step="updates" onClick={onUpdates}><span className="neu-g-rowl">Updates and questions</span>{waiting > 0 ? <span className="neu-g-rowv" data-questions-waiting>{questionsWaitingLine(waiting)}</span> : change && <span className="neu-g-rowv" data-late-row>{change.short}</span>}{chev}</button>}
    </div>
  );
}
