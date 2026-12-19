// ─── TWO-PANE FLOWS B, IN THE DEPTH LOOK: Risks, Seats, Space and Venue (?neu=1; canvas BX-risks, BX-seats, BX-space, BX-venue,
// each at desktop 1440x900 and iPad landscape 1180x820; owner 12/12/2026) ───────────────────────────────────────────────────
// A wide screen puts a flow's two screens side by side: a list or master pane, and its detail. These are not the phone pages
// stretched: each pane is the canvas's own screen (what to do now in the left, the rest of it in the right), one lit key between
// the two, and a tap in one pane answers in the other without opening anything (Risks: a tier selects its first risk, Seats: a name
// picked in the tray is seated by a tap on the floor, Space: a helper confirmed from the list). Nothing here is new data: every
// row is the page's own (risksModel, buildSeatingPlan, helperData, borrowedList) and every write is the shell's own (a.* actions
// and save). Every mark is a <Glyph>; every component is module-level (a component made in a render remounts and drops focus).
// Hiring has its own two-pane in the shell's docked card (neu-vp-bxb.css), because its detail is the vendor card itself.
import { rowVoice } from '@app/lib/sectionDirectory';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import TOK from './neuTokens.json';
import { Glyph } from './glyphs.jsx';
import { neuIsOn } from './DoneCard.jsx';
import NeuSeats from './NeuSeats.jsx';
import { markReturned } from '@app/lib/borrowedList';
import { helperCountWords, helperRowWords, helperItemsLine, confirmHelpersKey } from '@app/lib/helperResponsibility';
import { initials } from './NeuGuests.jsx';

/** A wide screen: the sidebar and two panes fit (iPad landscape 1180 and up). Below it every page keeps its own layout. */
export const BX_QUERY = '(min-width: 1100px)';
export function useBxWide() {
  const read = () => { try { return neuIsOn() && window.matchMedia(BX_QUERY).matches; } catch { return false; } };
  const [on, setOn] = useState(read);
  useEffect(() => {
    let mq; try { mq = window.matchMedia(BX_QUERY); } catch { return undefined; }
    const f = () => setOn(read());
    f();
    mq.addEventListener ? mq.addEventListener('change', f) : mq.addListener(f);
    return () => (mq.removeEventListener ? mq.removeEventListener('change', f) : mq.removeListener(f));
  }, []);
  return on;
}

const plural = (n, one, many) => (n === 1 ? one : many);

// ── the frame and its parts ──
function BxFrame({ kind, nested = false, children }) {
  const Tag = nested ? 'div' : 'main';
  return <Tag className="view neu-bx" data-view={kind} data-neu-bx={kind}>{children}</Tag>;
}
function BxPane({ id, label, children }) {
  return <section className="neu-bx-pane" data-bx-pane={id} aria-label={label}>{children}</section>;
}
function BxHead({ kick, figure, children }) {
  return (
    <div className="neu-bx-head">
      <div className="neu-bx-headt"><p className="neu-bx-kick">{kick}</p><p className="neu-bx-fig" role="heading" aria-level={2}>{figure}</p></div>
      {children}
    </div>
  );
}
function BxMore({ label, onClick }) {
  return <button type="button" className="neu-bx-round" aria-label={label} onClick={onClick}><Glyph name="more" size={16} /></button>;
}
/** A raised row that goes somewhere (or acts): a light, its name and a line, a value and a chevron. */
function BxRow({ light, title, sub, val, onClick, go = true, data }) {
  return (
    <button type="button" className="neu-bx-row" onClick={onClick} {...data}>
      {light ? <i className={'neu-light is-' + light} aria-hidden="true" /> : null}
      <span className="neu-bx-rowt"><span>{title}</span>{sub ? <small>{sub}</small> : null}</span>
      {val ? <span className="neu-bx-rowv">{val}</span> : null}
      {go ? <Glyph name="chevron" size={12} /> : null}
    </button>
  );
}
function BxLit({ label, onClick, data }) {
  return <button type="button" className="neu-af-cta" onClick={onClick} {...data}><i className="neu-light is-now" aria-hidden="true" />{label}</button>;
}

