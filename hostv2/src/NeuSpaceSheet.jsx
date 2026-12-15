// ─── SPACE, SEATS & HELPERS: THE SHEET, REBUILT (owner, 12/15/2026: "i believe this is a reskin") ─────────────────────────────
// The old sheet was a stack of the app's loose lines with depth painted on: a hero, a bold sentence that repeated the rows under
// it, prose used as row labels, pills that decorated, a seating sentence with two bare keys. This is the canvas's structure
// (SS1 / BX-space-D, docs/audits/2026-12-15_SPACE_REBUILD.md) in the app's grammar. Four properties, from the leaders:
//   1. ONE status is the hero and it names the one next action (the place checks: "2 of 4 set", "Next: Parking & access").
//   2. Every open item is one row: the WHOLE row is the door, with its state (Set / Open) and a short name, never a sentence.
//   3. Seating is a result with a stepper: "25 guests · tables of 8 · 4 tables", the math visible, not a paragraph.
//   4. Helpers are people with a job each and the confirm is on the row; the empty state says what to do.
// It renders and calls back: every write (patchEvent, the place editors, the helper add, confirm) is the shell's own and is
// passed in. No data logic lives here. It serves both looks (tokens only; the depth look draws the plates over the same markup).
import { useState } from 'react';
import { Glyph } from './glyphs';
import { Eyebrow, BigValue, GuideLine } from './parity/askKit';
import './space-sheet.css';

const Chev = () => <Glyph name="chevron" size={12} className="fstat-chev" />;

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

