// ─── GEAR (owner 12/28/2026: HELPERS.md step 2, GEAR.md, WHO-GOT-IT.md items 6-7), built like Guests and Helpers ────────────
// How many items are covered, what is still to get, what someone is bringing, what was borrowed. Tap an item for who's got it and the
// other ways to cover it; a borrowed thing for who it is from and whether it is back.
// NOTHING HERE OWNS A FACT. The rows and their groups are lib/gear (lib/bringRows' one formula); borrowed is lib/borrowedList; every
// write is the shell's own patch (capacityHave / capacityQty / capacityOwned / capacityHelpers / borrowed / gameLineup) or its one
// confirm writer. The place moved to Venue (About the place); tables stay with Who sits where, one row links there.
// Layout: phone is a list, then a sheet with Done and arrows. From 601 wide, two panes (the Helpers screen's classes).
import { useEffect, useState } from 'react';
import Sheet from '@app/guestsKit/Sheet.jsx';
import { useLayout, typingIn } from '@app/guestsKit/layout.js';
import { formatCurrency } from '@app/lib/currency';
import { moneyRange } from '@app/lib/moneyRange';
import { gearGroups } from '@app/lib/gear';
import { borrowedList, markReturned, addBorrowed } from '@app/lib/borrowedList';
import { helperReach } from '@app/lib/helperJob';
import { supplyRetailLinks } from '@app/lib/playbooks';
import { addGame, removeGame, isGameLibrary, GAME_NAME_MAX } from '@app/lib/gameLineup';
import { venueFor } from '@app/lib/venueFor';
import BringerPicker from './BringerPicker';
import { whoProps } from './WhoPicker.jsx';
import ContactLink from './ContactLink.jsx';
import SiblingNav from './SiblingNav.jsx';
import useSiblingNav from './useSiblingNav.js';
import { Glyph } from './glyphs.jsx';
import { BxPair, BxPane } from './NeuBx.jsx';
import { ringGradient } from './NeuGuestsPair.jsx';
import { partPathFor, pathStatus } from './partPathFor.js';
import DoneCard, { neuIsOn } from './DoneCard.jsx';
import { helperWord } from '@app/lib/helperResponsibility';
import { tableCountBasis } from '@app/lib/seatingPlan';
import { rowStatus } from '@app/lib/rowStatus';
import { spaceDoneCopy } from './partDone.js';
import { SupplySwipe, SupplySkipKey, SkippedSupply } from './SupplyRow.jsx';
import { swipeHint } from './rowSwipe';
import { nameGearPatch } from '@app/lib/whoBrings';
import './helpers.css';

export const SPACE_TITLE = 'Gear';
const usd = (n) => formatCurrency(Math.round(Number(n) || 0));
const cap = (t) => { const x = String(t || ''); return x ? x[0].toUpperCase() + x.slice(1) : x; };
// The engine's "Have the" is written to stand before a name; Gear prints the verb on its own, so that one is left out.
const verbAlone = (v) => (v === 'Have the' ? '' : cap(v));
const firstOf = (name) => String(name || '').trim().split(/\s+/)[0] || 'They';
const est = (r) => ((r.costLow || r.costHigh) ? moneyRange(r.costLow, r.costHigh, usd) + ' est.' : 'No price');

function Row({ id, selected, label, sub, val, status, onOpen, swipe: { className, under, ...swipe } = {} }) {
  return (
    <button type="button" {...swipe} className={'row gk-go hp-row' + (className ? ' ' + className : '')} data-gear={id} aria-current={selected ? 'true' : undefined} onClick={onOpen}>
      {under}
      <span className="nm">{label}{sub ? <small>{sub}</small> : null}</span>
      {val ? <span className="val" data-status={status}>{val}</span> : null}
    </button>
  );
}