// ═════════════════════════════ WHAT COULD GO WRONG (BX-risks; RK1, RK2, RK4) ═════════════════════════════
const tierN = (sev) => (sev === 'critical' ? 0 : sev === 'high' ? 1 : 2);
const TIER_NAME = ['Safety — plan this first', 'Worth planning now', 'Keep an eye on it'];

/** One risk as the canvas draws it: its tier, what it is, what to do about it, and the two answers. */
function RiskCard({ x, a, kick, raised }) {
  const plan = x.route ? () => a.planRisk(x) : () => a.addRisk(x);
  return (
    <div className="neu-bx-risk" data-bx-risk={x.focusKey} data-tier={x.sev}>
      <p className="neu-bx-risk-k"><i className={'neu-light ' + (x.sev === 'critical' || x.sev === 'high' ? 'is-needs' : 'is-open')} aria-hidden="true" />{kick || x.tierLabel}</p>
      <h2 className="neu-bx-risk-t">{x.title}</h2>
      {x.mitigation ? <p className="neu-bx-risk-m">{x.mitigation}</p> : null}
      <div className="neu-bx-pair">
        {raised
          ? <button type="button" className="neu-af-key" data-bx-plan onClick={plan}>{x.route ? 'Plan for this' : 'Add it to my checklist'}</button>
          : <BxLit label={x.route ? 'Plan for this' : 'Add it to my checklist'} onClick={plan} data={{ 'data-bx-plan': '' }} />}
        {x.id ? <button type="button" className="neu-af-key neu-bx-covered" data-bx-covered onClick={() => a.coverRisk(x.id)}>I’ve covered this</button> : null}
      </div>
    </div>
  );
}

export function NeuBxRisks({ rows, a }) {
  const [pickKey, setPickKey] = useState(null);
  const lead = rows.find((r) => r.focusKey === pickKey) || rows[0] || null;
  const others = rows.filter((r) => r !== lead);
  const by = [0, 1, 2].map((n) => rows.filter((r) => tierN(r.sev) === n));
  const leadTier = lead ? tierN(lead.sev) : -1;
  return (
    <BxFrame kind="risks">
      <BxPane id="list" label="What could go wrong">
        <BxHead kick="What could go wrong · worth a plan" figure={rows.length ? rows.length + ' open' : 'All quiet'} />
        {lead ? <RiskCard x={lead} a={a} kick={lead.tierLabel} /> : <p className="neu-af-fine">Everything flagged has a plan or got dismissed.</p>}
        {others.length > 0 && (
          <div className="neu-bx-list" data-bx-others>
            {others.map((r) => (
              <button key={r.key} type="button" className={'neu-bx-line is-' + r.sev} data-bx-line={r.focusKey} onClick={() => setPickKey(r.focusKey)}>
                <i className={'neu-light ' + (r.sev === 'critical' || r.sev === 'high' ? 'is-needs' : 'is-open')} aria-hidden="true" />
                <span className="neu-bx-linet">{r.title}</span>
                <span className="neu-bx-linev">{r.tierLabel}</span>
              </button>
            ))}
          </div>
        )}
      </BxPane>
      <BxPane id="tiers" label="Start to finish">
        <BxHead kick="Start to finish · worth a plan" figure={rows.length ? rows.length + ' open' : 'None open'}>
          <BxMore label="Every risk on one page" onClick={a.risksAll} />
        </BxHead>
        <div className="neu-bx-tiers" data-bx-tiers>
          {by.map((list, n) => (list.length ? (
            <button key={n} type="button" className={'neu-bx-tier' + (n === leadTier ? ' is-on' : '')} data-bx-tier={n} aria-pressed={n === leadTier} onClick={() => setPickKey(list[0].focusKey)}>
              <i className={'neu-light ' + (n < 2 ? 'is-needs' : 'is-open')} aria-hidden="true" />
              <span className="neu-bx-tiert">{TIER_NAME[n]}</span>
              <span className="neu-bx-tierv">{list.length + ' open'}</span>
            </button>
          ) : null))}
        </div>
        <p className="neu-af-fine">The quiet groups, Keep an eye on it and Minor, fold into one step. A tap opens that step’s first risk beside this list.</p>
      </BxPane>
    </BxFrame>
  );
}

