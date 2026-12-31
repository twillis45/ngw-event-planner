// ─── SPACE, SEATS & HELPERS: PEOPLE AND THINGS (owner, 12/18/2026: "go with your recommendations", Option 2) ──────────────────
// The first rebuild (12/15) sorted the sheet by topic and left the chasing at the bottom, 1.75 screens down at 390. The host's job here is
// to decide the room, line up what is needed and who does it, then CHASE: who has not said yes, what has not come back, what is still to get.
// So the top is that one list, and each row's one quiet key does the job where it stands:
//   Waiting on   N open       a helper who has not confirmed ("They confirmed"), a borrowed item not back ("It's back"), and ONE row for
//                             the supplies still needed ("See list"). "Draft helper messages" closes the list. Counted by lib/spaceWaiting.
//   Set up       seating (guests, tables of N, a stepper), the full supplies list, Add a helper, Add something borrowed, and "About the
//                the place": the few editors that have no other home (indoors or outside, destination, the place notes).
// "They confirmed" is the HOST recording what the helper told them: it writes through the shell's one helperConfirmed writer, the same
// word and path as the old "Confirmed" row, and never claims the helper answered in the app. No new data, no new writers: it renders
// and calls back. Two columns from 700 wide (Waiting on left, Set up right) by a CSS media query; one column on a phone.
// No lit key: UX_11 allows one lit key per screen and none of these is the screen's one real next step.
import { useState, useEffect, useRef } from 'react';
import { Glyph } from './glyphs';
import { helperWord } from '@app/lib/helperResponsibility';
import BringerPicker from './BringerPicker';
import { spaceWaiting } from '@app/lib/spaceWaiting';
import { BigValue } from './parity/askKit';
import './space-sheet.css';

const Chev = () => <Glyph name="chevron" size={12} className="fstat-chev" />;
// The place notes that have no other editor anywhere in the app (loadIn, contact, rules) and parking's row door: the only place keys kept here.
const NOTE_KEYS = ['parking', 'loadIn', 'contact', 'rules'];

/** A row that is one door: a short name, one line under it, its state, a chevron. Whole row is the control. */
function Row({ name, sub, state, stateLabel, onClick, expanded, children, ...rest }) {
  return (
    <button type="button" className="nsp-row" onClick={onClick} aria-expanded={expanded} {...rest}>
      <span className="nsp-rowtxt">
        <span className="nsp-name">{name}</span>
        {sub ? <span className="nsp-sub">{sub}</span> : null}
      </span>
      {stateLabel ? <span className="nsp-state" data-state={state}>{stateLabel}</span> : null}
      {children}
      <Chev />
    </button>
  );
}

/** A waiting row: who or what, one line under it, and the one quiet key that does the job. */
function WaitRow({ kind, id, name, sub, keyLabel, keyAria, onKey }) {
  return (
    <div className="nsp-row nsp-row-plain nsp-wait" data-wait-row={kind} data-wait-id={id}>
      <span className="nsp-rowtxt"><span className="nsp-name">{name}</span><span className="nsp-sub">{sub}</span></span>
      <button type="button" className="nsp-mini nsp-key" aria-label={keyAria} onClick={onKey}>{keyLabel}</button>
    </div>
  );
}