function Group({ id, label, items, selectedId, onOpen, bring, skips }) {
  if (!items.length) return null;
  return (<>
    <h3 className="lbl" data-gear-group={id}>{label}</h3>
    <div className="grp" data-gear-list={id} data-space-bring={bring ? '' : undefined}>
      {items.map((x) => {
        const row = (swipe) => <Row key={x.id} id={x.id} selected={x.id === selectedId} label={x.label} sub={x.sub} val={x.val} status={x.status} onOpen={() => onOpen(x.id)} swipe={swipe} />;
        // a thing to bring swipes to Skip; a borrowed thing does not
        return x.r && skips ? <SupplySwipe key={x.id} added={x.r.added} onSkip={() => skips.skip(x.r.key, x.label)} onRemove={() => skips.remove(x.r.key, x.label)}>{row}</SupplySwipe> : row();
      })}
    </div>
  </>);
}

function Tile({ n, label, light, stat }) {
  return (
    <div className="hp-stat neu-gp-stat" data-gear-stat={stat}>
      <span className="neu-gp-statn"><i className={'neu-light ' + light} aria-hidden="true" /><b>{n}</b></span>
      <span className="neu-gp-statl">{label}</span>
    </div>
  );
}

function Counts({ g, wide }) {
  const tiles = (
    <div className="hp-stats neu-gp-stats">
      <Tile stat="toget" n={g.toGet.length} label="Still to get" light={g.toGet.length ? 'is-now' : 'is-open'} />
      <Tile stat="brought" n={g.brought.length} label="Being brought" light="is-open" />
    </div>
  );
  const n = g.covered.length;
  // the ring is the depth look's two-pane head; every other look and width heads with the large figure
  if (!wide || !neuIsOn()) {
    return (<div data-gear-counts>
      <p className="hp-cl neu-g-cl">{'Covered, of ' + g.total}</p>
      <p className="hp-cn neu-g-cn" role="heading" aria-level={2}>{n}</p>
      {tiles}
    </div>);
  }
  return (
    <div className="hp-head neu-gp-head" data-gear-counts>
      <div className="hp-ring neu-gp-ring" role="img" aria-label={n + ' covered of ' + g.total}>
        <span className="neu-gp-groove" aria-hidden="true" />
        <span className="neu-gp-arcs" aria-hidden="true" style={{ '--neu-ring': ringGradient({ yes: n, maybe: 0, pending: g.brought.length, no: 0 }, g.total) }} />
        <span className="neu-gp-hole" aria-hidden="true" />
        <span className="hp-core neu-gp-core"><b>{n}</b><small>{'covered of ' + g.total}</small></span>
      </div>
      {tiles}
    </div>
  );
}

/** Call, Text, Email for a person who is on the guest list; else the plain line that nothing is saved. */
function Reach({ event, name }) {
  const guest = (event.guests || []).find((x) => x && x.name === name) || null;
  const r = guest ? helperReach(event, guest.id) : null;
  if (!r || !(r.phone || r.email)) return <p className="fine" data-gear-no-contact>{'No number or email saved for ' + firstOf(name) + '.'}</p>;
  return (
    <div className="hp-reach" data-gear-reach>
      {r.phone ? <ContactLink kind="call" value={r.phone} name={name} /> : null}
      {r.phone ? <ContactLink kind="text" value={r.phone} name={name} /> : null}
      {r.email ? <ContactLink kind="email" value={r.email} name={name} /> : null}
    </div>
  );
}

function Act({ k, title, sub, onClick, ...rest }) {
  return (
    <div className="grp">
      <button type="button" className="row gk-go" data-gear-key={k} onClick={onClick} {...rest}>
        <span className="nm">{title}<small>{sub}</small></span><Glyph name="chevron" size={12} />
      </button>
    </div>
  );
}