// ═════════════════════════════ WHO SITS WHERE (BX-seats; SE1, floor plan) ═════════════════════════════
// The shell's own default spot for a table that has none (its tableGrid), as fractions of the floor.
// THE FLOOR'S GRID, ONE RULE: up to 16 tables the grid is the square one it always was. Past 16 it follows the floor's shape (as many columns as its width over its token height
// asks for), but never so many that a table would be narrower than --neu-sz-puckMin: the floor grows a row taller instead (neu-vp-bxb.css, "THE FLOOR'S FIT", reads
// --neu-floor-cols and --neu-floor-rows from the floor).
const floorGrid = (n, width) => {
  const t = Math.max(1, n);
  let cols = Math.min(5, Math.max(1, Math.ceil(Math.sqrt(t))));
  if (t > 16) {
    cols = Math.ceil(Math.sqrt(t * (width ? width / TOK.size.floor : 1.35)));
    if (width) cols = Math.min(cols, Math.max(1, Math.floor((width - TOK.size.puckMin) / (TOK.size.puckMin + TOK.space.gapTight))));
  }
  return { cols, rows: Math.max(1, Math.ceil(t / cols)) };
};
const defaultPos = (i, n, width) => {
  const { cols, rows } = floorGrid(n, width);
  return { x: ((i % cols) + 0.5) / cols, y: (Math.floor(i / cols) + 0.5) / rows };
};
// where the "Mark the door" key puts the door: in the floor's bottom strip, which the tables leave free (neu-vp-bxb.css)
const DOOR_DEFAULT = { x: 0.06, y: 0.93 };
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const tableVal = (tb) => (tb.over ? 'Over by ' + (tb.count - tb.seats) : tb.seats != null ? (tb.open ? tb.count + ' of ' + tb.seats + ' · ' + tb.open + ' open' : 'Full') : tb.count + ' seated');

function Puck({ tb, pos, star, picked, on, onDown, onClick, onKey }) {
  return (
    <button type="button" className={'neu-bx-puck' + (on ? ' is-on' : '') + (tb.over ? ' is-over' : '')} data-bx-puck={tb.number} data-seat-drop={tb.number}
      style={{ '--x': pos.x, '--y': pos.y }} onPointerDown={onDown} onClick={onClick} onKeyDown={onKey}
      aria-label={tb.label + ', ' + tb.count + (tb.seats != null ? ' of ' + tb.seats : '') + ' seated' + (star ? ', the guest of honor is here' : '') + (picked ? '. Tap to seat ' + (picked.name || 'them') + ' here' : '. Drag to move, or tap for who is here')}>
      <span className="neu-bx-puck-n">{star ? <Glyph name="star" size={12} className="neu-bx-star" /> : null}{tb.label}</span>
      <span className="neu-bx-puck-s">{tb.seats != null ? tb.count + ' of ' + tb.seats : tb.count + ' seated'}</span>
    </button>
  );
}

