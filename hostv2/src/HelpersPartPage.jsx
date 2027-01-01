// ─── HELPERS, ITS OWN SCREEN UNDER YOUR PLAN (owner 12/19/2026; built like Guests, HELPERS.md approved as pictured 12/28/2026) ──────
// How many confirmed, who hasn't, one button that opens a message for each in turn (nothing sends by itself). Tap a name for their
// jobs, a Not confirmed / Confirmed switch, their message, and Call, Text, Email.
// NOTHING HERE OWNS A FACT. People and their one standing come from lib/helperResponsibility (helperStandings); the contact for a
// guest from lib/helperJob (helperReach). Every write is the shell's own and is handed down (add, confirm, reopen; record-only) and the
// one composer opens for the host to edit (it sends nothing).
// Layout: phone is a list, then a sheet with Done and arrows. From 601 wide, two panes. In split (1024 and up) the message key sits in
// the list pane; 601-1023 it is in the top bar (.action, UX_13 §2).
import { useEffect, useState } from 'react';
import Sheet from '@app/guestsKit/Sheet.jsx';
import { useLayout, typingIn } from '@app/guestsKit/layout.js';
import { helperWord, helperHasJobPage } from '@app/lib/helperResponsibility';
import { SPACE_TITLE } from './SpacePartPage.jsx';
import { helperReach } from '@app/lib/helperJob';
import { partPathFor } from './partPathFor.js';
import BringerPicker from './BringerPicker';
import { whoProps } from './WhoPicker.jsx';
import ContactLink from './ContactLink.jsx';
import HelpingMark from './HelpingMark.jsx';
import SiblingNav from './SiblingNav.jsx';
import useSiblingNav from './useSiblingNav.js';
import { Glyph } from './glyphs.jsx';
import { BxPair, BxPane } from './NeuBx.jsx';
import { ringGradient } from './NeuGuestsPair.jsx';
import { initials } from './NeuGuests.jsx';
import './helpers.css';
import { neuIsOn } from './DoneCard.jsx';

export const HELPERS_TITLE = 'Helpers';
export const HELPERS_ADD = 'Add who’s helping';   // the empty page's one key, and its plate's one row
const EMPTY_LINE = 'Nobody is helping yet. Add a name and the job; it lands on your checklist with their name.';
const OWN_LINE = 'Helpers are your own. They aren’t guests and don’t need an account.';
// A job reads with a capital wherever Helpers prints it, as Gear and the approved picture do (gear keys are stored in lower case).
const cap = (t) => { const x = String(t || ''); return x ? x[0].toUpperCase() + x.slice(1) : x; };
const firstOf = (name) => String(name || '').trim().split(/\s+/)[0] || 'They';

/** The three groups a helper can stand in, from their one standing. */
export function helperGroups(people) {
  const ps = people || [];
  return {
    cant: ps.filter((p) => p.standing.id === 'cant'),
    waiting: ps.filter((p) => !p.standing.ok && p.standing.id !== 'cant'),
    confirmed: ps.filter((p) => p.standing.ok),
  };
}
/** The one lit key: it names how many it will write to. Null when everyone has confirmed. */
export const messageLabel = (n) => (n > 0 ? 'Message the ' + n + ' not confirmed' : null);

/** A guest wears the helping mark; a helper who is not a guest is a dashed ring, so the two are never taken for each other. */
function Avatar({ p }) {
  return p.guestId
    ? <span className="hp-av neu-bx-face" data-hp-av="guest" aria-hidden="true">{initials(p.name) || '?'}<HelpingMark /></span>
    : <span className="hp-av neu-bx-face is-ring" data-hp-av="helper-only" aria-hidden="true"><Glyph name="helping" size={16} /></span>;
}

/** Name, what they have, and the one thing worth saying on the right: jobs left when only some are confirmed, or what they answered. */
function PersonRow({ p, selected, onOpen }) {
  const st = p.standing;
  const val = st.id === 'partial' ? p.open.length + ' of ' + p.items.length + ' left' : st.id === 'said-yes' || st.id === 'brought' ? st.word : '';
  const jobs = p.items.map((i) => cap(i.label)).join(', ');
  return (
    <button type="button" className="row gk-go hp-row" data-hp-person={p.id} data-standing={st.id} aria-current={selected ? 'true' : undefined} onClick={onOpen}>
      <Avatar p={p} />
      {/* two lines of jobs, then "…"; all of them on opening the name (owner 12/29/2026). The tag sits outside the clamp, so it is never cut. */}
      <span className="nm">{p.name}<small className="hp-what"><span className="hp-clamp">{jobs}</span>{p.guestId ? null : <span className="hp-tag">{' · not a guest'}</span>}</small></span>
      {val ? <span className="val">{val}</span> : null}
    </button>
  );
}

