// ─── WHO SITS WHERE, IN THE DEPTH LOOK (?neu=1 only; canvas family SE) ────────
// Round tables drawn as carved circles with a seat token around each (a guest's
// initials, the same token the Guests room draws), an empty ring for each open
// seat, the guests still without one as a tray of tokens, and the table count as
// − / + keys. Tap a name, then a table, to seat them; tap a seated name, then a
// table, to move them.
//
// Nothing is invented. Tables are a COUNT (event.tables) and only rsvp === 'Yes'
// guests seat (lib/seatingPlan). A table's seat count is drawn only where the app
// has one (a declared table type, the host's own number, or the room's seats per
// table: seatsForTable); a table with none shows the people on it and no rings.
// The writes are the shell's own (a.stepTables, a.keepTables, a.seatGuest,
// a.unseatGuest), the ones the sheet uses.
import { useState } from 'react';
import { whyOff, WhyOff } from './whyOff.jsx';
import { keepHouseholds, setKeepHouseholds } from './neuKeepHouseholds.js';
import { plusOneCount } from '@app/lib/plusOneCount';
import { Token, initials, tokLabel, firstOf } from './NeuGuests.jsx';
import { GuestsKey } from './GuestPanel.jsx';
import { useNameDrag } from './seatNameDrag.jsx';

const TRAY_SHOWN = 4;
const RING_MAX = 14;
const plural = (n, one, many) => (n === 1 ? one : many);

// A guest's tokens at a table: the guest, then one "+1" for each person riding their row.
const seatTokens = (g) => [{ key: String(g.id), g, ini: initials(g.name), label: firstOf(g.name) || 'Guest', plus: false }]
  .concat(Array.from({ length: Math.min(plusOneCount(g), 5) }, (_, k) => ({ key: g.id + '+' + k, g, ini: '+1', label: 'Plus one of ' + (g.name || 'a guest'), plus: true })));

function TableFigure({ tb, pick, onTap, onSeat, bind }) {
  const toks = tb.guests.flatMap(seatTokens);
  const seats = tb.seats != null ? Math.min(tb.seats, RING_MAX) : 0;
  const slots = Math.max(toks.length, seats);
  const word = pick ? 'Seat ' + (pick.name || 'them') + ' at ' + tb.label : tb.label + ', ' + tb.count + (tb.seats != null ? ' of ' + tb.seats : '') + ' seated';
  return (
    <div className={'neu-s-table' + (tb.over ? ' is-over' : '')} data-seat-table={tb.number} data-seat-drop={tb.number}>
      <div className="neu-s-ring" style={{ '--n': Math.max(slots, 1) }}>
        {Array.from({ length: slots }, (_, i) => {
          const t = toks[i];
          return (
            <span key={t ? t.key : 'open' + i} className={'neu-s-slot' + (t && pick && pick.id === t.g.id ? ' is-picked' : '')} {...(t ? bind(t.g) : {})} style={{ '--i': i, ...(t ? bind(t.g).style : {}) }}>
              {t ? <Token g={t.g} plus={t.plus} ini={t.ini} label={t.label} state={null} onOpen={() => onTap(t.g)} />
                : <i className="neu-s-open" data-seat-open aria-hidden="true" />}
            </span>
          );
        })}
        <button type="button" className={'neu-s-plate' + (pick ? ' is-ready' : '')} aria-label={word} aria-disabled={!pick || undefined} onClick={() => { if (pick) onSeat(tb); }}>
          <span className="neu-s-n">{tb.count}</span>
          <span className="neu-s-of">{tb.seats != null ? 'of ' + tb.seats : plural(tb.count, 'seated', 'seated')}</span>
        </button>
      </div>
      <p className="neu-s-name">{tb.label}</p>
    </div>
  );
}

// `pickId` and `setPickId` may be handed in so a neighbor (the two-pane floor plan, NeuBxB) shares the chosen name.
// SE6: the households switch, on unless she turns it off. Said only while someone still needs a seat.
function KeepHouseholds() {
  const [on, setOn] = useState(keepHouseholds);
  return (
    <div className="neu-s-keep" data-seat-keep>
      <span className="neu-s-keept"><span>Keep households together</span><small>Each group and each couple stay at one table</small></span>
      <button type="button" role="switch" aria-checked={on} aria-label="Keep households together" className="neu-s-sw" onClick={() => { setKeepHouseholds(!on); setOn(!on); }}><span className="neu-s-kn" aria-hidden="true" /></button>
    </div>
  );
}