function Floor({ sp, event, save, pick, a, sel, setSel, clearPick }) {
  const ref = useRef(null);
  const moved = useRef(false);
  const [drag, setDrag] = useState(null);
  const [fw, setFw] = useState(0);   // the floor's width, which the grid past 16 tables follows
  useLayoutEffect(() => {
    const el = ref.current; if (!el) return undefined;
    const read = () => setFw(Math.round(el.getBoundingClientRect().width));
    read();
    if (typeof ResizeObserver === 'undefined') return undefined;
    const ro = new ResizeObserver(read); ro.observe(el);
    return () => ro.disconnect();
  }, []);
  const tables = sp.tables || [];
  const honoree = String(event.honoree || '').trim().toLowerCase();
  const posOf = (tb, i) => (drag && drag.n === tb.number ? drag : (event.tablePos || {})[tb.number] || defaultPos(i, tables.length, fw));
  const put = (num, p) => save({ patch: { tablePos: { ...(event.tablePos || {}), [num]: p } }, msg: null });
  const down = (tb) => (e) => {
    if (e.button != null && e.button !== 0) return;
    const el = ref.current; const P = e.currentTarget.offsetWidth; const from = { x: e.clientX, y: e.clientY };
    let last = null; moved.current = false;
    const move = (ev) => {
      if (!moved.current && Math.hypot(ev.clientX - from.x, ev.clientY - from.y) < 4) return;
      moved.current = true;
      const r = el.getBoundingClientRect();
      last = { x: clamp01((ev.clientX - r.left - P / 2) / Math.max(1, r.width - P)), y: clamp01((ev.clientY - r.top - P / 2) / Math.max(1, r.height - P)) };
      setDrag({ n: tb.number, ...last });
    };
    const up = () => {
      window.removeEventListener('pointermove', move); window.removeEventListener('pointerup', up);
      if (last) put(tb.number, last);
      setDrag(null);
    };
    window.addEventListener('pointermove', move); window.addEventListener('pointerup', up);
  };
  const tap = (tb) => () => {
    if (moved.current) { moved.current = false; return; }
    if (pick) { if (pick.table !== tb.number) a.seatGuest(pick.id, tb.number); clearPick(); return; }
    setSel(sel === tb.number ? null : tb.number);
  };
  // the same move from the keyboard: arrows nudge a table a twentieth of the floor
  const key = (tb, i) => (e) => {
    const d = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key];
    if (!d) return;
    e.preventDefault();
    const p = (event.tablePos || {})[tb.number] || defaultPos(i, tables.length, fw);
    put(tb.number, { x: clamp01(p.x + d[0] * 0.05), y: clamp01(p.y + d[1] * 0.05) });
  };
  const door = event.doorPos;
  const grid = floorGrid(tables.length, fw);
  return (
    <div className="neu-bx-floor" ref={ref} data-bx-floor style={{ '--neu-floor-cols': grid.cols, '--neu-floor-rows': grid.rows }}>
      {tables.map((tb, i) => (
        <Puck key={tb.number} tb={tb} pos={posOf(tb, i)} picked={pick} on={sel === tb.number}
          star={!!honoree && tb.guests.some((g) => String(g.name || '').trim().toLowerCase() === honoree)}
          onDown={down(tb)} onClick={tap(tb)} onKey={key(tb, i)} />
      ))}
      {door
        ? <span className="neu-bx-door" data-bx-door style={{ '--x': door.x, '--y': door.y }}>Door</span>
        : <button type="button" className="neu-af-key neu-bx-adddoor" data-bx-add-door onClick={() => save({ patch: { doorPos: DOOR_DEFAULT }, msg: 'Door placed. Move it in the full floor plan.' })}>Mark the door</button>}
    </div>
  );
}

export function NeuBxSeats({ event, sp, s, n, a, countWhy, basis, save, empty, done = null }) {
  const [view, setView] = useState('floor');
  const [pickId, setPickId] = useState(null);
  const [sel, setSel] = useState(null);
  const confirmed = s.confirmed;
  const pick = pickId != null ? (sp.confirmed || []).find((g) => g.id === pickId) || null : null;
  const tables = sp.tables || [];
  const chosen = sel != null ? tables.find((t) => t.number === sel) : null;
  // the same condition SeatingPartPage's own list reads: the spread places only the unseated and counts the seated heads, so it is offered while anyone needs a seat
  const spread = s.unseated > 0 && (s.canSpread || (sp.unassigned || []).length > 0);
  return (
    <BxFrame kind="seating">
      <BxPane id="list" label="Who sits where">
        <BxHead kick={confirmed ? 'Who sits where · seated so far' : empty.label} figure={confirmed ? s.seated + ' of ' + confirmed : empty.figure} />
        {done}
        {confirmed
          ? <NeuSeats sp={sp} n={n} a={a} countWhy={countWhy} basis={basis} confirmed={confirmed} pickId={pickId} setPickId={setPickId} />
          : <p className="neu-af-fine" data-seat-empty>{empty.sub}</p>}
        {spread ? <BxLit label="Spread everyone across tables" onClick={a.spread} data={{ 'data-bx-spread': '' }} /> : null}
      </BxPane>
      <BxPane id="floor" label="The floor plan">
        <div className="neu-bx-head">
          <h1 className="neu-bx-h1">The floor plan</h1>
          <div className="neu-af-seg neu-bx-seg" role="group" aria-label="How to see the tables">
            <button type="button" aria-pressed={view === 'list'} data-bx-view="list" onClick={() => setView('list')}>List</button>
            <button type="button" aria-pressed={view === 'floor'} data-bx-view="floor" onClick={() => setView('floor')}>Floor</button>
          </div>
        </div>
        {view === 'floor'
          ? <Floor sp={sp} event={event} save={save} pick={pick} a={a} sel={sel} setSel={setSel} clearPick={() => setPickId(null)} />
          : (
            <div className="neu-bx-tables" data-bx-tablelist>
              {tables.map((tb) => <BxRow key={tb.number} title={tb.label} sub={tb.guests.slice(0, 4).map((g) => g.name).join(', ') || 'Nobody yet'} val={tableVal(tb)} onClick={() => { setSel(tb.number); setView('floor'); }} data={{ 'data-bx-table': tb.number, 'data-seat-drop': tb.number }} />)}
            </div>
          )}
        {chosen && view === 'floor' ? (
          <p className="neu-bx-chosen" data-bx-chosen role="status">{chosen.label + ' · ' + tableVal(chosen) + (chosen.typeLabel ? ' · ' + chosen.typeLabel : '') + (chosen.guests.length ? ' · ' + chosen.guests.map((g) => g.name).join(', ') : '')}</p>
        ) : (
          <p className="neu-af-fine">{pick ? (pick.name || 'They') + ' is chosen. Tap a table to ' + (pick.table ? 'move them there.' : 'seat them there.') : 'Drag the tables. Tap one for who is here, or pick a name on the left and tap a table to seat them.'}</p>
        )}
      </BxPane>
    </BxFrame>
  );
}

