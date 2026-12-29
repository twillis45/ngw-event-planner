// ─── WHO SITS WHERE, AS A PART PAGE (Wave 2 group B; spec frozen 11/30/2026,
// §4 B3) ─────────────────────────────────────────────────────────────────────
// Behind ?parts=new. Tables → seated → easy access and diets placed (lib/
// partPathsB SEATING_PART), with one button: "Spread everyone across tables"
// while nobody is seated, otherwise "Seat N more", which opens the tray.
//
// This page owns the table count (spec §7): its − / + is the shell's own
// stepTableCount, which un-seats anyone on a table that goes away. Picking a
// seat, dragging, the floor plan, the door, the honoree, table types, seats
// and names stay on the sheet, one tap down (`legacy`), whose Back returns
// here. test/partFeatureMap.json maps each of them.
import PartPage, { PartRows, EngineBlock } from '@app/guestsKit/PartPage.jsx';
import { SEATING_PART } from '@app/lib/partPathsB';
import { tableCountBasis, SEATS_PER_TABLE_DEFAULT } from '@app/lib/seatingPlan';
import { seatingEmptyHeadline } from '@app/lib/sectionHeadlines';
import { engineGo } from './partsEngine.js';
import { whyOff, WhyOff } from './whyOff.jsx';
import { partPathFor, pathStatus } from './partPathFor.js';
import DoneCard, { neuIsOn } from './DoneCard.jsx';
import NeuSeats from './NeuSeats.jsx';
import { seatingDoneCopy } from './partDone.js';
import { NeuBxSeats, useBxWide } from './NeuBxB.jsx';
import { serviceStyle } from '@app/lib/serviceStyle';
import { guestCountFor } from '@app/lib/guestCountFor';

export const SEATING_TITLE = 'Who sits where';
const plural = (n, one, many) => (n === 1 ? one : many);

