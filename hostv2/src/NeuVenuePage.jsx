// ─── VENUE IN THE DEPTH LOOK (?neu=1; canvas VN1-VN7, HO1) ────────────────────────────────────────────────────
// Where is it? as two keys (A private home / A venue), then the one ask the path is on (the town, the space, booking),
// then the steps as one plate of keys with their lights. Nothing here owns a write or a fact: the two keys write
// confirmVenue (lib/venueFor), the name and address go through the shell's own capture (a.capture), the space opens
// the space sheet (a.space), booking opens Hiring (a.vendors), parking and un-parking are the shell's own writes.
import { tripWord } from '@app/lib/tripCopy';
import { stepReading } from '@app/lib/partPath';
import PartPage from '@app/guestsKit/PartPage.jsx';
import { confirmVenue, venueHeadline, venueKindsFor, VENUE_KINDS, isTripEvent, stayHereAsk } from '@app/lib/venueFor';
import { STATUS } from './statusLegend.js';
import DoneCard from './DoneCard.jsx';
import SecondPlaceRow from './SecondPlaceRow.jsx';
import { NeuDateRows } from './NeuDatePage.jsx';
import { engineGo } from './partsEngine.js';
import { NeuBxVenue, useBxWide } from './NeuBxB.jsx';
import { risksModel } from './RisksPartPage.jsx';
import { RefOut } from './Ref.jsx';
import { contactHref } from './ContactLink.jsx';
import ContactActions from './ContactActions.jsx';
import { contactOf } from '@app/lib/contactOf';

const light = (st) => <i className={'neu-light ' + (st === 'done' ? 'is-done' : st === 'needs' ? 'is-needs' : st === 'now' ? 'is-now' : 'is-open')} aria-hidden="true" />;
const lightOf = (st) => (st === 'done' ? 'done' : st === 'now' ? 'now' : 'open');
// A row's state word is the status vocabulary's own (statusLegend STATUS): the light's state, said in words, so color is never the only signal.
const wordOf = (st) => STATUS[st === 'done' ? 'done' : st === 'now' ? 'next' : 'open'].word;

/** What About the place holds: a trip asks none of the place notes (lib/placeIntelligence). */
export const aboutPlaceSub = (event) => (/trip/i.test(String((event && event.type) || '')) ? 'Indoors or outside, destination event' : 'Indoors or outside, parking, load-in, rules, travel');

/** The lights under the Back link: one per step of the venue path, the step it is on, and how many are done. */
/* `said`: the card under the line opens with the line's own words (the rail leaves the line off then; src/neuScreenName.js data-sn-said) */
export function NeuVenueKick({ steps, label, said }) {
  const list = (steps || []).filter(Boolean);
  const done = list.filter((x) => x.state === 'done').length;
  const now = list.find((x) => x.state === 'now');
  return (
    <p className="neu-dt-kick neu-vn-kick" data-vn-kick data-sn-said={said ? '' : undefined}>
      <span className="neu-dt-lights" aria-hidden="true">{list.map((x) => <span key={x.k}>{light(lightOf(x.state))}</span>)}</span>
      <span className="neu-dt-kick-t">{label || (now ? now.label : done === list.length ? 'All set' : 'Where')}</span>
      <span className="neu-dt-kick-n">{done} of {list.length}</span>
    </p>
  );
}

/** `cue`: the place is typed and no kind is said, so every choice wears the blue light (the next tap). */
/** Where is it? One key per kind (venueFor VENUE_KINDS). `on` is the type the host has answered ('home' | 'venue' | 'public' | null); a tap
 *  is the host's own answer (confirmVenue), so it writes at once and says so. Under the keys, one line for the SELECTED key only, read
 *  from the same kind's `sub`; nothing until one is selected. */