// ═════════════════════════════ SPACE, SEATS & HELPERS (BX-space; SS1, SS2) ═════════════════════════════
function Face({ name, ok, size }) {
  return <span className={'neu-bx-face' + (size === 'sm' ? ' is-sm' : '')} aria-hidden="true">{initials(name) || '?'}{ok ? <i className="neu-light is-done neu-bx-face-l" /> : null}</span>;
}

export function NeuBxSpace({ event, s, a, hero, buffetFor, save, spDone }) {
  const spaceName = (rowVoice(event, 'space') || {}).label || 'Space, seats & helpers';
  const people = s.helpers.people;
  const key = confirmHelpersKey(people);
  const itemsN = s.helpers.total;
  const words = helperRowWords(people);
  const borrowed = s.borrowed;
  const okP = (p) => p.status === 'handled' || p.status === 'confirmed';
  return (
    <BxFrame kind="space">
      <BxPane id="space" label={spaceName.replace(/&/g, 'and')}>
        <BxHead kick={spaceName} figure={buffetFor ? buffetFor + ' ' + plural(buffetFor, 'seat', 'seats') : hero ? hero.figure : 'Space'} />
        {buffetFor ? <p className="neu-af-fine" data-seat-check>A buffet needs a seat for each guest, not a place at a table.</p> : null}
        {s.bring.total > 0 ? <BxRow light={s.bring.left ? 'needs' : 'done'} title="What to bring" val={s.bring.left ? s.bring.left + ' still needed' : 'All covered'} onClick={a.space} data={{ 'data-bx-bring': '' }} /> : null}
        <p className="neu-af-label">Who’s helping{people.length ? ' · ' + helperCountWords(people) : ''}</p>
        <div className="neu-bx-faces" data-bx-faces>
          {people.map((p) => (
            <button key={p.id} type="button" className="neu-bx-facebtn" aria-label={p.name + ' · ' + plural(p.items.length, '1 item', p.items.length + ' items')} onClick={a.helpersSheet}>
              <Face name={p.name} ok={okP(p)} /><span className="neu-bx-facel">{p.name}</span>
            </button>
          ))}
          <button type="button" className="neu-bx-facebtn" aria-label="Add a helper" data-bx-add onClick={a.helpersSheet}>
            <span className="neu-bx-face is-add" aria-hidden="true"><Glyph name="plus" size={16} /></span><span className="neu-bx-facel">Add</span>
          </button>
        </div>
        {borrowed.total > 0 ? (<>
          <p className="neu-af-label">Borrowed · {borrowed.back} of {borrowed.total} back</p>
          <div className="neu-bx-list" data-bx-borrowed>
            {borrowed.rows.map((r) => (
              <div key={r.id} className="neu-bx-line is-static">
                <i className={'neu-light ' + (r.returned ? 'is-done' : 'is-open')} aria-hidden="true" />
                <span className="neu-bx-linet">{r.what}{r.from ? <small>from {r.from}</small> : null}</span>
                <button type="button" className="neu-af-key neu-bx-small" data-bx-returned aria-pressed={!!r.returned} onClick={() => save({ patch: { borrowed: markReturned(event, r, !r.returned) }, msg: r.returned ? null : r.what + ' marked returned.' })}>{r.returned ? 'Back' : 'Mark returned'}</button>
              </div>
            ))}
          </div>
        </>) : null}
        {spDone}
      </BxPane>
      <BxPane id="helpers" label="Who’s helping">
        <BxHead kick="Who’s helping" figure={people.length ? plural(people.length, '1 helper', people.length + ' helpers') : '0 helpers'} />
        {people.length ? (<>
          <p className="neu-af-fine" data-bx-itemcount>{plural(itemsN, '1 item', itemsN + ' items')}{words.list ? ' · ' + words.list : ''}</p>
          <div className="neu-bx-plate" data-bx-helpers>
            {people.map((p) => (
              <div key={p.id} className="neu-bx-person" data-bx-person={p.id}>
                <Face name={p.name} ok={okP(p)} size="sm" />
                <span className="neu-bx-rowt"><span>{p.name}</span><small>{helperItemsLine(p)}</small></span>
                {words.row(p) ? <span className={'neu-bx-state' + (okP(p) ? ' is-ok' : '')}>{words.row(p)}</span> : null}
              </div>
            ))}
          </div>
        </>) : <p className="neu-af-fine" data-bx-nohelpers>Nobody is helping yet. Add a name and the job; it lands on your checklist with their name.</p>}
        {key ? <BxLit label={key.label} onClick={() => a.confirmHelpers(key.ids, key.name)} data={{ 'data-bx-confirm': '' }} /> : null}
        <div className="neu-bx-plate">
          <BxRow title={people.length ? 'Add a helper' : 'Add who’s helping'} sub="A name and the job; it lands on your checklist with their name" onClick={a.helpersSheet} />
          {a.hasHelpers ? <BxRow title="Draft helper messages" sub="Each one their part, in your words" onClick={a.helperMessages} /> : null}
        </div>
      </BxPane>
    </BxFrame>
  );
}

