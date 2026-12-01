// ─── SPACE, SEATS & HELPERS, AS A PART PAGE (Wave 2 group B; spec frozen
// 11/30/2026, §4 B2) ─────────────────────────────────────────────────────────
// Behind ?parts=new. What to bring → borrowed back → helpers confirmed, with
// the place and the tables on the path as links to their owners (spec §7: Venue
// owns the place checks, Who sits where owns the tables; this page never
// writes either). One button for the lit step (lib/partPathsB SPACE_PART).
//
// The rows hold the sheet's summary; each opens the sheet's own section one
// tap down (`legacy`), whose Back returns here: a What to bring row opens
// already unfolded on that item, Borrowed opens on its list. The confirm on a
// helper is the one write the page makes itself, the sheet's own chip.
// test/partFeatureMap.json maps each of the sheet's features.
import PartPage, { PartRows, EngineBlock } from '@app/guestsKit/PartPage.jsx';
import { partPath } from '@app/lib/partPath';
import { SPACE_PART, spacePathState } from '@app/lib/partPathsB';
import { formatCurrency } from '@app/lib/currency';
import { led, engineGo } from './partsEngine.js';

export const SPACE_TITLE = 'Space, seats & helpers';
const usd = (n) => formatCurrency(Math.round(Number(n) || 0));
// "Still to get: chairs, coolers and 3 more." Names, never a bare count.
const stillLine = (rows) => {
  const open = rows.filter((r) => r.remaining > 0).map((r) => r.label.toLowerCase());
  const head = open.slice(0, 3);
  const more = open.length - head.length;
  return 'Still to get: ' + (more > 0 ? head.join(', ') + ' and ' + more + ' more' : head.length > 1 ? head.slice(0, -1).join(', ') + ' and ' + head[head.length - 1] : head[0]) + '.';
};

export default function SpacePartPage({ event, capacity, engine, a, common }) {
  const s = spacePathState(event, { capacity, helpers: a.helpers, seating: a.seatingPlan, guests: a.guestCount, style: a.serviceStyle });
  const path = partPath(SPACE_PART, s, led(engine));
  const bringOpen = (key) => () => a.openBring(key);
  // Each row of What to bring as the sheet's folded row says it: covered, who
  // brings it, our price range (labelled an estimate), or how many are left.
  const bringVal = (r) => (r.remaining === 0 ? (r.helper ? r.helper + ' brings ' + r.need : 'Covered')
    : (r.costLow || r.costHigh) ? usd(r.costLow) + '–' + usd(r.costHigh) + ' est.' : 'Still need ' + r.remaining);
  const priced = s.bring.rows.some((r) => r.remaining > 0 && (r.costLow || r.costHigh));
  const helperVal = (h) => (h.status === 'handled' ? 'Brought it' : h.status === 'confirmed' ? 'Covered' : 'Not confirmed');
  const after = (<>
    <EngineBlock engine={engine} />
    {s.bring.total > 0 && <><h2 className="psh">What to bring</h2>
      <PartRows data="bring" rows={s.bring.rows.map((r) => ({
        key: 'bring-' + r.key, label: (r.verb ? r.verb + ' ' : '') + r.label, sub: 'Need ' + r.need + (r.have ? ' · you have ' + r.have : ''),
        val: bringVal(r), warn: r.remaining > 0 && !(r.costLow || r.costHigh), go: bringOpen(r.key),
      }))} />
      <p className="fine" data-bring-source>Sized for {a.guestCount ? a.guestCount + ' guests' : 'your guest count'}{priced ? '; prices are our estimate' : ''}. <button className="link" data-how onClick={a.space}>How we got this</button></p>
    </>}
    {s.borrowed.total > 0 && <PartRows data="borrowed" rows={[{ key: 'borrowed', label: 'Borrowed', sub: s.borrowed.stillToGo ? 'Still to go back: ' + s.borrowed.stillToGo : 'Everything borrowed is back', val: s.borrowed.back + ' of ' + s.borrowed.total + ' back', go: a.borrowed }]} />}
    <h2 className="psh">Who’s helping{s.helpers.total ? ' · ' + s.helpers.total : ''}</h2>
    <PartRows data="helpers" rows={[
      ...(a.helpers || []).map((h, i) => ({ key: 'helper-' + i, label: h.label, sub: h.helperName, val: helperVal(h), warn: !(h.status === 'handled' || h.status === 'confirmed'), go: a.helpersSheet })),
      { key: 'add-helper', label: s.helpers.total ? 'Add a helper' : 'Add who’s helping', go: a.helpersSheet },
    ]} />
    <h2 className="psh">The place and the tables</h2>
    <PartRows data="links" rows={[
      { key: 'place', label: 'The place', sub: 'Checked on Venue', val: s.place.missing ? s.place.missing + ' to check' : 'All set', warn: s.place.missing > 0, go: a.venuePage },
      { key: 'dates', label: 'Dates', sub: a.dateLine || 'Not set yet', go: a.datePage },
      a.days ? { key: 'days', label: 'Your days', go: a.days } : null,
      s.tables ? { key: 'tables', label: 'Tables', sub: 'Set on Who sits where', val: s.tables.value, go: a.seatingPage } : null,
      a.rain ? { key: 'rain', label: 'If it rains', val: event.rainPlan ? 'Backup set' : 'No backup yet', warn: !event.rainPlan, go: a.rain } : null,
      a.decor ? { key: 'decor', label: 'Decor, cleanup and rentals', sub: 'On your shopping list', go: a.decor } : null,
    ]} />
    {!s.bring.total && !s.helpers.total && <p className="fine" data-space-empty>Nothing to set up or borrow for this one.</p>}
  </>);
  const left = s.bring.left;
  return (
    <PartPage {...common} part="space" sub="What to bring, what’s borrowed and who’s helping" question={null}
      hero={s.bring.total ? { label: 'What to bring', figure: left ? left + ' still to get' : 'All covered' }
        : s.helpers.total ? { label: 'Who’s helping', figure: s.helpers.confirmed + ' of ' + s.helpers.total + ' confirmed' } : null}
      guide={s.bring.total ? (left ? stillLine(s.bring.rows) : 'Everything on the list is covered.') : null}
      heading="Your space, start to finish" path={path}
      tap={{ place: a.venuePage, tables: a.seatingPage, bring: a.space, borrowed: a.borrowed, helpers: a.helpersSheet }}
      go={{ place: a.venuePage, tables: a.seatingPage, bring: () => path.action && a.openBring(path.action.key),
        borrowed: a.borrowed, helper: () => path.action && a.confirmHelper(path.action.itemId, path.action.name), ...engineGo(engine) }}
      after={after} moreTitle={SPACE_TITLE}
      more={[
        [
          { key: 'indoors', label: 'Indoors or outside', sub: 'Sets whether a rain backup is on your list', go: a.space },
          { key: 'destination', label: 'Destination event', sub: 'Guests traveling to a lodging and venue', go: a.space },
        ],
        [
          a.hasHelpers ? { key: 'messages', label: 'Draft helper messages', go: a.helperMessages } : null,
          { key: 'everything', label: 'Everything on one page', go: a.space },
        ],
      ]} />
  );
}
