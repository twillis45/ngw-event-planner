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
  // Where the count came from (the sheet's own words), so the number is never bare.
  const basis = (() => { try { return tableCountBasis(event); } catch { return 'default'; } })();
  const n = s.tableCount;
  const countWhy = basis === 'host' ? 'Your number.'
    : basis === 'playbook' ? 'What ' + (a.occasion || 'an event') + ' this size usually needs.'
    : basis === 'headcount' ? 'A standard round or banquet table seats 8.'
    : 'A starting point, not a read of your room.';
  const tableBits = [
    n + plural(n, ' table', ' tables'),
    t.avgPerTable ? (t.avgPerTable === 1 ? 'one a table' : 'about ' + t.avgPerTable + ' a table') : null,
    t.seated > 0 ? (t.tablesEven ? 'tables are even' : 'tables are uneven') : null,
  ].filter(Boolean).join(' · ');
  const tableVal = (tb) => (tb.over ? 'Over by ' + (tb.count - tb.seats) : tb.seats != null ? (tb.open ? tb.count + ' of ' + tb.seats + ' · ' + tb.open + ' open' : 'Full') : tb.count + ' seated');
  // SIT-DOWN OR BUFFET (owner, 11/18/2026; its home is this page, coordinator
  // ruling 12/2/2026): a buffet needs a seat for everyone, not a place at a
  // table for everyone. The old Space sheet's sentence, word for word.
  const buffetFor = (() => {
    try { return serviceStyle(event) === 'buffet' ? guestCountFor(event).count || null : null; } catch { return null; }
  })();
  // THE TABLE SIZE, IN THE OLD SPACE SHEET'S LINE AND WORDS (12/28/2026; its home is here now). No per-table capacity is
  // stored: the standard table of 8 is the stated size until the host sets a count of their own. A buffet has no table line.
  const seatResult = (() => {
    try {
      const gc = guestCountFor(event).count;
      if (!gc || serviceStyle(event) === 'buffet') return null;
      const perTable = (basis === 'headcount' || basis === 'default') ? 'tables of 8' : 'about ' + Math.ceil(gc / n) + ' a table';
      return gc + plural(gc, ' guest', ' guests') + ' · ' + perTable + ' · ' + n + plural(n, ' table', ' tables') + ' · ' + (basis === 'host' ? 'your number' : 'our estimate');
    } catch { return null; }
  })();
  const after = (<>
    <EngineBlock engine={engine} path={path} />
    {buffetFor && <p className="fine" data-seat-check data-service-style="buffet">Buffet — a seat for each of {buffetFor} guests, not all at a table: chairs, the couch, a folding table. The food goes on the buffet.</p>}
    {sp.dietChips && sp.dietChips.length > 0 && <p className="fine" data-seat-diets>{sp.dietChips.join(' · ')}</p>}
    {sp.accessibleSeats && sp.accessibleSeats.length > 0 && <p className="fine" data-seat-access>Seat with easy access: {sp.accessibleSeats.join(', ')} — asked for a step-free spot.</p>}
    {neuIsOn() ? <NeuSeats sp={sp} n={n} a={a} countWhy={countWhy} result={seatResult} basis={basis} confirmed={s.confirmed} /> : (<>
    <h2 className="psh">Tables</h2>
    <div className="grp" data-seat-tables><div className="stepper">
      <span className="num" aria-live="polite" data-table-count>{n}</span>
      <span className="btns">
        <button aria-label="One table fewer" {...whyOff('why-tables-fewer', n <= 1, 'One table is the fewest.')} onClick={() => a.stepTables(-1)}>−</button>
        <button aria-label="One table more" onClick={() => a.stepTables(+1)}>+</button>
      </span>
    </div><WhyOff id="why-tables-fewer" off={n <= 1}>One table is the fewest.</WhyOff></div>
    {seatResult && <p className="fine" data-seat-result aria-live="polite">{seatResult}</p>}
    {/* Our estimate, kept as hers in one tap (owner notes, 12/5/2026, D4): the
        Tables step finishes on her number, and − / + was the only way to it. */}
    <p className="fine" data-table-basis>{countWhy}{basis !== 'host' && <> <button className="link" data-use-tables onClick={a.keepTables}>Use {n}</button></>}</p>
    {s.confirmed > 0 && <>
      {s.unseated > 0 && <PartRows data="tray" rows={[{ key: 'tray', label: 'Still need a seat', sub: (sp.unassigned || []).slice(0, 4).map((g) => g.name).join(', ') + ((sp.unassigned || []).length > 4 ? ' and ' + ((sp.unassigned || []).length - 4) + ' more' : ''), val: String(s.unseated), warn: true, go: a.seating }]} />}
      <PartRows data="tables" rows={(sp.tables || []).map((tb) => ({
        key: 'table-' + tb.number, label: tb.label, sub: [tb.typeLabel, tb.guests.slice(0, 3).map((g) => g.name).join(', ')].filter(Boolean).join(' · '),
        val: tableVal(tb), warn: !!tb.over, go: a.seating,
      }))} />
    </>}
    </>)}
    {!s.confirmed && <p className="fine" data-seat-empty>{empty.sub}</p>}
  </>);
  // SEATING HANDS OVER (?neu=1; canvas HO5; partDone.seatingDoneCopy): only when
  // every confirmed guest is seated.
  const seDone = neuIsOn() && s.confirmed > 0 && s.unseated === 0 && pathStatus(path) === 'done' ? seatingDoneCopy({ tables: sp.tables, seated: s.seated, lead: engine && (engine.lead || engine.planNext) }) : null;
  // TWO PANES (?neu=1, 1100 and wider; canvas BX-seats): the seating list beside the floor plan, one chosen name shared by both.
  if (bx && save) return <NeuBxSeats event={event} sp={sp} s={s} n={n} a={a} countWhy={countWhy} result={seatResult} basis={basis} save={save} empty={empty} done={seDone ? <DoneCard copy={seDone} part="seating" onBack={onBack} /> : null} />;
  return (
    <PartPage {...common} part="seating" sub="" question={null}
      hero={s.confirmed ? { label: 'Seated so far', figure: s.seated + ' of ' + s.confirmed } : { label: empty.label, figure: empty.figure }}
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