// ═════════════════════════════ VENUE (BX-venue; VN4 beside RK4) ═════════════════════════════
const RAINY = /rain|forecast|weather|storm|\bwet\b/i;
/** The risks that are about the place and the sky over it: the rain plan's own route, or the risk's own words. */
export const placeRisks = (rows) => (rows || []).filter((x) => x.route === 'rain-plan' || RAINY.test(String(x.title || '') + ' ' + String(x.mitigation || '')));

export function NeuBxVenue({ page, rows, a, calm = true }) {
  const mine = placeRisks(rows);
  const x = mine[0] || null;
  return (
    <BxFrame kind="venue" nested>
      <BxPane id="venue" label="Venue"><div className="neu-bx-venue">{page}</div></BxPane>
      <BxPane id="risk" label="What could go wrong at the place">
        <BxHead kick="What could go wrong · worth a plan" figure={mine.length ? mine.length + ' open' : 'None open'} />
        {x ? <RiskCard x={x} a={a} raised={!calm} kick={'If the forecast turns · ' + x.tierLabel} />
          : <p className="neu-af-fine" data-bx-noplace>Nothing about the place is flagged. A risk joins this list when the forecast shows rain, or when the playbook finds one for this kind of place.</p>}
        {mine.length > 1 ? (
          <div className="neu-bx-list">
            {mine.slice(1).map((r) => <BxRow key={r.key} light="needs" title={r.title} sub={r.tierLabel} onClick={() => a.openRisk(r.focusKey)} />)}
          </div>
        ) : null}
        {rows && rows.length > mine.length ? <BxRow title="Everything else that could go wrong" val={String(rows.length - mine.length) + ' open'} onClick={a.risksAll} /> : null}
      </BxPane>
    </BxFrame>
  );
}