// `subs`: each key says its own line (VENUE_KINDS `sub`), for Next step, where no caption follows the pick (owner 12/29/2026, "difference between").
export function NeuVenueKeys({ on, onPick, trip, kinds = VENUE_KINDS, subs = false, cue = false }) {
  const keys = kinds.map((x) => ({ k: x.value, t: trip ? x.tripLabel : x.label, sub: x.sub }));
  const picked = keys.find((x) => x.k === on);
  return (
    <>
      <div className="neu-vn-keys" role="group" aria-label={trip ? 'Where are you staying?' : 'Where is it?'} data-vn-keys>
        {keys.map((x) => (
          <button key={x.k} type="button" className="neu-key neu-vn-key" aria-pressed={on === x.k} data-vn-key={x.k} data-vn-cue={cue ? '' : undefined} onClick={() => onPick(x.k)}>
            {light(cue || on === x.k ? 'now' : 'open')}<span>{x.t}{subs ? <small className="neu-vn-sub">{x.sub}</small> : null}</span>
          </button>
        ))}
      </div>
      {picked && !subs ? <p className="neu-vn-note" data-vn-caption>{picked.sub}</p> : null}
    </>
  );
}

/** The question card for the step the path is on: a light and its name, the question, why, and one lit key (or the
 *  shell's own field as children). */
export function NeuVenueAsk({ kicker, q, why, keyLabel, onKey, children }) {
  return (
    <div className="neu-day-ask neu-vn-ask" data-vn-ask>
      <p className="neu-day-ask-e">{light('now')}{kicker}</p>
      <h2 className="neu-day-ask-q">{q}</h2>
      {why ? <p className="neu-day-ask-w">{why}</p> : null}
      {children}
      {keyLabel ? <button type="button" className="neu-key is-lit is-big" data-vn-ask-key onClick={onKey}>{keyLabel}</button> : null}
    </div>
  );
}

/** The place checks, one row each, with a light (open until the host handles it). */
export function NeuVenueChecks({ items, keys, go }) {
  const list = (items || []).filter(Boolean);
  if (!list.length) return null;
  return (
    <>
      <h2 className="psh neu-vn-psh">The space</h2>
      <NeuDateRows rows={list.map((x, i) => ({ key: 'space-' + x, st: 'open', t: x, sub: 'To check', go: () => go((keys || [])[i]) }))} />
    </>
  );
}

/** VN4: what the host wrote about the place: parking and house rules, each its own row, only the ones there. */
export function NeuVenueNotes({ event, go }) {
  const rows = [['parking', 'Parking', event && event.parkingNotes], ['rules', 'House rules', event && event.houseRules]].filter((r) => String(r[2] || '').trim());
  if (!rows.length) return null;
  return (
    <>
      <h2 className="psh neu-vn-nh">The place notes</h2>
      <div className="neu-dt-rows neu-vn-notes" data-vn-notes>
        {rows.map(([k, t, v]) => (
          <button key={k} type="button" className="neu-dt-row" data-vn-note-row={k} onClick={() => go()}>
            <span className="neu-dt-row-w"><span className="neu-dt-row-t">{t}</span><small>{String(v).trim()}</small></span>
          </button>
        ))}
      </div>
    </>
  );
}

const KIND_DONE = (vf, trip) => { const k = VENUE_KINDS.find((x) => x.value === vf.placeType) || VENUE_KINDS[1]; return (trip && k.tripLabel) || k.label; };

// A finished home's space row names only what she answered (W19); a step-free way in she never answered is said as not checked.
const homeSpaceSaid = (event) => [String((event && (event.parkingNotes || event.parking)) || '').trim() ? 'Parking' : null,
  event && (event.venueStepFree === true || event.venueStepFree === false) ? 'Step-free way in' : 'Step-free way in: not checked.'].filter(Boolean).join(', ');