/** One item: who's got it, then the other ways to cover it. */
function ItemDetail({ r, raw, event, a, save, onGone }) {
  const [name, setName] = useState(r.helper || '');
  const [rentals, setRentals] = useState(false);
  useEffect(() => { setName(r.helper || ''); }, [r.helper]);
  const first = firstOf(r.helper);
  const said = r.confirmed ? 'yes' : 'no';   // the switch is one of two, never a set
  const verb = verbAlone(r.verb || 'Get');
  const after = (t) => (verb ? verb + ' · ' + t : cap(t));
  const [gameWhy, setGameWhy] = useState('');
  const line = r.confirmed ? r.helper + ' is bringing it. It’s out of your money total.'
    : (r.costLow || r.costHigh) ? after('about ' + moneyRange(r.costLow, r.costHigh, usd) + ' · our estimate, sized from your guest count.')
      : after('no price: the app doesn’t guess one.');
  const coverPatch = (h) => ({
    capacityHave: { ...(event.capacityHave || {}), [r.key]: h },
    capacityQty: { ...(event.capacityQty || {}), [r.key]: Math.max(0, r.need - h) },
    capacityOwned: { ...(event.capacityOwned || {}), [r.key]: h >= r.need },
  });
  const setHave = (n) => {
    const h = Math.max(0, Math.min(r.need, n));
    save({ patch: coverPatch(h), msg: h >= r.need ? cap(r.label) + ' fully covered — the plan stops pricing it.' : h > 0 ? 'Counting your ' + h + ' — the plan now prices the remaining ' + (r.need - h) + '.' : 'Back to the full count.' });
  };
  const bring = (v) => {
    const n = String(v || '').trim();
    if (n === r.helper) return;
    save({ patch: nameGearPatch(event, r.key, n), msg: n ? n + ' is bringing ' + r.label + '.' : 'Cleared — nobody is named for ' + r.label + ' yet.' });
  };
  let links = null; try { links = supplyRetailLinks(r.label, (venueFor(event) || {}).name); } catch { links = null; }
  const linkList = links ? [...(links.kind === 'rent' && links.rentUrl ? [{ label: 'Find rentals nearby', url: links.rentUrl }] : []), ...(links.buy || []).slice(0, links.kind === 'rent' ? 1 : 3)] : [];
  const lineup = Array.isArray(event.gameLineup) ? event.gameLineup : [];
  const writeGames = (list, msg) => save({ patch: { gameLineup: list, ...coverPatch(Math.min(r.need, list.length)) }, msg });
  return (
    <div className="hp-detail" data-item data-gear-detail={r.key}>
      <p className="fine" data-gear-line>{line}</p>
      <div data-gear-who><label className="lbl" htmlFor="gear-who">Who’s got it</label>
        <BringerPicker id="gear-who" {...whoProps(a.who, name)} onChange={setName} label="Who’s got it" textLabel="Who’s got it: name" noneLabel="Nobody yet" onCommit={bring} /></div>
      {r.helper ? (<>
        <div className="seg neu-g-seg" role="group" aria-label={'Has ' + first + ' confirmed?'}>
          <button type="button" data-gear-set="no" aria-pressed={said === 'no'} onClick={() => { if (r.confirmed) a.reopenHelpers([r.key], r.helper); }}>Not confirmed</button>
          <button type="button" data-gear-set="yes" aria-pressed={said === 'yes'} onClick={() => { if (!r.confirmed) a.confirmHelpers([r.key], r.helper); }}>Confirmed</button>
        </div>
        <p className="fine" data-gear-mark-line>{'Mark it when ' + first + ' tells you. Nobody is messaged.'}</p>
        <Reach event={event} name={r.helper} />
        <h3 className="lbl">Or</h3>
      </>) : null}
      {r.remaining > 0 ? <Act k="have" title="You have it" sub="counts it covered" onClick={() => setHave(r.need)} /> : null}
      {r.need > 1 || r.have ? (
        <label><span className="lbl">{'How many you have, of ' + r.need}</span>
          <input className="gk-field" type="number" min="0" max={r.need} inputMode="numeric" value={r.have || ''} placeholder="0" aria-label={'How many ' + r.label + ' you have'}
            onChange={(e) => setHave(parseInt(e.target.value, 10) || 0)} /></label>
      ) : null}
      {raw && isGameLibrary(raw) ? (<>
        {lineup.length ? (
          <div className="grp" data-gear-games>
            {lineup.map((x) => (
              <div className="row" key={x.id}><span className="nm">{x.name}</span>
                <button type="button" className="ic" aria-label={'Remove ' + x.name} onClick={() => writeGames(removeGame(lineup, x.id), x.name + ' off your games.')}><Glyph name="close" size={16} /></button></div>
            ))}
          </div>
        ) : null}
        <input className="gk-field" type="text" maxLength={GAME_NAME_MAX} placeholder="Add a game you have — e.g. Codenames" aria-label="Add a game you have"
          onChange={() => setGameWhy('')}
          onKeyDown={(e) => {
            if (e.key !== 'Enter') return;
            const added = addGame(lineup, e.currentTarget.value);
            if (!added.added) { if (added.reason === 'duplicate') setGameWhy('That one’s already on your games.'); return; }
            const left = Math.max(0, r.need - added.list.length);
            writeGames(added.list, added.list[added.list.length - 1].name + ' is on your games' + (left ? ' — ' + left + ' more to go.' : ' — the library is covered.'));
            e.currentTarget.value = '';
          }} />
        {gameWhy ? <p className="fine" role="alert" data-add-why>{gameWhy}</p> : null}
      </>) : null}
      {r.remaining > 0 && linkList.length ? <Act k="rentals" title="Find rentals nearby" sub="and buy links" aria-expanded={rentals} onClick={() => setRentals((v) => !v)} /> : null}
      {rentals ? (
        <div className="grp" data-gear-links>
          {linkList.map((l) => <a key={l.label} className="row gk-go" href={l.url} target="_blank" rel="noreferrer"><span className="nm">{l.label}</span><Glyph name="chevron" size={12} /></a>)}
        </div>
      ) : null}
      {a.decor ? <Act k="list" title="On your shopping list" sub="decor, cleanup and rentals" onClick={a.decor} /> : null}
      <SupplySkipKey name={r.label} added={r.added} onSkip={() => { onGone(); a.supplySkips.skip(r.key, cap(r.label)); }} onRemove={() => { onGone(); a.supplySkips.remove(r.key, cap(r.label)); }} />
    </div>
  );
}