export default function NeuSpaceSheet({
  place, renderEditor, openKey, onRow,
  indoorOutdoor, onIndoorOutdoor, guess, onGuess,
  destination, onDestination,
  seat, bring, supplies, borrowed, helpers, askedBorrowed, focus,
}) {
  const [addHelper, setAddHelper] = useState(false);
  const [addBorrowed, setAddBorrowed] = useState(!!askedBorrowed && borrowed.list.total === 0);
  const [suppliesOpen, setSuppliesOpen] = useState(focus === 'bring');   // "Also to borrow or rent" lands on the list, open
  const [aboutOpen, setAboutOpen] = useState(!!openKey || focus === 'indoors');   // a deep link to a place note, or the part page's "Indoors or outside" door, lands in it
  const [doneOpen, setDoneOpen] = useState(false);
  const suppliesRef = useRef(null);
  const waitRef = useRef(null);
  useEffect(() => { if (openKey) setAboutOpen(true); }, [openKey]);
  useEffect(() => { if (focus === 'bring') setSuppliesOpen(true); }, [focus]);   // asked again with the sheet already up
  // "Return the borrowed projector" opens the sheet on the borrowed rows: bring the first one into view.
  useEffect(() => {
    if (!askedBorrowed || !waitRef.current) return;
    const el = waitRef.current.querySelector('[data-wait-row="borrowed"]');
    if (el && el.scrollIntoView) { try { el.scrollIntoView({ block: 'nearest' }); } catch { /* the sheet top is still the landing */ } }
  }, [askedBorrowed]);

  const w = spaceWaiting({ jobs: helpers.rows, borrowed: borrowed.list, supplies });
  const hasHelpers = helpers.rows.length > 0;
  const noteRows = (place.rows || []).filter((r) => NOTE_KEYS.includes(r.key));
  const doneCount = w.done.helpers.length + w.done.borrowed.length;
  const seeList = () => {
    setSuppliesOpen(true);
    setTimeout(() => { try { suppliesRef.current && suppliesRef.current.scrollIntoView({ block: 'nearest' }); } catch { /* the list is open either way */ } }, 0);
  };
  const addBorrowedHere = () => { borrowed.onAdd(); };

  return (
    <div className="nsp-cols" data-space-cols>
      <div className="nsp-col nsp-col-wait">
        <div className="panel nsp-hero" data-space-hero data-space-sheet>
          <BigValue valueProps={{ 'data-space-open': w.open }}>{w.open ? `${w.open} open` : 'Nothing waiting'}</BigValue>
        </div>

        <section className="panel nsp-group" aria-label="Waiting on" data-space-waiting ref={waitRef}>
          {w.helpers.map((h) => (
            <WaitRow key={'h-' + h.id} kind="helper" id={h.id} name={h.name} sub={h.sub} keyLabel="They confirmed"
              keyAria={`Mark that ${h.name} confirmed ${h.sub}`} onKey={() => helpers.onConfirm(h.ids, h.name, true)} />
          ))}
          {w.borrowed.map((r) => (
            <WaitRow key={'b-' + r.id} kind="borrowed" id={r.id} name={r.what}
              sub={<><span className="nsp-state" data-state="neutral">Not back</span>{' · ' + (r.from ? 'from ' + r.from : 'not sure who')}</>}
              keyLabel="It’s back" keyAria={'Mark returned: ' + r.what} onKey={() => borrowed.onBack(r, true)} />
          ))}
          {w.supplies ? (
            <WaitRow kind="supplies" id="supplies" name={w.supplies.count + (w.supplies.count === 1 ? ' supply still needed' : ' supplies still needed')}
              sub={w.supplies.sub} keyLabel="See list" keyAria="See the supplies list" onKey={seeList} />
          ) : null}
          {w.open === 0 ? (
            <p className="nsp-empty" data-waiting-empty>{w.tracked === 0
              ? 'Nothing is waiting on you yet. A helper or something borrowed you add below shows up here.'
              : 'Nothing is waiting on you.'}</p>
          ) : null}
          {hasHelpers ? <Row name="Draft helper messages" sub="Each one their part, in your words" onClick={helpers.onDraft} data-helper-draft /> : null}
          {doneCount ? (
            <>
              <Row name="Done" sub={[w.done.helpers.length ? w.done.helpers.length + ' confirmed' : null, w.done.borrowed.length ? w.done.borrowed.length + ' back' : null].filter(Boolean).join(' · ')}
                expanded={doneOpen} onClick={() => setDoneOpen(!doneOpen)} data-wait-done />
              {doneOpen ? (
                <div data-wait-done-list>
                  {w.done.helpers.map((h) => (
                    <WaitRow key={'dh-' + h.id} kind="helper-done" id={h.id} name={h.name} sub={helperWord('confirmed')} keyLabel="Undo"
                      keyAria={`Reopen: ${h.name} has not confirmed`} onKey={() => helpers.onConfirm(h.ids, h.name, false)} />
                  ))}
                  {w.done.borrowed.map((r) => (
                    <WaitRow key={'db-' + r.id} kind="borrowed-done" id={r.id} name={r.what} sub={'Back' + (r.from ? ' · from ' + r.from : '')} keyLabel="Undo"
                      keyAria={'Mark not returned: ' + r.what} onKey={() => borrowed.onBack(r, false)} />
                  ))}
                </div>
              ) : null}
            </>
          ) : null}
        </section>
      </div>

      <section className="panel nsp-group nsp-col nsp-col-set" aria-label="Set up" data-space-setup>
        <h3 className="shelf-label nsp-h">Set up</h3>

        {seat ? (
          <div className="nsp-item" data-seat-check data-service-style={seat.buffet ? 'buffet' : undefined}>
            {seat.buffet ? (
              <p className="nsp-result" data-seat-result>{seat.guests} guests · a seat each, no tables</p>
            ) : seat.door ? (
              <>
                <p className="nsp-result" data-seat-result>{seat.result}</p>
                <Row name="Change the tables" sub="Who sits where" onClick={seat.door} data-seat-door />
              </>
            ) : (
              <div className="nsp-stepper">
                <button type="button" className="nsp-step" aria-label="One fewer table" aria-disabled={seat.tables <= 1} onClick={seat.onMinus}>−</button>
                <p className="nsp-result" data-seat-result aria-live="polite">{seat.result}</p>
                <button type="button" className="nsp-step" aria-label="One more table" onClick={seat.onPlus}>+</button>
              </div>
            )}
            <p className="nsp-sub nsp-note">{seat.note}</p>
          </div>
        ) : null}

        {bring ? (
          <div className="nsp-item nsp-bring" data-space-supplies ref={suppliesRef}>
            {/* Narrow: a door that opens the list. 700 wide and up: the list is already open under its own heading. */}
            <Row name="All supplies" sub="Prices are our estimates" expanded={suppliesOpen} onClick={() => setSuppliesOpen(!suppliesOpen)} data-supplies-toggle className="nsp-row nsp-narrow" />
            <h4 className="nsp-subh nsp-wide">What to bring</h4>
            <div className="nsp-bring-list" data-open={suppliesOpen ? 'true' : 'false'}>{bring}</div>
          </div>
        ) : null}

        <div className="nsp-item">
          <Row name={hasHelpers ? 'Add a helper' : 'Add who’s helping'} sub="A name and the job" expanded={addHelper} onClick={() => setAddHelper(!addHelper)} data-helper-add />
          {addHelper ? (
            <div className="nsp-form" data-helper-form>
              <div className="nsp-field"><label className="nsp-sub" htmlFor="nsp-helper-who">Who</label>
                {/* The Bringing editor's picker, reused: guests, then people already helping, then Someone new (the typed name). */}
                <BringerPicker id="nsp-helper-who" guests={helpers.form.guests} extra={helpers.form.helperNames} hints={helpers.form.hints}
                  value={helpers.form.name} onChange={helpers.form.setName} byId guestId={helpers.form.guestId} onGuestId={helpers.form.setGuestId}
                  label="Who is helping" textLabel="Who: helper name" placeholder="Aunt Rose"
                  noneLabel="Pick who’s helping" otherLabel="Someone new" pickLabel="Pick from the list"
                  groups={{ guests: 'Guests', extra: 'Already helping' }}
                  style={{ display: 'flex', width: '100%' }} /></div>
              <label className="nsp-field"><span className="nsp-sub">What they’ve got</span>
                <input className="field" placeholder="Runs the welcome table" value={helpers.form.job} aria-label="What this helper is covering" onChange={(e) => helpers.form.setJob(e.target.value)} /></label>
              <button type="button" className="nsp-mini nsp-add" onClick={helpers.onAdd}>Add this helper</button>
            </div>
          ) : null}
        </div>

        <div className="nsp-item" data-borrowed>
          <Row name="Add something borrowed" sub="What, and from whom" expanded={addBorrowed} onClick={() => setAddBorrowed(!addBorrowed)} data-borrowed-add />
          {addBorrowed ? (
            <div className="nsp-form" data-borrowed-form>
              <label className="nsp-field"><span className="nsp-sub">What</span>
                <input className="field" placeholder="Coffee urn" value={borrowed.form.what} aria-label="What was borrowed" onChange={(e) => borrowed.form.setWhat(e.target.value)} onKeyDown={(e) => { if (e.key === 'Enter') addBorrowedHere(); }} /></label>
              <div className="nsp-field" onKeyDown={(e) => { if (e.key === 'Enter' && e.target.tagName === 'INPUT') addBorrowedHere(); }}><span className="nsp-sub">From whom</span>
                <BringerPicker guests={helpers.form.guests} extra={helpers.form.helperNames} value={borrowed.form.from} onChange={borrowed.form.setFrom}
                  label="Borrowed from whom" placeholder="Aunt Rose" /></div>
              <button type="button" className="nsp-mini nsp-add" onClick={addBorrowedHere}>Add it</button>
            </div>
          ) : null}
        </div>

        {/* The editors with no other home: indoors or outside, the destination switch and the place notes. Each was on the sheet's old place block;
            the address, dates, your days and decor each have their own page and are not here. One door, shut until it is needed. */}
        <div className="nsp-item" data-space-about>
          <Row name="About the place" sub="Indoors or outside, parking, load-in, travel" expanded={aboutOpen} onClick={() => setAboutOpen(!aboutOpen)} data-about-toggle />
          {aboutOpen ? (
            <div className="nsp-about">
              <div className="nsp-item">
                <div className="nsp-row nsp-row-plain nsp-seg-row">
                  <span className="nsp-rowtxt"><span className="nsp-name">Indoors or outside</span><span className="nsp-sub">Sets whether a rain backup is on your list</span></span>
                  <div className="nsp-seg" role="group" aria-label="Indoors or outside">
                    {[['indoor', 'Indoors'], ['outdoor', 'Outside'], ['both', 'Both']].map(([v, label]) => (
                      <button key={v} type="button" className="nsp-segkey" data-indoor-outdoor={v} aria-pressed={indoorOutdoor === v} onClick={() => onIndoorOutdoor(v)}>{label}</button>
                    ))}
                  </div>
                </div>
                {guess ? (
                  <div className="nsp-guess" data-outdoors-guess>
                    <span className="nsp-sub">Looks like it’s outside — {guess.because}.</span>
                    <button type="button" className="nsp-mini" onClick={onGuess}>Yes, outside</button>
                  </div>
                ) : null}
              </div>
              <button type="button" className="nsp-row" role="switch" aria-checked={destination.on} data-space-destination onClick={onDestination}>
                <span className="nsp-rowtxt"><span className="nsp-name">Destination event</span><span className="nsp-sub">Guests traveling to a lodging and venue</span></span>
                <span className="nsp-state" data-state={destination.on ? 'set' : 'off'}>{destination.on ? 'Yes' : 'No'}</span>
              </button>
              {noteRows.map((r) => {
                const isOpenRow = r.state !== 'handled';
                return (
                  <div key={r.key} className="nsp-item" data-place-row={r.key}>
                    <Row name={r.label} sub={r.detail} state={isOpenRow ? 'open' : 'set'} stateLabel={isOpenRow ? 'Open' : 'Set'}
                      onClick={() => onRow(r)} expanded={openKey === r.key} aria-label={'Add note for ' + r.label} />
                    {openKey === r.key ? renderEditor(r) : null}
                  </div>
                );
              })}
            </div>
          ) : null}
        </div>
      </section>
    </div>
  );
}