function Group({ label, id, people, selectedId, onOpen }) {
  if (!people.length) return null;
  return (<>
    <h3 className="lbl" data-hp-group={id}>{label}</h3>
    <div className="grp" data-hp-list={id}>
      {people.map((p) => <PersonRow key={p.id} p={p} selected={String(p.id) === String(selectedId)} onOpen={() => onOpen(p.id)} />)}
    </div>
  </>);
}

function Tile({ n, label, light, stat }) {
  return (
    <div className="hp-stat neu-gp-stat" data-hp-stat={stat}>
      <span className="neu-gp-statn"><i className={'neu-light ' + light} aria-hidden="true" /><b>{n}</b></span>
      <span className="neu-gp-statl">{label}</span>
    </div>
  );
}

/** "Confirmed, of 3" and the two counts. On a wide screen the number sits in the ring Guests draws. */
function Counts({ groups, total, wide }) {
  const tiles = (
    <div className="hp-stats neu-gp-stats">
      <Tile stat="waiting" n={groups.waiting.length} label="Not confirmed" light={groups.waiting.length ? 'is-now' : 'is-open'} />{' '}
      <Tile stat="cant" n={groups.cant.length} label="Can’t do it" light={groups.cant.length ? 'is-needs' : 'is-open'} />
    </div>
  );
  const n = groups.confirmed.length;
  // the ring is the depth look's two-pane head; every other look and width heads with the large figure
  if (!wide || !neuIsOn()) {
    return (<div data-hp-counts>
      <p className="hp-cl neu-g-cl">{'Confirmed, of ' + total}</p>
      <p className="hp-cn neu-g-cn" role="heading" aria-level={2}>{n}</p>{' '}
      {tiles}
    </div>);
  }
  return (
    <div className="hp-head neu-gp-head" data-hp-counts>
      <div className="hp-ring neu-gp-ring" role="img" aria-label={n + ' confirmed of ' + total}>
        <span className="neu-gp-groove" aria-hidden="true" />
        <span className="neu-gp-arcs" aria-hidden="true" style={{ '--neu-ring': ringGradient({ yes: n, maybe: groups.cant.length, pending: groups.waiting.length, no: 0 }, total) }} />
        <span className="neu-gp-hole" aria-hidden="true" />
        <span className="hp-core neu-gp-core"><b>{n}</b><small>confirmed</small></span>
      </div>
      {tiles}
    </div>
  );
}

/** What this person said, in their words from the server's record; otherwise the plain line that they have not answered. Never a guess. */
function Said({ p, answer, linked }) {
  const first = firstOf(p.name);
  if (answer && answer.state === 'confirmed') {
    return <p className="fine" data-hp-said="confirmed"><b>{first} said yes</b>{answer.note ? <> and asked: <q>{answer.note}</q></> : '.'}</p>;
  }
  if (answer && answer.state === 'declined') {
    return <p className="fine" data-hp-said="declined"><b>{first} can’t do it</b>{answer.note ? <>: <q>{answer.note}</q></> : '.'} It’s back on you to cover.</p>;
  }
  if (p.standing.ok) return null;
  return <p className="fine" data-hp-said="none">{first + ' hasn’t answered. ' + (linked ? 'Their link is made; it only counts once they open it and answer.' : 'No link is made yet.')}</p>;
}