export default function SeatingPartPage({ event, engine, a, common, onBack = null, save = null }) {
  const bx = useBxWide();
  // The page's path, from the one builder the sidebar's status reads (partPathFor).
  const { s, sp, path } = partPathFor('seating', { event, engine, a });
  // Before anyone says yes, the sheet's own empty headline (lib/sectionHeadlines, one source).
  const empty = seatingEmptyHeadline();
  const t = sp.totals || {};
  // (#85) The page seats everyone who has not said no: the seats view hands NeuSeats and the floor plan
  // that roster under the names they read. The plan itself keeps `confirmed` for yes replies.
  const open = Math.max(0, s.toSeat - s.placed);
  const seats = { ...sp, confirmed: sp.seatable || [], unassigned: sp.toSeat || [], totals: { ...t, unassigned: open } };
  // Where the count came from (the sheet's own words), so the number is never bare.
  const basis = (() => { try { return tableCountBasis(event); } catch { return 'default'; } })();
  const n = s.tableCount;
  const countWhy = basis === 'host' ? 'Your number.'
    : basis === 'playbook' ? 'What ' + (a.occasion || 'an event') + ' this size usually needs.'
    : basis === 'headcount' ? 'A standard round or banquet table seats 8.'
    : 'A starting point, not a read of your room.';
  const avg = s.toSeat ? Math.round(s.toSeat / n) : null;
  const tableBits = [
    n + plural(n, ' table', ' tables'),
    avg ? (avg === 1 ? 'one a table' : 'about ' + avg + ' a table') : null,
    s.placed > 0 ? (t.tablesEven ? 'tables are even' : 'tables are uneven') : null,
  ].filter(Boolean).join(' · ');
  const tableVal = (tb) => (tb.over ? 'Over by ' + (tb.count - tb.seats) : tb.seats != null ? (tb.open ? tb.count + ' of ' + tb.seats + ' · ' + tb.open + ' open' : 'Full') : tb.count + ' seated');
  // SIT-DOWN OR BUFFET (owner, 11/18/2026; its home is this page, coordinator
  // ruling 12/2/2026): a buffet needs a seat for everyone, not a place at a
  // table for everyone. The old Space sheet's sentence, word for word.
  const buffetFor = (() => {
    try { return serviceStyle(event) === 'buffet' ? guestCountFor(event).count || null : null; } catch { return null; }
  })();
  const after = (<>
    <EngineBlock engine={engine} path={path} />
    {buffetFor && <p className="fine" data-seat-check data-service-style="buffet">Buffet — a seat for each of {buffetFor} guests, not all at a table: chairs, the couch, a folding table. The food goes on the buffet.</p>}
    {sp.dietChips && sp.dietChips.length > 0 && <p className="fine" data-seat-diets>{sp.dietChips.join(' · ')}</p>}
    {sp.accessibleSeats && sp.accessibleSeats.length > 0 && <p className="fine" data-seat-access>Seat with easy access: {sp.accessibleSeats.join(', ')} — asked for a step-free spot.</p>}
    {neuIsOn() ? <NeuSeats sp={seats} n={n} a={a} countWhy={countWhy} basis={basis} confirmed={s.toSeat} /> : (<>
    <h2 className="psh">Tables</h2>
    <div className="grp" data-seat-tables><div className="stepper">
      <span className="num" aria-live="polite" data-table-count>{n}</span>
      <span className="btns">
        <button aria-label="One table fewer" {...whyOff('why-tables-fewer', n <= 1, 'One table is the fewest.')} onClick={() => a.stepTables(-1)}>−</button>
        <button aria-label="One table more" onClick={() => a.stepTables(+1)}>+</button>
      </span>
    </div><WhyOff id="why-tables-fewer" off={n <= 1}>One table is the fewest.</WhyOff></div>
    {/* Our estimate, kept as hers in one tap (owner notes, 12/5/2026, D4): the
        Tables step finishes on her number, and − / + was the only way to it. */}
    <p className="fine" data-table-basis>{countWhy}{basis !== 'host' && <> <button className="link" data-use-tables onClick={a.keepTables}>Use {n}</button></>}</p>
    {s.toSeat > 0 && <>
      {open > 0 && <PartRows data="tray" rows={[{ key: 'tray', label: 'Still need a seat', sub: seats.unassigned.slice(0, 4).map((g) => g.name).join(', ') + (seats.unassigned.length > 4 ? ' and ' + (seats.unassigned.length - 4) + ' more' : ''), val: String(open), warn: true, go: a.seating }]} />}
      <PartRows data="tables" rows={(sp.tables || []).map((tb) => ({
        key: 'table-' + tb.number, label: tb.label, sub: [tb.typeLabel, tb.guests.slice(0, 3).map((g) => g.name).join(', ')].filter(Boolean).join(' · '),
        val: tableVal(tb), warn: !!tb.over, go: a.seating,
      }))} />
    </>}
    </>)}
    {!s.toSeat && <p className="fine" data-seat-empty>{empty.sub}</p>}
  </>);
  // SEATING HANDS OVER (?neu=1; canvas HO5; partDone.seatingDoneCopy): only when
  // everyone who has not said no is seated; with a reply open, "for now".
  const seDone = neuIsOn() && s.toSeat > 0 && s.placed >= s.toSeat && pathStatus(path) === 'done' ? seatingDoneCopy({ tables: sp.tables, seated: s.placed, forNow: s.awaiting > 0, lead: engine && (engine.lead || engine.planNext) }) : null;
  // TWO PANES (?neu=1, 1100 and wider; canvas BX-seats): the seating list beside the floor plan, one chosen name shared by both.
  if (bx && save) return <NeuBxSeats event={event} sp={seats} s={s} n={n} a={a} countWhy={countWhy} basis={basis} save={save} empty={empty} done={seDone ? <DoneCard copy={seDone} part="seating" onBack={onBack} /> : null} />;
  return (
    <PartPage {...common} part="seating" sub="" question={null}
      hero={s.toSeat ? { label: 'Seated so far', figure: s.placed + ' of ' + s.toSeat } : { label: empty.label, figure: empty.figure }}
      guide={seDone ? <DoneCard copy={seDone} part="seating" onBack={onBack} /> : tableBits + '.'}
      heading="Your seating, start to finish" path={path}
      tap={{ tables: a.seating, seated: a.seating, needs: a.seating }}
      go={{ spread: a.spread, seat: a.seating, tables: () => { const el = document.querySelector('[data-parts-kit="seating"] [data-seat-tables] button[aria-label="One table more"]'); if (el) el.focus(); }, ...engineGo(engine) }}
      after={after} moreTitle={SEATING_TITLE}
      more={[neuIsOn() ? [
        // canvas SE5 (?neu=1): the board's four rows in its order, each with the line it says. The count's source and the buffet
        // line are the page's own words (countWhy, buffetFor), said where the host looks for them.
        { key: 'floor', label: 'The floor plan', sub: 'pucks, the door, the honoree', go: a.floorPlan },
        // The depth look's spread keeps households together and places every row (SE6), so it is offered whenever someone still needs a seat.
        (s.canSpread || (sp.unassigned || []).length > 0) ? { key: 'spread', label: 'Spread everyone across tables evenly', sub: 'households stay together', go: a.spread } : null,
        { key: 'basis', label: 'Where the table count came from',
          sub: basis === 'host' ? 'your number' : basis === 'playbook' ? 'what ' + (a.occasion || 'an event') + ' this size usually needs'
            : basis === 'headcount' ? 'seats ' + SEATS_PER_TABLE_DEFAULT + ' a table, your ' + (a.guestCount || 'guest list')
            : 'a starting point, not a read of your room',
          go: () => { const el = document.querySelector('[data-parts-kit="seating"] [data-table-basis]'); if (el && el.scrollIntoView) el.scrollIntoView({ block: 'center' }); } },
        { key: 'buffet', label: 'A buffet?', sub: 'a seat for each guest, not a place at a table', go: a.calls },
      ] : [
        { key: 'list', label: 'Seat people, table by table', sub: 'Tap a name, then a table, or drag', go: a.seating },
        { key: 'floor', label: 'The floor plan', sub: 'Move the tables, mark the door and the honoree', go: a.floorPlan },
        s.canSpread ? { key: 'spread', label: 'Spread everyone across tables', sub: 'Balances the room evenly; it won’t keep groups together', go: a.spread } : null,
      ]]} />
  );
}