export default function NeuVenuePage({ event, save, engine, a, common, s, path, onBack, unpark, vDone, more, risks = null }) {
  const bx = useBxWide();
  const vf = s.vf;
  const trip = isTripEvent(event);
  const q = s.qs[0] || null;
  const cur = path.current;
  const steps = path.steps || [];
  const pickKind = (k) => { const x = VENUE_KINDS.find((y) => y.value === k); return save({ patch: confirmVenue(event, { kind: k }), msg: trip ? x.tripMsg : x.msg }); };
  // Lit only for the host's OWN answer: an inferred kind (a named place) is not an answer, and an unanswered one is none.
  const answered = vf.kindState === 'answered' ? vf.placeType : null;
  // ONE PLACE FOR THE ADDRESS (owner, 12/18/2026): the hero is the venue's NAME and the one address link under it; no row restates either.
  const head = venueHeadline(vf);
  const name = head.name;
  const parkedView = s.parked && !vf.display && !q;
  let hero = null; let guide = null; let ask = null; let body = null; let kickLabel = null; let rows = true;
  // The kind may be asked before any place is named (owner 12/20/2026): the host answers with the type, the place, or both.
  const capturing = q === 'where' || (q === 'kind' && !vf.display);
  if (q === 'where' || q === 'kind') {
    // A place she already named is shown, not asked for again.
    hero = { figure: vf.display ? name : trip ? 'Where are you staying?' : 'Where is it?' };
    kickLabel = 'Where';
    rows = false;
    body = (
      <div className="neu-vn-where" data-kind={answered || undefined} data-vn-where>
        <NeuVenueKeys on={answered} onPick={pickKind} trip={trip} kinds={venueKindsFor(event)} cue={!capturing && !answered} />
        {capturing
          ? <div className="partcapture neu-vn-cap" data-venue-capture>{a.capture}</div>
          : <><p className="neu-vn-note" data-vn-note>{trip ? 'Staying with people has nothing to book. A hotel or rental you may book and pay a deposit.' : 'A private home has nothing to book. A venue you may book and pay a deposit.'}</p></>}
        {capturing ? <p className="neu-vn-note">{tripWord(event, 'placeNote', 'A name or a street address. Invites, maps and the weather read from it.')}</p> : null}
      </div>
    );
  } else if (s.parked && !vf.display) {
    hero = { figure: 'Parked' };
    kickLabel = 'Parked';
    rows = false;
    body = (
      <div className="neu-vn-parked" data-vn-parked role="status">
        <h2>The venue steps are waiting.</h2>
        <p>You said you’d sort this one. Nothing here lights up or nags until you put it back.</p>
      </div>
    );
  } else {
    hero = { figure: name || 'Venue' };
    const addressLine = vf.display ? (head.address ? <RefOut href={contactHref('map', head.address)} outside fit>{head.address}</RefOut> : vf.townLine && !name.includes(vf.townLine) ? vf.townLine : null) || null : null;
    // The finished page keeps the one address under the hero; its done card (partDone.js) no longer names the place a second time.
    const keys = <ContactActions who={contactOf(event, { kind: 'venue' })} kinds={['call', 'text', 'email', 'web']} data-venue-contact />;
    guide = <>{addressLine}{keys}{vDone ? <DoneCard copy={vDone} part="venue" onBack={onBack} /> : null}</>;
    if (!vDone && cur === 'address') {
      ask = (
        <NeuVenueAsk kicker="The address" q={vf.needsCityForWeather ? 'Which town?' : vf.isDescription && vf.placeKind && !['home', 'backyard'].includes(vf.placeKind) ? 'Which ' + vf.placeKind + '?' : 'What’s the address?'} why="Prices, weather and the rain plan read from it.">
          <div className="partcapture neu-vn-cap" data-venue-capture>{vf.needsCityForWeather && a.captureTown ? a.captureTown : a.capture}</div>
        </NeuVenueAsk>
      );
    } else if (!vDone && cur === 'space') {
      ask = <NeuVenueAsk kicker="The space and access" q="Check the space." why={vf.isHome && !trip ? 'Parking, the path to the yard, the step-free way in for the elders.' : s.place.items.length ? s.place.items.join(', ') + '.' : null} keyLabel="Check the space" onKey={() => a.space(s.place.keys[0])} />;
    } else if (!vDone && cur === 'booked' && !vf.isHome) {
      ask = <NeuVenueAsk kicker="Booked" q="Is it booked?" why={trip ? 'A hotel or rental may want a deposit. Keep the confirmation where you can find it.' : 'A venue may want a booking and a deposit. Booking is in the people you’re hiring.'} keyLabel={trip ? 'Book the stay' : 'Book the venue'} onKey={trip ? a.vendors : a.bookVenue} />;
    }
  }
  // VN2–VN4 count "N of 3" for a home: the two keys answer whether it is the host's own place, so "Confirmed" is not a step of its own there.
  // The board's address step is the town (VN2: "Which town?"), so a home's address step is done once the town is set.
  const kickSteps = vf.isHome && !trip ? steps.filter((st) => st.k !== 'booked').map((st) => (st.k === 'address' && vf.display && !vf.needsCityForWeather ? { ...st, state: 'done' } : st)) : steps;
  const stepRows = kickSteps.map((st) => {
    // VN4: a finished home's rows say what each one settled, in the board's words.
    const homeDone = vf.isHome && !trip && st.state === 'done';
    // The rows are status only: the name and the address are said once, in the hero above, so no sub restates them.
    const done = st.state === 'done';
    const sub = st.k === 'where' ? (vf.display ? KIND_DONE(vf, trip) : stepReading(st))
      : st.k === 'address' ? (done ? 'Weather and prices read from it' : vf.needsCityForWeather ? 'Add the town' : 'Add the street address')
      : homeDone && st.k === 'space' ? homeSpaceSaid(event)
      : done && st.k === 'space' ? 'Parking, rain, contact and rules'
      : done && st.k === 'booked' && !vf.isHome ? ''
      : stepReading(st);
    const go = st.k === 'booked' ? (vf.isHome ? a.venue : a.vendors) : st.k === 'space' ? () => a.space() : a.venue;
    return { key: st.k, st: lightOf(st.state), word: wordOf(st.state), t: st.label, sub, go };
  });
  const stayRow = a.stay ? { key: 'stay', st: a.stayName ? 'done' : 'open', word: wordOf(a.stayName ? 'done' : 'open'), t: a.stayLocked ? (trip ? 'Where you are staying — with the Pass' : 'Where everyone stays — with the Pass') : (trip ? 'Where you are staying' : 'Where everyone stays'), sub: a.stayLocked ? undefined : a.stayName || a.stayDoor || undefined, go: a.stay } : null;
  const stayAsk = rows && a.stay && !a.stayLocked ? stayHereAsk(event, vf) : null;
  // ABOUT THE PLACE (GEAR.md, 12/28/2026): always there, place named or not, parked or not; the same editors, in a Venue sheet.
  const aboutRow = { key: 'about', st: 'open', t: 'About the place', sub: aboutPlaceSub(event), go: () => a.space() };
  const after = (<>
    {body}
    {stayAsk && (
      <NeuVenueAsk kicker="Where everyone stays" q={stayAsk.question} keyLabel={stayAsk.answers[0].label} onKey={() => save(stayAsk.answers[0])}>
        <button type="button" className="mini" data-stay-elsewhere onClick={() => save(stayAsk.answers[1])}>{stayAsk.answers[1].label}</button>
      </NeuVenueAsk>
    )}
    <SecondPlaceRow event={event} save={save} />
    {ask}
    {rows && !ask && <NeuDateRows rows={[...stepRows, stayRow]} />}
    {rows && s.place.items.length > 0 && vf.display && (ask || !vDone) && cur !== 'address' && !(ask && cur === 'space' && vf.isHome && !trip) ? <NeuVenueChecks items={s.place.items} keys={s.place.keys} go={a.space} /> : null}
    {rows && !ask && vf.isHome && !trip ? <NeuVenueNotes event={event} go={a.space} /> : null}
    {rows && ask && cur === 'booked' ? <NeuDateRows rows={[...stepRows, stayRow]} /> : rows && ask && stayRow ? <NeuDateRows rows={[stayRow]} /> : null}
    <NeuDateRows rows={[aboutRow]} />
  </>);
  const page = (
    <PartPage {...common} part="venue" sub="" question={null} kicker={<NeuVenueKick steps={kickSteps} label={kickLabel} said />} hero={hero} guide={guide}
      actionOff={!!ask || !!q} pathAside={false} hidePath heading="Your venue, start to finish" path={parkedView ? { ...path, action: { step: null, kind: 'unpark', label: 'Put it back' } } : path}
      tap={{ where: a.venue, address: a.venue, space: a.space, booked: vf.isHome ? a.venue : a.vendors }} go={{ unpark, kind: () => pickKind('home'), where: a.venue, address: a.venue, space: a.space, book: a.vendors, ...engineGo(engine) }}
      after={after} moreTitle="Venue" more={more} />
  );
  // TWO PANES (?neu=1, 1100 and wider; canvas BX-venue): the venue page beside the risks about the place (the rain plan).
  // One lit key a screen: the risk's "Plan for this" is lit only when this page has no lit key of its own (an ask or a next step).
  return bx ? <NeuBxVenue page={page} rows={risksModel(risks).rows} a={a} calm={!ask && !q && !path.action} /> : page;
}