function LoanDetail({ r, event, save }) {
  return (
    <div className="hp-detail" data-gear-loan={r.id}>
      <p className="fine">{(r.from ? 'Borrowed from ' + r.from + '.' : 'Borrowed; not sure from whom.') + (r.returned ? ' It’s back.' : ' Not back.')}</p>
      <Act k="back" title={r.returned ? 'Not back after all' : 'It’s back'} sub={r.returned ? 'Puts it on the not-back list' : 'Marks it returned'}
        onClick={() => save({ patch: { borrowed: markReturned(event, r, !r.returned) }, msg: r.returned ? null : r.what + ' marked returned.' })} />
      {r.from ? <Reach event={event} name={r.from} /> : null}
    </div>
  );
}

function AddBorrowedSheet({ event, a, save, onDone }) {
  const [what, setWhat] = useState('');
  const [from, setFrom] = useState('');
  const [why, setWhy] = useState('');   // said in the sheet, beside the field: a toast sits behind the sheet's cover
  const add = () => {
    const next = addBorrowed(event, what, from);
    if (!next) { setWhy('What was borrowed? Add it first.'); return; }
    save({ patch: { borrowed: next }, msg: what.trim() + ' is on the borrowed list.' });
    onDone();
  };
  return (
    <Sheet label="Add something borrowed" onDone={onDone}>
      <div className="grabber" aria-hidden="true" />
      <div className="sheethead"><h2>Add something borrowed</h2><button type="button" className="link" onClick={onDone}>Done</button></div>
      <form className="hp-form" data-borrowed-form onSubmit={(e) => { e.preventDefault(); add(); }}>
        <label><span className="lbl">What</span><input className="gk-field" placeholder="Coffee urn" value={what} aria-label="What was borrowed" onChange={(e) => { setWhat(e.target.value); setWhy(''); }} /></label>
        {why ? <p className="fine" role="alert" data-add-why>{why}</p> : null}
        <div><span className="lbl">From whom</span>
          <BringerPicker {...whoProps(a.who, from)} onChange={setFrom} label="Borrowed from whom" textLabel="Borrowed from: name" placeholder="Aunt Rose" /></div>
        <button type="submit" className="primary" data-borrowed-add-save>Add it</button>
      </form>
    </Sheet>
  );
}

