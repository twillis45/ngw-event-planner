// ─── HELPERS, ITS OWN SCREEN UNDER YOUR PLAN (owner 12/19/2026: "Make Helpers its own screen under Your plan"; spec helpers-spec/SPEC.md, Slice 1) ───────────────
// One screen where the host sees every person helping, what each has, and whether each has said yes. A list of people and, for one person, their detail.
// NOTHING HERE OWNS A FACT. The people and each one's ONE status word come from lib/helperResponsibility (helperStandings, the one precedence rule); the
// headline from lib/partPathsB (helpersHeadline); the one quiet message line from lib/messageTimeline (helperMessageLine); the host's contact for a guest
// from lib/helperJob (helperReach). Every write is the shell's own and is handed down: addHelper, setHelpersConfirmed (record-only: it contacts nobody) and
// openHelperDraft (opens the ONE composer for the host to edit; it sends nothing).
// A helper who is not on the guest list has no stored contact (Slice 2 decides that): the screen says "No contact saved" and offers nothing it cannot do.
// Not built here, by design: message one or all, "Give their jobs to someone else", a backup or drop-out, contact storage. Those are later slices.
// Layout is the Guests rule (useLayout): a phone is one page at a time (the list, then a person); from 601 wide, two panes side by side (BxPair).
import { useEffect, useRef, useState } from 'react';
import PartPage from '@app/guestsKit/PartPage.jsx';
import { useLayout, typingIn } from '@app/guestsKit/layout.js';
import { helperCountWords, helperStandingWords, helperWord, helperJobLine, helperHasJobPage } from '@app/lib/helperResponsibility';
import { helpersHeadline } from '@app/lib/partPathsB';
import { helperMessageLine } from '@app/lib/messageTimeline';
import { helperReach } from '@app/lib/helperJob';
import { partPathFor } from './partPathFor.js';
import ContactLink from './ContactLink.jsx';
import HelpingMark from './HelpingMark.jsx';
import { Glyph } from './glyphs.jsx';
import { BxPair, BxPane } from './NeuBx.jsx';
import { BxHead, BxRow, BxLit } from './NeuBxB.jsx';
import { initials } from './NeuGuests.jsx';
import { focusKeepScroll } from './focusKeepScroll.js';

export const HELPERS_TITLE = 'Helpers';
const FINE_OWN = 'Helpers are your own. They aren’t guests and don’t need an account.';
const plural = (n, one, many) => (n === 1 ? one : many);
const firstOf = (name) => String(name || '').trim().split(/\s+/)[0] || 'They';
const back = <Glyph name="chevron" back size={20} />;

/** A person's avatar: a guest is the raised token with the helping mark; a helper only is a dashed ring (the one Guests draws), so the two are never taken for each other. */
function Avatar({ p }) {
  return p.guestId
    ? <span className="neu-bx-face" data-hp-av="guest" aria-hidden="true">{initials(p.name) || '?'}<HelpingMark /></span>
    : <span className="neu-bx-face is-ring" data-hp-av="helper-only" aria-hidden="true">{initials(p.name) || '?'}</span>;
}

/** One person on the list: who, whether they are on the guest list, what they have, and the ONE word for where they stand. */
function PersonRow({ p, word, selected, onOpen }) {
  const n = p.items.length;
  const where = (p.guestId ? 'On your guest list' : 'Not on your guest list') + ' \u00b7 ' + n + plural(n, ' item', ' items');
  const st = p.standing;
  return (
    <button type="button" className="neu-bx-row" data-hp-person={p.id} data-standing={st.id} aria-current={selected ? 'true' : undefined} onClick={onOpen}
      aria-label={p.name + ', ' + where + (word ? ', ' + word : '')}>
      <Avatar p={p} />
      <span className="neu-bx-rowt"><span>{p.name}</span><small>{where}</small><small data-hp-jobs>{p.items.map((i) => i.label).join(', ')}</small></span>
      {word ? <span className={'neu-bx-state' + (st.tone === 'done' ? ' is-ok' : '')} data-hp-word>{st.tone !== 'open' ? <i className={'neu-light ' + (st.tone === 'done' ? 'is-done' : 'is-needs')} aria-hidden="true" /> : null}{word}</span> : null}
      <Glyph name="chevron" size={12} />
    </button>
  );
}