function Detail({ p, event, a, onElse }) {
  const first = firstOf(p.name);
  const answer = (a.helperAnswers || {})[String(p.id)] || null;
  const linked = Array.isArray(event.helperLinkIds) && event.helperLinkIds.map(String).includes(String(p.id));
  const reach = p.guestId ? helperReach(event, p.id) : null;
  const phone = reach && reach.phone; const email = reach && reach.email;
  const st = p.standing.id;
  // The switch is the host's own word. An answer the helper gave, or a job already done, is not hers to flip.
  const canSwitch = st === 'not-confirmed' || st === 'partial' || st === 'confirmed';
  const hostConfirmed = p.items.filter((i) => i.status === 'confirmed').map((i) => i.itemId);
  const on = p.standing.ok;
  const said = on ? 'yes' : 'no';   // the switch is one of two, never a set
  const opening = a.helperOpening === p.id;
  return (
    <div className="hp-detail" data-hp-detail={p.id}>
      {canSwitch ? (<>
        <div className="seg neu-g-seg" role="group" aria-label={'Has ' + first + ' confirmed?'}>
          <button type="button" data-hp-set="no" aria-pressed={said === 'no'} onClick={() => { if (on && hostConfirmed.length) a.reopenHelpers(hostConfirmed, p.name); }}>Not confirmed</button>
          <button type="button" data-hp-set="yes" aria-pressed={said === 'yes'} onClick={() => { if (!on) a.confirmHelpers(p.open.map((j) => j.itemId), p.name); }}>Confirmed</button>
        </div>
        <p className="fine" data-hp-mark-line>{'Mark it when ' + first + ' tells you. Nobody is messaged.'}</p>
      </>) : null}
      <div><label className="lbl" htmlFor="hp-more-job">{'Give ' + first + ' another job'}</label>
        <JobPicker id="hp-more-job" label={'Give ' + first + ' another job'} jobs={a.openJobs()} value="" onChange={(key) => {
          if (key === 'else') { onElse(p); return; }
          const j = jobByKey(a.openJobs(), key); if (j) a.addHelper({ name: p.name, guestId: p.guestId, chosen: j });
        }} /></div>
      <h3 className="lbl hp-with"><Glyph name="helping" size={16} />Helping with</h3>
      <div className="hp-jobs" data-hp-jobs>
        {p.items.map((j) => (
          <div className="grp" key={j.itemType + ':' + j.itemId}>
            <button type="button" className="row gk-go" data-hp-job={j.itemId} onClick={() => a.helperGo(j.route)}>
              <span className="nm">{cap(j.label)}{j.itemType === 'supply' ? <small>{SPACE_TITLE}</small> : null}</span><span className="val">{helperWord(j.status)}</span>
              <Glyph name="chevron" size={12} />
            </button>
          </div>
        ))}
      </div>
      <Said p={p} answer={answer} linked={linked} />
      {helperHasJobPage(p) ? (<>
        <div className="grp">
          <button type="button" className="row gk-go" data-hp-send disabled={!!a.helperOpening} onClick={() => a.helperSend(p.id)}>
            <span className="nm">{opening ? 'Making the link…' : 'Send ' + first + ' their job'}</span><Glyph name="chevron" size={12} />
          </button>
        </div>
        <p className="fine" data-hp-send-fine>Opens the message for you to edit. Nothing is sent until you send it.</p>
      </>) : <p className="fine" data-hp-nosend>{first}’s job is something to bring, which has no job page to send. Ask them the way you would any friend.</p>}
      {phone || email ? (
        <div className="hp-reach" data-hp-reach>
          {phone ? <ContactLink kind="call" value={phone} name={p.name} /> : null}
          {phone ? <ContactLink kind="text" value={phone} name={p.name} /> : null}
          {email ? <ContactLink kind="email" value={email} name={p.name} /> : null}
        </div>
      ) : <p className="fine" data-hp-no-contact>{p.guestId ? 'No number or email on ' + first + '’s guest card.' : 'No contact saved for ' + first + '.'}</p>}
    </div>
  );
}

/** THE ONE JOBS DROP DOWN: only things in the plan with nobody on them, in the approved order, then something else. */
function JobPicker({ label, jobs, value, onChange, ...rest }) {
  const groups = [['Food nobody has yet', jobs.food], ['Gear still to get', jobs.gear], ['Checklist steps that are still yours', jobs.steps]].filter(([, l]) => l.length);
  return (
    <select className="gk-field" aria-label={label} data-hp-jobpick value={value} onChange={(e) => onChange(e.target.value)} {...rest}>
      <option value="">Pick a job</option>
      {groups.map(([head, l]) => <optgroup key={head} label={head}>{l.map((j) => <option key={j.id} value={j.kind + ':' + j.id}>{j.count ? cap(j.label) + ' · ' + j.count : cap(j.label)}</option>)}</optgroup>)}
      <option value="else">Something else…</option>
    </select>
  );
}
const jobByKey = (jobs, key) => [...jobs.food, ...jobs.gear, ...jobs.steps].find((j) => j.kind + ':' + j.id === key) || null;

/** "Give someone a job" (WHO-GOT-IT.md mock 1): who, then what they've got, only things in the plan with nobody on them. Picking saves at once
 *  (with Undo, nobody messaged); "Something else" is typed and becomes a checklist step. */