/** The open thing, stepping through the list in its own order. */
function Stage({ ids, x, onGo, heading, children }) {
  const nav = useSiblingNav({ ids, currentId: x.id, onGo, noun: 'item', name: x.label });
  return (
    <div {...nav.stageProps}>
      <SiblingNav nav={nav} className="gk-sibnav" />
      {heading ? <h2 className="dhead" data-sib-heading data-gear-name>{x.label}</h2> : null}
      {children}
    </div>
  );
}

export default function SpacePartPage({ event, capacity, engine, a, common, onBack = null, save }) {
  const layout = useLayout();
  const wide = layout !== 'phone';
  const g = gearGroups(event, capacity);
  const rawOf = Object.fromEntries(((capacity && capacity.items) || []).filter(Boolean).map((it) => [it.key, it]));
  const names = Object.fromEntries(Object.values(rawOf).map((it) => [it.key, it.short || it.item]));
  const loans = borrowedList(event, names).rows;
  const item = (r) => ({ id: 'g:' + r.key, r, label: cap(r.label),
    sub: r.helper && (r.confirmed || r.remaining > 0) ? r.helper : r.remaining === 0 ? '' : (verbAlone(r.verb) ? verbAlone(r.verb) + ' · ' : '') + 'Need ' + r.remaining,
    val: r.confirmed ? helperWord('confirmed') : r.remaining === 0 ? 'Covered' : r.helper ? helperWord('assigned') : est(r),
    status: rowStatus({ settled: r.confirmed || r.remaining === 0 }) });   // settled is green (owner 11/24)
  const loan = (r) => ({ id: 'b:' + r.id, loan: r, label: cap(r.what), sub: r.from ? 'from ' + r.from : 'not sure who', val: r.returned ? 'Back' : 'Not back', status: rowStatus({ settled: !!r.returned }) });
  const brought = g.brought.map(item); const toGet = g.toGet.map(item); const covered = g.covered.map(item);
  const borrowed = [...loans.filter((r) => !r.returned), ...loans.filter((r) => r.returned)].map(loan);
  const all = [...brought, ...toGet, ...covered, ...borrowed];
  const ids = all.map((x) => x.id);
  const [openId, setOpenId] = useState(() => {
    const f = String(a.gearFocus || '');
    if (f.startsWith('item:')) return 'g:' + f.slice('item:'.length);
    if (f === 'borrowed') return (borrowed[0] || {}).id || null;
    return null;
  });
  const [sheet, setSheet] = useState(() => (a.gearFocus === 'borrowed' && !borrowed.length ? 'add' : null));
  const [how, setHow] = useState(false);
  const picked = all.find((x) => x.id === openId) || null;
  const shown = wide ? (picked || toGet[0] || all[0] || null) : picked;
  // A wide screen's open item stays open when covering it moves it to another group: pin the one shown.
  useEffect(() => { if (wide && !picked && shown) setOpenId(shown.id); });

  useEffect(() => {
    if (!wide || sheet) return undefined;
    const onKey = (e) => {
      if (e.defaultPrevented || e.metaKey || e.ctrlKey || e.altKey || typingIn(e.target)) return;
      if (e.key === 'n' || e.key === 'N') { e.preventDefault(); setSheet('add'); return; }
      if ((e.key !== 'ArrowDown' && e.key !== 'ArrowUp') || !ids.length) return;
      e.preventDefault();
      const at = Math.max(0, ids.indexOf(shown && shown.id));
      setOpenId(ids[e.key === 'ArrowDown' ? Math.min(ids.length - 1, at + 1) : Math.max(0, at - 1)]);
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  });

  const next = toGet[0] || null;
  const keyButton = next ? <button type="button" className="primary" data-gear-next onClick={() => setOpenId(next.id)}>{'Get the ' + next.r.label.toLowerCase()}</button> : null;
  const acts = (
    <span className="pageacts">
      <button type="button" className="ic" aria-label="Add something borrowed" data-borrowed-add onClick={() => setSheet('add')}>＋</button>
      {a.decor ? <button type="button" className="ic" aria-label="More" onClick={() => setSheet('more')}><Glyph name="more" size={18} /></button> : null}
    </span>
  );
  const buffet = a.serviceStyle === 'buffet' && a.guestCount ? a.guestCount : null;
  const tables = a.seatingPlan && a.hasTables ? a.seatingPlan.tableCount : 0;
  const tablesRow = buffet ? { sub: 'A buffet needs a seat for each guest, not a place at a table', val: buffet + (buffet === 1 ? ' seat' : ' seats') }
    : tables ? { sub: 'Who sits where', val: tables + (tables === 1 ? ' table' : ' tables') + ' · ' + (tableCountBasis(event) === 'host' ? 'your number' : 'our estimate') } : null;
  // GEAR HANDS OVER (?neu=1; canvas HO4; partDone.spaceDoneCopy), from the page's own path (the one the sidebar's status reads).
  const { s, path } = partPathFor('space', { event, capacity, engine, a });
  const spDone = neuIsOn() && pathStatus(path) === 'done' ? spaceDoneCopy({ borrowed: s.borrowed, lead: engine && (engine.lead || engine.planNext) }) : null;
  const priced = g.toGet.some((r) => r.costLow || r.costHigh);
  const sel = wide && shown ? shown.id : null;
  const list = (<>
    {spDone ? <DoneCard copy={spDone} part="space" onBack={onBack} /> : null}
    {!all.length && !g.skipped.length ? <p className="fine" data-space-empty>Nothing to set up or borrow for this one.</p> : null}
    {/* the old sheet's own words, once nothing is left to get or to confirm (the depth look's done card says them itself) */}
    {!spDone && g.total && !g.toGet.length && !g.brought.length ? <p className="fine" data-gear-covered>Everything is covered.</p> : null}
    {a.supplySkips && g.rows.some((r) => !r.added) ? <p className="swipe-hint" data-swipe-hint="gear">{swipeHint(null, { bought: false })}</p> : null}
    {/* data-space-bring: where "Also to borrow or rent" lands, the first list of things to bring that has a row */}
    <Group bring={brought.length > 0} skips={a.supplySkips} id="brought" label="Someone is bringing it" items={brought} selectedId={sel} onOpen={setOpenId} />
    <Group bring={!brought.length && toGet.length > 0} skips={a.supplySkips} id="toget" label="Still to get" items={toGet} selectedId={sel} onOpen={setOpenId} />
    <Group bring={!brought.length && !toGet.length && covered.length > 0} skips={a.supplySkips} id="covered" label="Covered" items={covered} selectedId={sel} onOpen={setOpenId} />
    <Group id="borrowed" label="Borrowed" items={borrowed} selectedId={sel} onOpen={setOpenId} />
    {g.skipped.length ? (
      <div className="grp" data-gear-skipped>
        {g.skipped.map((r) => <SkippedSupply key={r.key} name={cap(r.label)} onRestore={() => a.supplySkips.restore(r.key, cap(r.label))} />)}
      </div>
    ) : null}
    {tablesRow ? (
      <div className="grp" data-gear-tables>
        <button type="button" className="row gk-go" onClick={a.seatingPage}>
          <span className="nm">Tables and seats<small>{tablesRow.sub}</small></span><span className="val">{tablesRow.val}</span><Glyph name="chevron" size={12} />
        </button>
      </div>
    ) : null}
    {g.total ? (<>
      <p className="fine" data-bring-source>{'Sized for ' + (a.guestCount ? a.guestCount + ' guests' : 'your guest count') + (priced ? '; prices are our estimate' : '') + '.'}{' '}
        {capacity && capacity.sizingWhy ? <button type="button" className="link" data-how aria-expanded={how} onClick={() => setHow((v) => !v)}>How we got this</button> : null}</p>
      {how ? <p className="fine" data-how-text>{cap(capacity.sizingWhy) + '.'}</p> : null}
    </>) : null}
  </>);
  const detail = (x) => (x.r ? <ItemDetail key={x.id} r={x.r} raw={rawOf[x.r.key]} event={event} a={a} save={save} onGone={() => setOpenId(null)} /> : <LoanDetail key={x.id} r={x.loan} event={event} save={save} />);
  const sheets = (<>
    {sheet === 'add' ? <AddBorrowedSheet event={event} a={a} save={save} onDone={() => setSheet(null)} /> : null}
    {sheet === 'more' ? (
      <Sheet label="More about gear" onDone={() => setSheet(null)}>
        <div className="grabber" aria-hidden="true" />
        <div className="sheethead"><h2>{SPACE_TITLE}</h2><button type="button" className="link" onClick={() => setSheet(null)}>Done</button></div>
        <div className="grp" data-more="space">
          <button type="button" className="row gk-go" data-gear-decor onClick={() => { setSheet(null); a.decor(); }}>
            <span className="nm">Decor, cleanup and rentals<small>On your shopping list</small></span><Glyph name="chevron" size={12} />
          </button>
        </div>
      </Sheet>
    ) : null}
    {!wide && shown ? (
      <Sheet label={shown.label} onDone={() => setOpenId(null)}>
        <div className="grabber" aria-hidden="true" />
        <div className="sheethead"><h2 data-gear-name>{shown.label}</h2><button type="button" className="link" onClick={() => setOpenId(null)}>Done</button></div>
        <Stage ids={ids} x={shown} onGo={setOpenId}>{detail(shown)}</Stage>
      </Sheet>
    ) : null}
  </>);

  if (!wide) {
    return (<>
      <main className="view" data-view="space">
        {common.nav(acts)}
        <section className="partpage" data-part="space">
          {common.status}
          {g.total ? <Counts g={g} /> : null}
          {list}
        </section>
        {sheets}
      </main>
      {keyButton ? <div className="action">{keyButton}</div> : null}
    </>);
  }
  const inPane = layout === 'split';
  return (<>
    <main className="view" data-view="space">
      {common.nav(inPane ? null : acts)}
      {common.status}
      <div className="neu-gp neu-hp hp-panes partpage" data-neu-gear-pair data-neu-panes data-part="space">
        <BxPair>
          <BxPane label={SPACE_TITLE} data-gear-pane="list">
            <div>
              {inPane ? <div className="hp-paneacts">{acts}</div> : null}
              {g.total ? <Counts g={g} wide /> : null}
            </div>
            {inPane && keyButton ? <div className="hp-key">{keyButton}</div> : null}
            <div>{list}</div>
          </BxPane>
          <BxPane label={shown ? shown.label : 'Item'} data-gear-pane="detail">
            <div className="hp-whole">
            {shown ? <Stage ids={ids} x={shown} onGo={setOpenId} heading>{detail(shown)}</Stage> : <p className="fine">Add something borrowed and it shows here.</p>}
            <p className="neu-gp-kbd hp-kbd" aria-label="Keyboard shortcuts">
              {all.length > 1 ? <span className="neu-gp-kbdi"><kbd>↑</kbd><kbd>↓</kbd> next item</span> : null}
              <span className="neu-gp-kbdi"><kbd>N</kbd> add something borrowed</span>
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