/** "Add a helper": a name and the job. It is the shell's addHelper, which writes a day-of checklist row with their name on it. */
function AddHelper({ a, open, setOpen, first }) {
  const nameRef = useRef(null);
  useEffect(() => { if (open && nameRef.current) focusKeepScroll(nameRef.current); }, [open]);
  const f = a.helperForm;
  return (
    <div className="neu-bx-plate" data-hp-add>
      <BxRow title={first ? 'Add a helper' : 'Add who’s helping'} sub="A name and the job; it lands on your checklist with their name" onClick={() => setOpen(!open)} data={{ 'aria-expanded': open, 'data-helper-add': '' }} />
      {open ? (
        <form className="neu-bx-rows" data-helper-form onSubmit={(e) => { e.preventDefault(); a.addHelper(); }}>
          <label><span className="neu-af-label">Who</span>
            <input ref={nameRef} className="field" placeholder="Aunt Rose" value={f.name} aria-label="Helper name" onChange={(e) => f.setName(e.target.value)} /></label>
          <label><span className="neu-af-label">What they’ve got</span>
            <input className="field" placeholder="Runs the welcome table" value={f.job} aria-label="What this helper is covering" onChange={(e) => f.setJob(e.target.value)} /></label>
          <button type="submit" className="neu-af-key" data-helper-add-save>Add this helper</button>
        </form>
      ) : null}
    </div>
  );
}

const H = ({ children }) => <p className="neu-af-label" role="heading" aria-level={3}>{children}</p>;