function AddSheet({ form, who, jobs, onAdd, onDone }) {
  const save = (over) => { if (onAdd(over)) onDone(); };
  const elsewise = form.jobKey === 'else';
  const jobOf = (key) => jobByKey(jobs, key);
  return (
    <Sheet label="Give someone a job" onDone={onDone}>
      <div className="grabber" aria-hidden="true" />
      <div className="sheethead"><h2>Give someone a job</h2><button type="button" className="link" onClick={onDone}>Done</button></div>
      <form className="hp-form" data-helper-form onSubmit={(e) => { e.preventDefault(); save(); }}>
        <div><label className="lbl" htmlFor="hp-helper-who">Who</label>
          <BringerPicker id="hp-helper-who" {...whoProps(who, form.name, form.guestId)} onChange={form.setName} onGuestId={form.setGuestId} label="Who is helping" textLabel="Who: helper name" noneLabel="Pick who’s helping"
            onCommit={(name, guestId) => { const j = jobOf(form.jobKey); if (j && name) save({ name, guestId, chosen: j }); }} /></div>
        <label><span className="lbl">What they’ve got</span>
          <JobPicker jobs={jobs} label="What this helper is covering" value={form.jobKey || ''}
            onChange={(key) => { form.setJobKey(key); const j = jobOf(key); if (j && String(form.name || '').trim()) save({ chosen: j }); }} /></label>
        {elsewise ? <label><span className="lbl">Something else</span>
          <input className="gk-field" placeholder="Runs the welcome table" value={form.job} aria-label="The job, in your words" onChange={(e) => form.setJob(e.target.value)} /></label> : null}
        {elsewise ? <button type="submit" className="primary" data-helper-add-save>Add this helper</button> : null}
      </form>
    </Sheet>
  );
}

/** The open helper, stepping through the list in its own order. */
function Stage({ ids, p, onGo, heading, children }) {
  const nav = useSiblingNav({ ids, currentId: p.id, onGo, noun: 'helper', name: p.name });
  return (
    <div {...nav.stageProps}>
      <SiblingNav nav={nav} className="gk-sibnav" />
      {heading ? <h2 className="dhead" data-sib-heading data-hp-name>{p.name}</h2> : null}
      {children}
    </div>
  );
}