export default function NeuSeats({ sp, n, a, countWhy, result = null, basis, confirmed, pickId: pickIn, setPickId: setPickIn }) {
  const [ownPick, setOwnPick] = useState(null);
  const pickId = pickIn !== undefined ? pickIn : ownPick;
  const setPickId = setPickIn || setOwnPick;
  const guests = sp.confirmed || [];
  const pick = pickId != null ? guests.find((g) => g.id === pickId) || null : null;
  const tables = sp.tables || [];
  const tray = sp.unassigned || [];
  const onTap = (g) => setPickId(pickId === g.id ? null : g.id);
  const onSeat = (tb) => {
    if (!pick) return;
    if (pick.table === tb.number) { setPickId(null); return; }
    a.seatGuest(pick.id, tb.number);
    setPickId(null);
  };
  // A name dragged onto a table seats through the same write a tap uses (a.seatGuest), so a full table refuses the same way.
  const { bind, ghost } = useNameDrag((g, num) => { if (g.table !== num) a.seatGuest(g.id, num); setPickId(null); });
  const open = (sp.totals && sp.totals.unassigned) || 0;
  const hint = pick
    ? (pick.name || 'They') + ' is chosen. Tap a table to ' + (pick.table ? 'move them there.' : 'seat them there.')
    : 'Drag a name onto a table, or tap a name, then a table.';
  return (
    <div className="neu-s" data-neu-seats>
      {ghost}
      <div className="neu-s-head" data-seat-tables>
        <div className="neu-s-headl">
          <h2 className="neu-s-h">Tables</h2>
          {result && <p className="neu-s-fine" data-seat-result aria-live="polite">{result}</p>}
          <p className="neu-s-fine" data-table-basis>{countWhy}{basis !== 'host' && <> <button type="button" className="neu-g-link" data-use-tables onClick={a.keepTables}>Use {n}</button></>}</p>
        </div>
        <div className="neu-s-count" role="group" aria-label="Number of tables">
          <button type="button" className="neu-s-nkey" aria-label="One table fewer" {...whyOff('why-tables-fewer', n <= 1, 'One table is the fewest.')} onClick={() => a.stepTables(-1)}>−</button>
          <span className="neu-s-cn" aria-live="polite" data-table-count>{n}</span>
          <button type="button" className="neu-s-nkey" aria-label="One table more" onClick={() => a.stepTables(+1)}>+</button>
        </div>
        <WhyOff id="why-tables-fewer" off={n <= 1}>One table is the fewest.</WhyOff>
      </div>
      <div className="neu-s-guestskey" data-seat-guests><GuestsKey filter="unseated" label={open > 0 ? 'Guests · ' + open + ' still need a seat' : 'Guests'} /></div>
      {confirmed > 0 && (<>
        <div className="neu-s-room" data-seat-room>
          {tables.map((tb) => <TableFigure key={tb.number} tb={tb} pick={pick} onTap={onTap} onSeat={onSeat} bind={bind} />)}
        </div>
        {open > 0 && (
          <div className="neu-s-tray" data-seat-tray>
            <p className="neu-s-traylab">Still need a seat · {open}</p>
            <div className="neu-s-toks">
              {tray.slice(0, TRAY_SHOWN).map((g) => (
                <span key={g.id} className={'neu-s-pick' + (pickId === g.id ? ' is-picked' : '')} {...bind(g)}>
                  <Token g={g} ini={initials(g.name)} label={tokLabel(g.name)} state={null} onOpen={() => onTap(g)} />
                </span>
              ))}
              {tray.length > TRAY_SHOWN && (
                <button type="button" className="neu-g-tok is-plus neu-s-more" data-seat-more aria-label={'And ' + (tray.length - TRAY_SHOWN) + ' more, open the list'} onClick={a.seating}>
                  <span className="neu-g-disc" aria-hidden="true">+{tray.length - TRAY_SHOWN}</span>
                  <span className="neu-g-toklab">more</span>
                </button>
              )}
            </div>
          </div>
        )}
        {open > 0 && <KeepHouseholds />}
        <p className="neu-s-fine neu-s-hint" data-seat-hint aria-live="polite">{hint}</p>
        {pick && pick.table ? <button type="button" className="neu-g-wide" data-seat-unseat onClick={() => { a.unseatGuest(pick.id); setPickId(null); }}>Put {firstOf(pick.name) || 'them'} back in the tray</button> : null}
      </>)}
    </div>
  );
}
