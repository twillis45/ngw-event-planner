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
import { rowVoice } from '@app/lib/sectionDirectory';
import PartPage, { PartRows, EngineBlock } from '@app/guestsKit/PartPage.jsx';
import { SPACE_PART, spaceHeadline } from '@app/lib/partPathsB';
import { helperRowWords, helperItemsLine, helperCountWords } from '@app/lib/helperResponsibility';
import { formatCurrency } from '@app/lib/currency';
import { moneyRange } from '@app/lib/moneyRange';
import { engineGo } from './partsEngine.js';
import { partPathFor, pathStatus } from './partPathFor.js';
import DoneCard, { neuIsOn } from './DoneCard.jsx';
import { spaceDoneCopy } from './partDone.js';
import { useState } from 'react';
import { BringDoor, BringList, BringItem, useBringBack } from './NeuSpaceBring.jsx';
import { SupplySwipe } from './SupplyRow.jsx';
import { NeuBxSpace, useBxWide } from './NeuBxB.jsx';

export const SPACE_TITLE = 'Space, seats & helpers';
const usd = (n) => formatCurrency(Math.round(Number(n) || 0));
export default function SpacePartPage({ event, capacity, engine, a, common, onBack = null, save = null, setInnerBack = null }) {
  const bx = useBxWide();
  // SS2 / SS4 (?neu=1): the list of what to bring, and one item of it. null is the page itself.
  const [bringView, setBringView] = useState(null);
  const neuBring = neuIsOn() && !bx;
  const spaceTitle = (rowVoice(event, 'space') || {}).label || SPACE_TITLE;
  useBringBack(setInnerBack, neuBring && bringView, spaceTitle, () => setBringView(bringView && bringView.item ? { list: true } : null));
  // The page's path, from the one builder the sidebar's status reads (partPathFor).
  const { s, path } = partPathFor('space', { event, capacity, engine, a });
  const bringOpen = (key) => () => a.openBring(key);
  // Each row of What to bring as the sheet's folded row says it: covered, who
  // brings it, our price range (labelled an estimate), or how many are left.
  const bringVal = (r) => (r.remaining === 0 ? (r.helper ? r.helper + ' brings ' + r.need : 'Covered')
    : (r.costLow || r.costHigh) ? moneyRange(r.costLow, r.costHigh, usd) + ' est.' : 'Still need ' + r.remaining);
  const hasBring = s.bring.total > 0 || s.bring.skipped.length > 0;
  const priced = s.bring.rows.some((r) => r.remaining > 0 && (r.costLow || r.costHigh));
  const helperWords = helperRowWords(s.helpers.people);
  const after = (<>
    <EngineBlock engine={engine} path={path} />
    {hasBring && neuBring && <BringDoor left={s.bring.left} allSkipped={!s.bring.total} onOpen={() => setBringView({ list: true })} />}
    {hasBring && !neuBring && <><h2 className="psh">What to bring</h2>
      <PartRows data="bring" rows={s.bring.rows.map((r) => ({
        key: 'bring-' + r.key, label: (r.verb ? r.verb + ' ' : '') + r.label, sub: 'Need ' + r.need + (r.have ? ' · you have ' + r.have : ''),
        val: bringVal(r), warn: r.remaining > 0 && !(r.costLow || r.costHigh), go: bringOpen(r.key),
        wrap: (row) => <SupplySwipe added={r.added} onSkip={() => a.supplySkips.skip(r.key, r.label)} onRemove={() => a.supplySkips.remove(r.key, r.label)}>{row}</SupplySwipe>,
      })).concat(s.bring.skipped.map((r) => ({
        key: 'bring-' + r.key, cls: 'supply-skipped', label: <><s>{r.label}</s> <span className="tag plan">skipped — tap to restore</span></>,
        go: () => a.supplySkips.restore(r.key, r.label),
      })))} />
      <p className="fine" data-bring-source>Sized for {a.guestCount ? a.guestCount + ' guests' : 'your guest count'}{priced ? '; prices are our estimate' : ''}. <button className="link" data-how onClick={a.space}>How we got this</button></p>
    </>}
    {s.borrowed.total > 0 && <PartRows data="borrowed" rows={[{ key: 'borrowed', label: 'Borrowed', sub: s.borrowed.stillToGo ? 'Still to go back: ' + s.borrowed.stillToGo : 'Everything borrowed is back', val: s.borrowed.back + ' of ' + s.borrowed.total + ' back', go: a.borrowed }]} />}
    <h2 className="psh">Who’s helping{s.helpers.total ? ' · ' + helperCountWords(s.helpers.people) + (helperWords.list ? ' · ' + helperWords.list : '') : ''}</h2>
    <PartRows data="helpers" rows={[
      // One row per PERSON; a person's status is said once, and a mixed person says where they stand.
      ...s.helpers.people.map((p) => ({ key: 'helper-' + p.id, label: p.name, sub: helperItemsLine(p),
        val: helperWords.row(p) || undefined, warn: p.open.length > 0, go: a.helpersSheet })),
      { key: 'add-helper', label: s.helpers.total ? 'Add a helper' : 'Add who’s helping', go: a.helpersSheet },
    ]} />
    <h2 className="psh">The place and the tables</h2>
    <PartRows data="links" rows={[
      { key: 'place', label: 'The place', sub: 'Checked on Venue', val: s.place.word, warn: s.place.word !== 'All set', go: a.venuePage },
      { key: 'dates', label: 'Dates', sub: a.dateLine || 'Not set yet', go: a.datePage },
      a.days ? { key: 'days', label: 'Your days', go: a.days } : null,
      s.tables ? { key: 'tables', label: 'Tables', sub: 'Set on Who sits where', val: s.tables.value, go: a.seatingPage } : null,
      a.rain ? { key: 'rain', label: 'If it rains', val: event.rainPlan ? 'Backup set' : 'No backup yet', warn: !event.rainPlan, go: a.rain } : null,
      a.decor ? { key: 'decor', label: 'Decor, cleanup and rentals', sub: 'On your shopping list', go: a.decor } : null,
    ]} />
    {!s.bring.total && !s.helpers.total && <p className="fine" data-space-empty>Nothing to set up or borrow for this one.</p>}
  </>);
  // SPACE HANDS OVER (?neu=1; canvas HO4; partDone.spaceDoneCopy).
  const spDone = neuIsOn() && pathStatus(path) === 'done' ? spaceDoneCopy({ helpers: a.helpers, borrowed: s.borrowed, lead: engine && (engine.lead || engine.planNext) }) : null;
  const head = spaceHeadline(s);
  const heroFig = head.text ? { figure: head.text } : null;
  // TWO PANES (?neu=1, 1100 and wider; canvas BX-space): the space and what to bring beside who is helping.
  if (bx && save) return <NeuBxSpace event={event} s={s} a={a} hero={heroFig} save={save} buffetFor={a.serviceStyle === 'buffet' && a.guestCount ? a.guestCount : null} spDone={spDone ? <DoneCard copy={spDone} part="space" onBack={onBack} /> : null} />;
  // SS2 / SS4: the page's own view in place of its hub: the list, or one item of it with the four ways to cover it.
  const item = neuBring && bringView && bringView.item ? s.bring.rows.find((r) => r.key === bringView.item) : null;
  const viewBody = !neuBring || !bringView ? null : item ? (
    <BringItem r={item}
      onHave={() => { const h = item.need; save && save({ patch: { capacityHave: { ...(event.capacityHave || {}), [item.key]: h }, capacityQty: { ...(event.capacityQty || {}), [item.key]: 0 }, capacityOwned: { ...(event.capacityOwned || {}), [item.key]: true } }, msg: item.label + ' fully covered — the plan stops pricing it.' }); setBringView({ list: true }); }}
      onHelper={a.helpersSheet} onRentals={() => a.openBring(item.key)} onList={a.decor || null}
      onSkip={() => { a.supplySkips.skip(item.key, item.label); setBringView({ list: true }); }} onRemove={() => { a.supplySkips.remove(item.key, item.label); setBringView({ list: true }); }} />
  ) : <BringList rows={s.bring.rows} skipped={s.bring.skipped} skips={a.supplySkips} guests={a.guestCount} type={event.type} onItem={(key) => setBringView({ item: key })} />;
  if (viewBody) {
    return (
      <PartPage {...common} part="space" sub={null} question={null} status={common && common.status}
        hero={item ? { label: 'What to bring · ' + item.label, figure: item.remaining ? 'Still need ' + item.remaining : 'Covered' } : { label: 'What to bring', figure: s.bring.left ? s.bring.left + ' still needed' : s.bring.total ? 'All covered' : 'all skipped' }}
        guide={null} hideEmptyPath actionOff heading="Your space, start to finish" path={{ steps: [], current: null, action: null }}
        after={viewBody} moreTitle={spaceTitle} more={[]} />
    );
  }
  return (
    <PartPage {...common} part="space" sub="What to bring, what’s borrowed and who’s helping" question={null}
      // No eyebrow and no guide sentence over What to bring (owner's iPad review,
      // 12/4/2026): the page read "What to bring / 3 still to get / Still to get:
      // … / What to bring". The figure stands alone; the list below names them.
      hero={heroFig}
      guide={spDone ? <DoneCard copy={spDone} part="space" onBack={onBack} /> : null}
      heading="Your space, start to finish" path={path}
      tap={{ place: a.venuePage, tables: a.seatingPage, bring: a.space, borrowed: a.borrowed, helpers: a.helpersSheet }}
      go={{ place: a.venuePage, tables: a.seatingPage, bring: () => path.action && a.openBring(path.action.key),
        borrowed: a.borrowed, helper: () => path.action && a.confirmHelpers(path.action.itemIds, path.action.name), ...engineGo(engine) }}
      after={after} moreTitle={spaceTitle}
      more={[
        [
          // 12/18/2026: opens the sheet with About the place already open (Indoors or outside is the first thing in it).
          { key: 'indoors', label: 'Indoors or outside', sub: 'Sets whether a rain backup is on your list', go: () => a.space('indoors') },
          { key: 'destination', label: 'Destination event', sub: 'Guests traveling to a lodging and venue', go: a.space },
        ],
        [
          a.hasHelpers ? { key: 'messages', label: 'Draft helper messages', go: a.helperMessages } : null,
          { key: 'everything', label: 'Everything on one page', go: a.space },
        ],
      ]} />
  );
}