export default function HelpersPartPage({ event, engine, a, common }) {
  const layout = useLayout();
  const { s } = partPathFor('helpers', { event, engine, a });
  const groups = helperGroups(s.people);
  const people = [...groups.waiting, ...groups.cant, ...groups.confirmed];   // the list's own order: the arrows walk it
  const ids = people.map((p) => p.id);
  const wide = layout !== 'phone';
  const [openId, setOpenId] = useState(() => (a.helperFocus ? String(a.helperFocus) : null));
  const [sheet, setSheet] = useState(null);   // 'add' | 'more'
  const picked = people.find((p) => String(p.id) === String(openId)) || null;
  const shown = wide ? (picked || people[0] || null) : picked;
  // A wide screen's open helper stays open when a confirm moves them to another group: pin the one shown.
  useEffect(() => { if (wide && !picked && shown) setOpenId(String(shown.id)); });
  const msg = messageLabel(groups.waiting.length);
  const send = () => a.helperSendMany(groups.waiting.map((p) => p.id));
  const empty = !people.length;

  // UX_13 §4: on a wide screen ↑ ↓ move through the helpers and N adds one; never inside a field or with a modifier.
  useEffect(() => {
    if (!wide || sheet) return undefined;
    const onKey = (e) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || typingIn(e.target)) return;
      if (e.key === 'n' || e.key === 'N') { e.preventDefault(); setSheet('add'); return; }
      if ((e.key !== 'ArrowDown' && e.key !== 'ArrowUp') || !ids.length) return;
      e.preventDefault();
      const at = Math.max(0, ids.findIndex((id) => shown && String(id) === String(shown.id)));
      setOpenId(String(ids[e.key === 'ArrowDown' ? Math.min(ids.length - 1, at + 1) : Math.max(0, at - 1)]));
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const acts = (
    <span className="pageacts">
      <button type="button" className="ic" aria-label="Add a helper" data-hp-add onClick={() => setSheet('add')}>＋</button>
      {!empty ? <button type="button" className="ic" aria-label="More" onClick={() => setSheet('more')}><Glyph name="more" size={18} /></button> : null}
    </span>
  );
  const key = empty
    ? { label: HELPERS_ADD, go: () => setSheet('add'), attr: 'data-hp-first' }
    : msg ? { label: msg, go: send, attr: 'data-hp-message' } : null;
  const keyButton = key ? <button type="button" className="primary" {...{ [key.attr]: '' }} disabled={!!a.helperOpening} onClick={key.go}>{key.label}</button> : null;
  const open = (id) => setOpenId(String(id));
  // "Something else" from a person's detail: the same sheet, with them and the typed job ready.
  const elseFor = (p) => { a.helperForm.setName(p.name); a.helperForm.setGuestId(p.guestId); a.helperForm.setJobKey('else'); if (!wide) setOpenId(null); setSheet('add'); };
  const list = empty ? (<>
    <p className="fine" data-hp-empty>{EMPTY_LINE}</p>
    <p className="fine">{OWN_LINE}</p>
  </>) : (<>
    <Group id="waiting" label="Not confirmed" people={groups.waiting} selectedId={wide && shown ? shown.id : null} onOpen={open} />
    <Group id="cant" label="Can’t do it" people={groups.cant} selectedId={wide && shown ? shown.id : null} onOpen={open} />
    <Group id="confirmed" label="Confirmed" people={groups.confirmed} selectedId={wide && shown ? shown.id : null} onOpen={open} />
  </>);
  const sheets = (<>
    {sheet === 'add' ? <AddSheet form={a.helperForm} who={a.who} jobs={a.openJobs()} onAdd={a.addHelper} onDone={() => setSheet(null)} /> : null}
    {sheet === 'more' ? (
      <Sheet label="More about helpers" onDone={() => setSheet(null)}>
        <div className="grabber" aria-hidden="true" />
        <div className="sheethead"><h2>{HELPERS_TITLE}</h2><button type="button" className="link" onClick={() => setSheet(null)}>Done</button></div>
        <div className="grp" data-more="helpers">
          <button type="button" className="row gk-go" data-helper-draft onClick={() => { setSheet(null); a.helperMessages(); }}>
            <span className="nm">Draft helper messages<small>Each one their part, in your words</small></span><Glyph name="chevron" size={12} />
          </button>
        </div>
      </Sheet>
    ) : null}
    {!wide && shown ? (
      <Sheet label={shown.name} onDone={() => setOpenId(null)}>
        <div className="grabber" aria-hidden="true" />
        <div className="sheethead"><h2 data-hp-name>{shown.name}</h2><button type="button" className="link" onClick={() => setOpenId(null)}>Done</button></div>
        <Stage ids={ids} p={shown} onGo={open}><Detail key={shown.id} p={shown} event={event} a={a} onElse={elseFor} /></Stage>
      </Sheet>
    ) : null}
  </>);

  if (!wide) {
    return (<>
      <main className="view" data-view="helpers">
        {common.nav(acts)}
        <section className="partpage" data-part="helpers">
          {common.status}
          {!empty ? <Counts groups={groups} total={people.length} /> : null}
          {list}
        </section>
        {sheets}
      </main>
      {keyButton ? <div className="action">{keyButton}</div> : null}
    </>);
  }
  const inPane = layout === 'split';
  return (<>
    <main className="view" data-view="helpers">
      {/* In split the shell names the screen inside the list pane, so + and ⋯ live there too: in the header row they sat under the pane (12/28). */}
      {common.nav(inPane ? null : acts)}
      {common.status}
      <div className="neu-gp neu-hp hp-panes partpage" data-neu-helpers-pair data-neu-panes data-part="helpers">
        <BxPair>
          <BxPane label="Helpers" data-hp-pane="list">
            <div>
              {inPane ? <div className="hp-paneacts">{acts}</div> : null}
              {!empty ? <Counts groups={groups} total={people.length} wide /> : null}
            </div>
            {inPane && keyButton ? <div className="hp-key">{keyButton}</div> : null}
            <div>{list}</div>
          </BxPane>
          <BxPane label={shown ? shown.name : 'Helper'} data-hp-pane="detail">
            <div className="hp-whole">
            {shown ? (
              <Stage ids={ids} p={shown} onGo={open} heading><Detail key={shown.id} p={shown} event={event} a={a} onElse={elseFor} /></Stage>
            ) : <p className="fine" data-hp-pick>Add who’s helping and their jobs show here.</p>}
            <p className="neu-gp-kbd hp-kbd" aria-label="Keyboard shortcuts">
              {people.length > 1 ? <span className="neu-gp-kbdi"><kbd>↑</kbd><kbd>↓</kbd> next helper</span> : null}
              <span className="neu-gp-kbdi"><kbd>N</kbd> add a helper</span>
            </p>
            </div>
          </BxPane>
        </BxPair>
      </div>
      {sheets}
    </main>
    {!inPane && keyButton ? <div className="action">{keyButton}</div> : null}
  </>);
}