/** What this person said, in their words from the server's record; otherwise the plain line that they have not answered. Never a guess. */
function Said({ p, answer, linked }) {
  const first = firstOf(p.name);
  if (answer && answer.state === 'confirmed') {
    return <p className="neu-bx-chosen" data-hp-said="confirmed"><b>{first} said yes</b>{answer.note ? <> and asked: <q>{answer.note}</q></> : '.'}{when(answer)}</p>;
  }
  if (answer && answer.state === 'declined') {
    return <p className="neu-bx-chosen" data-hp-said="declined"><b>{first} can’t do it</b>{answer.note ? <> — <q>{answer.note}</q></> : '.'} It’s back on you to cover.{when(answer)}</p>;
  }
  return (
    <p className="neu-bx-chosen" data-hp-said="none"><b>{first} hasn’t answered.</b>{' '}
      {linked ? 'Their link is made; it only counts once they open it and answer.' : 'No link is made yet. An answer only counts once they open their link.'}</p>
  );
}
function when(a) {
  const raw = a && (a.updated_at || a.submitted_at);
  const d = raw ? new Date(raw) : null;
  if (!d || isNaN(d.getTime())) return null;
  let t = '';
  try { t = d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' }); } catch { t = ''; }
  return t ? <small className="neu-bx-linev" data-hp-when>{' '}Answered {t}</small> : null;
}

/** One person: their jobs (each opens its own row), what they said, the one message line, and the actions the data supports. */
function PersonDetail({ p, event, a, people }) {
  const first = firstOf(p.name);
  const answer = (a.helperAnswers || {})[String(p.id)] || null;
  const linked = Array.isArray(event.helperLinkIds) && event.helperLinkIds.map(String).includes(String(p.id));
  const msg = helperMessageLine({ event, helperId: p.id, helpers: people.map((x) => ({ id: x.id, name: x.name })), helperAnswers: a.helperAnswerList || [] });
  const reach = p.guestId ? helperReach(event, p.id) : null;
  const hasReach = !!(reach && (reach.phone || reach.email));
  const st = p.standing;
  const canMark = st.id === 'not-confirmed' || st.id === 'partial';
  const hostConfirmed = p.items.filter((i) => i.status === 'confirmed').map((i) => i.itemId);
  const opening = !!(a.helperOpening && a.helperOpening === p.id);
  const sendable = helperHasJobPage(p);
  return (
    <div className="neu-bx-rows" data-hp-detail={p.id}>
      <p className="neu-af-fine" data-hp-sub>{(p.guestId ? 'On your guest list' : 'Not on your guest list') + ' \u00b7 ' + p.items.length + plural(p.items.length, ' item', ' items') + (p.guestId ? ' \u00b7 helping' : '')}</p>
      <H>Their jobs</H>
      <div className="neu-bx-plate" data-hp-jobs-list>
        {p.items.map((j) => (
          <button key={j.itemType + ':' + j.itemId} type="button" className="neu-bx-row" data-hp-job={j.itemId} onClick={() => a.helperGo(j.route)}>
            <span className="neu-bx-rowt"><span>{j.label}</span><small>{helperJobLine(j)}</small></span>
            <span className={'neu-bx-state' + (j.status === 'assigned' ? '' : ' is-ok')}>{j.status === 'assigned' ? null : <i className="neu-light is-done" aria-hidden="true" />}{helperWord(j.status)}</span>
            <Glyph name="chevron" size={12} />
          </button>
        ))}
      </div>
      <H>{'What ' + first + ' said'}</H>
      <Said p={p} answer={answer} linked={linked} />
      <H>Their message</H>
      <p className="neu-bx-chosen" data-hp-message>{msg.text}</p>
      {sendable ? (
        <>
          <BxLit label={opening ? 'Making the link…' : 'Send ' + first + ' their job'} onClick={() => a.helperSend(p.id)} data={{ 'data-hp-send': '', disabled: !!a.helperOpening }} />
          <p className="neu-af-fine" data-hp-send-fine>Opens the message for you to edit. Nothing is sent until you send it.</p>
        </>
      ) : <p className="neu-af-fine" data-hp-nosend>{first}’s job is something to bring, which has no job page to send. Ask them the way you would any friend.</p>}
      {reach && reach.phone ? (
        <div className="neu-bx-pair2" data-hp-reach>
          <ContactLink kind="text" value={reach.phone} name={p.name} className="neu-af-key" data-hp-text />
          <ContactLink kind="call" value={reach.phone} name={p.name} className="neu-af-key" data-hp-call />
        </div>
      ) : null}
      {!p.guestId ? <p className="neu-af-fine" data-hp-no-contact>No contact saved for {first}. “Send their job” lets you copy or share the message.</p>
        : !hasReach ? <p className="neu-af-fine" data-hp-no-contact>No number or email on {first}’s guest card.</p> : null}
      {canMark ? (
        <div className="neu-bx-plate" data-hp-mark>
          <BxRow title={'Mark ' + first + '’s ' + p.open.length + ' ' + plural(p.open.length, 'job', 'jobs') + ' confirmed'} sub={'Records your word that ' + first + ' told you. Nobody is contacted.'} go={false}
            onClick={() => a.confirmHelpers(p.open.map((j) => j.itemId), p.name)} data={{ 'data-hp-confirm': '' }} />
        </div>
      ) : st.id === 'confirmed' ? (
        <div className="neu-bx-plate" data-hp-mark>
          <BxRow title="Not confirmed after all" sub="Takes back your word. Nobody is contacted." go={false} onClick={() => a.reopenHelpers(hostConfirmed, p.name)} data={{ 'data-hp-reopen': '' }} />
        </div>
      ) : null}
    </div>
  );
}

/** Nothing picked on a wide screen is never a blank pane. */
function PickOne({ n }) {
  return <div className="neu-bx-rows" data-hp-pick><H>Pick a helper</H><p className="neu-af-fine">{n ? 'Their jobs, what they said, and the message to send them show here.' : 'Add who’s helping and their jobs show here.'}</p></div>;
}

export default function HelpersPartPage({ event, engine, a, common }) {
  const layout = useLayout();
  const { s } = partPathFor('helpers', { event, engine, a });
  const people = s.people;
  const [openId, setOpenId] = useState(() => {
    const f = a.helperFocus ? String(a.helperFocus) : null;
    return f && people.some((p) => String(p.id) === f) ? f : null;
  });
  const [adding, setAdding] = useState(false);
  const open = people.find((p) => String(p.id) === String(openId)) || null;
  const head = helpersHeadline(people);
  const words = helperStandingWords(people);
  const cant = people.filter((p) => p.standing.id === 'cant').length;
  const count = people.length ? helperCountWords(people) + (cant ? ' \u00b7 ' + cant + ' can\u2019t do it' : '') : '';
  const tablet = layout !== 'phone';

  // Keys on a wide screen, never inside a field and never with a modifier: up and down move through the people, N adds one.
  useEffect(() => {
    if (!tablet) return undefined;
    const onKey = (e) => {
      if (e.metaKey || e.ctrlKey || e.altKey || typingIn(e.target)) return;
      if (e.key === 'n' || e.key === 'N') { e.preventDefault(); setAdding(true); return; }
      if (e.key !== 'ArrowDown' && e.key !== 'ArrowUp') return;
      if (!people.length) return;
      e.preventDefault();
      const at = people.findIndex((p) => String(p.id) === String(openId));
      const next = e.key === 'ArrowDown' ? Math.min(people.length - 1, at + 1) : Math.max(0, at < 0 ? 0 : at - 1);
      setOpenId(people[next].id);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [tablet, people, openId]);

  const list = (<>
    {people.length ? (<>
      <H>{'Who’s helping' + (count ? ' \u00b7 ' + count : '') + (words.list ? ' \u00b7 ' + words.list : '')}</H>
      <div className="neu-bx-plate" data-hp-list>
        {people.map((p) => <PersonRow key={p.id} p={p} word={words.row(p)} selected={tablet && String(p.id) === String(openId)} onOpen={() => setOpenId(p.id)} />)}
      </div>
    </>) : <p className="neu-af-fine" data-hp-empty>Add a name and the job; it lands on your checklist with their name.</p>}
    <AddHelper a={a} open={adding} setOpen={setAdding} first={people.length > 0} />
    {!people.length ? <p className="neu-af-fine" data-hp-own>{FINE_OWN}</p> : null}
  </>);

  if (tablet) {
    return (
      <main className="view" data-view="helpers">
        {common.nav(null)}
        <div className="neu-gp neu-hp" data-neu-helpers-pair>
          <BxPair>
            <BxPane label="Helpers" data-hp-pane="list">
              <BxHead kick="Helpers" figure={people.length ? head.text : 'Nobody’s helping yet'} />
              {list}
            </BxPane>
            <BxPane label={open ? open.name : 'Helper'} data-hp-pane="detail">
              {open ? (<><BxHead kick="Helper" figure={<span data-hp-name>{open.name}</span>} /><PersonDetail key={open.id} p={open} event={event} a={a} people={people} /></>) : <PickOne n={people.length} />}
            </BxPane>
          </BxPair>
        </div>
      </main>
    );
  }

  // A phone: one page at a time. A person is a pushed page whose Back says Helpers; the list is the page.
  if (open) {
    const nav = () => (<>
      <div className="navbar"><button className="backbtn" data-part-back aria-label="Back to Helpers" onClick={() => setOpenId(null)}>{back}Helpers</button></div>
      <div className="ltrow"><h1 className="lt" data-hp-name>{open.name}</h1></div>
    </>);
    return (
      <PartPage {...common} nav={nav} part="helpers" sub={null} question={null} status={common && common.status} hero={null} guide={null} hideEmptyPath actionOff
        heading="Helpers" path={{ steps: [], current: null, action: null }} after={<PersonDetail key={open.id} p={open} event={event} a={a} people={people} />} moreTitle={HELPERS_TITLE} more={[]} />
    );
  }
  const empty = !people.length;
  return (
    <PartPage {...common} part="helpers" sub={null} question={null}
      hero={{ figure: empty ? 'Nobody’s helping yet' : head.text }} guide={null} hideEmptyPath heading="Helpers"
      path={{ steps: [], current: null, action: empty ? { step: 'add', kind: 'add', label: 'Add who’s helping' } : null }}
      go={{ add: () => setAdding(true) }}
      after={list} moreTitle={HELPERS_TITLE} more={[]} />
  );
}