export default function NeuSpaceSheet({
  place, renderEditor, openKey, onRow, onRain,
  indoorOutdoor, onIndoorOutdoor, guess, onGuess,
  destination, onDestination,
  dates, onDates, spanWhy, days, onDays, decor, onDecor,
  seat, bring, borrowed, helpers,
}) {
  const [addOpen, setAddOpen] = useState(null); // null = follows "no helpers yet"; a click decides it
  const rows = place.rows;
  const done = rows.filter((r) => r.state === 'handled').length;
  const open = rows.filter((r) => r.state !== 'handled');
  const next = open[0] || null;
  const doorOf = (r) => (r.key === 'rain' ? onRain : () => onRow(r));
  const hasHelpers = helpers.rows.length > 0;
  const formOpen = addOpen === null ? !hasHelpers : addOpen;
  return (
    <>
      <div className="panel nsp-hero" data-space-hero data-space-sheet>
        <Eyebrow>The place</Eyebrow>
        <BigValue style={{ fontVariantNumeric: 'tabular-nums' }}>{rows.length ? `${done} of ${rows.length} set` : 'Not started'}</BigValue>
        {!rows.length ? <GuideLine>Name the place and the arrival, parking, and rain checks follow.</GuideLine>
          : next ? <GuideLine>Still open: {open.map((r) => r.label.toLowerCase()).join(', ')}.</GuideLine>
            : <GuideLine>Every place check is settled.</GuideLine>}
        {next ? (
          <button type="button" className="nsp-next" data-space-next onClick={doorOf(next)}>
            <span className="nsp-next-t">Next: {next.label}</span>
            <Chev />
          </button>
        ) : null}
      </div>

      {rows.length ? (
        <section className="panel nsp-group" aria-label="The place" data-space-place>
          {rows.map((r) => {
            const isOpenRow = r.state !== 'handled';
            return (
              <div key={r.key} className="nsp-item" data-place-row={r.key}>
                {r.door ? (
                  <Row name={r.label} sub={r.detail} state={isOpenRow ? 'open' : 'set'} stateLabel={isOpenRow ? 'Open' : 'Set'}
                    onClick={doorOf(r)} expanded={r.key === 'rain' ? undefined : openKey === r.key} aria-label={r.key === 'rain' ? 'Open ' + r.label : 'Add note for ' + r.label} />
                ) : (
                  <div className="nsp-row nsp-row-plain">
                    <span className="nsp-rowtxt"><span className="nsp-name">{r.label}</span>{r.detail ? <span className="nsp-sub">{r.detail}</span> : null}</span>
                    <span className="nsp-state" data-state={isOpenRow ? 'open' : 'set'}>{isOpenRow ? 'Open' : 'Set'}</span>
                  </div>
                )}
                {openKey === r.key ? renderEditor(r) : null}
              </div>
            );
          })}
        </section>
      ) : null}

      <section className="panel nsp-group" aria-label="The setup">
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
        <div className="nsp-item">
          <Row name="Dates" sub={dates.label} state={dates.set ? 'set' : 'open'} stateLabel={dates.set ? 'Set' : 'Open'} onClick={onDates}
            data-space-dates aria-label={dates.set ? 'Change the dates in Date & time' : 'Set the dates in Date & time'} />
          {spanWhy ? <p className="nsp-sub nsp-why">{spanWhy}</p> : null}
        </div>
        {days ? <Row name="Your days" sub={days.sub} state="open" stateLabel="Open" onClick={onDays} data-space-days /> : null}
        {decor ? <Row name="Decor, cleanup and rentals" sub="On your shopping list" onClick={onDecor} data-decor-link /> : null}
      </section>

      {seat ? (
        <section className="panel nsp-group" data-seat-check data-service-style={seat.buffet ? 'buffet' : undefined} aria-label="Seating">
          <h3 className="shelf-label nsp-h">Seating</h3>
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
        </section>
      ) : null}

      {bring}
      {borrowed}

      <section className="panel nsp-group" aria-label="Who’s helping" data-space-helpers>
        <h3 className="shelf-label nsp-h">Who’s helping{hasHelpers ? ` · ${helpers.rows.length}` : ''}</h3>
        {hasHelpers ? helpers.rows.map((h, i) => {
          const st = h.status;
          const short = st === 'handled' ? 'Brought it' : st === 'confirmed' ? 'Covered' : 'Not confirmed';
          const ok = st === 'handled' || st === 'confirmed';
          return st === 'handled' ? (
            <div key={i} className="nsp-row nsp-row-plain" data-helper-row>
              <span className="nsp-rowtxt"><span className="nsp-name">{h.helperName}</span><span className="nsp-sub">{h.label}</span></span>
              <span className="nsp-state" data-state="set">{short}</span>
            </div>
          ) : (
            <button key={i} type="button" className="nsp-row helper-confirm" data-helper-row onClick={() => helpers.onConfirm(h)}
              aria-label={st === 'confirmed' ? `${h.helperName} confirmed ${h.label}. Mark not confirmed.` : `Mark that ${h.helperName} confirmed ${h.label}`}>
              <span className="nsp-rowtxt"><span className="nsp-name">{h.helperName}</span><span className="nsp-sub">{h.label}</span></span>
              <span className="nsp-state" data-state={ok ? 'set' : 'open'}>{short}</span>
            </button>
          );
        }) : (
          <p className="nsp-empty" data-helpers-empty>No one’s helping yet. Add a name and the job; it lands on your checklist with their name.</p>
        )}
        <Row name={hasHelpers ? 'Add a helper' : 'Add who’s helping'} sub="A name and the job" expanded={formOpen} onClick={() => setAddOpen(!formOpen)} data-helper-add />
        {formOpen ? (
          <div className="nsp-form" data-helper-form>
            <label className="nsp-field"><span className="nsp-sub">Who</span>
              <input className="field" placeholder="Aunt Rose" value={helpers.form.name} aria-label="Helper name" onChange={(e) => helpers.form.setName(e.target.value)} /></label>
            <label className="nsp-field"><span className="nsp-sub">What they’ve got</span>
              <input className="field" placeholder="Runs the welcome table" value={helpers.form.job} aria-label="What this helper is covering" onChange={(e) => helpers.form.setJob(e.target.value)} /></label>
            <button type="button" className="nsp-mini nsp-add" onClick={helpers.onAdd}>Add this helper</button>
          </div>
        ) : null}
        {hasHelpers ? <Row name="Draft helper messages" sub="Each one their part, in your words" onClick={helpers.onDraft} /> : null}
      </section>
    </>
  );
}
