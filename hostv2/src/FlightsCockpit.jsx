// FlightsCockpit — the flights, one stage at a time, in the depth look (canvas FLC1–FLC11, FLC3-D, FLC4-D, FLC3-IP).
// Same pattern as the stay (LodgingCockpit): one dominant thing per view, picking writes the fare as 'chosen' and fills
// the Flights line in Your money in the same patch. Fares come two ways: typed (or a pasted link's route and dates) and,
// only when the app has a configured fare service, looked up when the host taps "Find fares". A looked-up figure always
// carries its source and search time; a typed one says "typed by you". Booking happens on the airline's own site.
import { PICK_ALL } from './pickAll.js';
import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import CityField from './CityField.jsx';
import { airportPicks } from '@app/lib/airports';
import { withTripRow, tripPrepaid, tripMoney } from '@app/lib/tripBudget';
import { tripInsuranceRange } from '@app/lib/budgetEstimator';
import { moneyDisclosure } from '@app/lib/budgetEstimator/moneyProvenance';
import { formatCurrency } from '@app/lib/currency';
import { flightSearchLink, flightSearchChoices, flightSearchMissing, destinationPlace } from '@app/lib/flightSearch';
import { readFlightLink, linkPlaceLookup } from '@app/lib/flightLink';
import { loadWorldAirports } from '@app/lib/airports';
import { addFare, chooseFare, chosenFare, addFoundFares, retypeFare, addPastedFare } from '@app/lib/flightFares';
import { rankDraftsCounted, rankKept, tabDetail, RANK_MODES } from '@app/lib/flightRanking';
import { marksFor } from '@app/lib/airlineMarks';
import { Glyph } from './glyphs';
import { logoFor, logoUrl } from '@app/lib/airlineLogos';import { emptyFilters, applyFilters, filterOptions, filterWords, emptyMessage, activeKeys, BANDS, ARRIVE_BY } from '@app/lib/flightFilters';
import { parseFlightResults, looksLikeResults, pasteSourceLine, dayMark, withTravelers } from '@app/lib/flightResultsText';
import { fareSearchFrom, fareTotals, travelerCount, normalizeFareResponse, isExpired, clockTime, localClock, legsLine, backLine, whyNotReached, fareModeNote, FARE_SOURCE } from '@app/lib/fareLookup';
import { airlineSite } from '@app/lib/contactLinks';
import { useFareServiceOn, useFareMode, findFares as defaultFindFares } from './fareService.js';
import useWorldAirports from './useWorldAirports.js';
import './neu-flights.css';
import { whyOff, WhyOff } from './whyOff.jsx';
import { coveredByBar } from './coveredByBar.js';
import { MONEY_HINT, typedMoney } from '@app/lib/vendorMoney';

const AIRLINES = ['American', 'Delta', 'United', 'Southwest', 'JetBlue', 'Spirit', 'Frontier', 'Alaska'];
const STEPS = ['Find a fare', 'Bring it back', 'Compare', 'Choose', 'Booked'];
const VIEW = { // step number (1-5) and the step's own word
  find: [1, 'Find a fare'], empty: [1, 'Find a fare'], link: [2, 'Bring it back'], searching: [2, 'Searching'], results: [2, 'Results'],
  none: [2, 'No results'], pasted: [2, 'Pasted'], unreachable: [2, 'Not reached'], compare: [3, 'Compare'], expired: [3, 'Compare'], choose: [4, 'Choose'], booked: [5, 'Booked'],
};
const BACK = { pasted: ['find', 'Find a fare'], link: ['find', 'Find a fare'], searching: ['find', 'Find a fare'], results: ['find', 'Find a fare'], none: ['find', 'Find a fare'], unreachable: ['find', 'Find a fare'],
  compare: ['find', 'Find a fare'], expired: ['compare', 'Compare'], choose: ['compare', 'Compare'], booked: ['choose', 'Choose'] };
const WORDS = ['No', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine', 'Ten'];
const forWord = (n) => (n === 1 ? 'for you' : n === 2 ? 'for two' : 'for ' + n);
const money = (n) => formatCurrency(n);
const SRC = FARE_SOURCE.duffel;

const lookedUp = (o) => !!(o && o.source === 'duffel');
const isPasted = (o) => !!(o && o.source === 'paste');   // copied by the host from Kayak or Skyscanner; never a lookup
const sourceLine = (o) => (lookedUp(o) ? SRC + ' · ' + clockTime(o.searchedAt) + (o.typedTotal != null ? ' · edited by you' : '') : isPasted(o) ? pasteSourceLine(o) : 'typed by you');
// "9:25p → 10:05a +1 · 1 stop · 12h 40m · via ATL": one leg, in the airport's own clock, as the pasted page said it
const legSay = (l) => localClock(l.departAt) + ' → ' + localClock(l.arriveAt) + (l.arriveDayOffset ? ' ' + dayMark(l.arriveDayOffset) : '')
  + (legsLine(l) ? ' · ' + legsLine(l) : '') + (l.via && l.via.length ? ' · via ' + l.via.join(', ') : '');

// A tile per airline: the owner-supplied logo in full color when the app bundles one (src/lib/airlineLogos.js), else its IATA code,
// a neutral tile the same size and tone for everyone. Nothing is fetched from a third party.
// The name is always written beside it, so the tile is decorative; an unknown airline shows its first letter.
function AirlineMarks({ airline }) {
  const marks = marksFor(airline);
  if (!marks.length) return null;
  return <span className="neu-fl-marks" aria-hidden="true" data-airline-marks>
    {marks.map((m, i) => {
      // Owner-supplied full-color logo from the app's own bundle when the manifest lists one; otherwise the neutral code tile.
      const logo = m.known ? logoFor(m.code) : null;
      return logo
        ? <span key={i} className={'neu-fl-mark has-logo' + (logo.variant === 'logo' ? ' is-wide' : '')} data-mark={m.code} data-mark-known="yes" data-mark-logo={logo.slug} data-logo-variant={logo.variant} aria-label={m.name}>
          <img src={logoUrl(logo.slug, import.meta.env.BASE_URL)} alt="" width="32" height="32" draggable="false" /></span>
        : <span key={i} className="neu-fl-mark" data-mark={m.code} data-mark-known={m.known ? 'yes' : 'no'} aria-label={m.name}>{m.code}</span>;
    })}</span>;
}

// ASSUMPTION (flights redesign for a desktop and an iPad, owner 12/13/2026; the phone is the flagship and is NOT changed): one component, one tree of state.
// The width only changes what is drawn, never what is kept: `wide` (720px and up, the same line neu-flights.css uses) picks rows, tab answers, the panel and
// the Keep bar over the phone's cards and chips. The state below (focused fare, ticked drafts, traveler pick, sort, popover, typed total) is plain
// useState in FlightsCockpit and the wrappers keep their place in the tree, so turning an iPad (820 <-> 1180, both wide) remounts nothing.
const WIDE = '(min-width: 720px)';
const SIDE = '(min-width: 1024px)';   // the panel sits BESIDE the rows from here (neu-flights.css); under it, on an iPad held upright, it is a sheet along the bottom
function useMedia(q) {
  const [on, setOn] = useState(() => typeof window !== 'undefined' && !!window.matchMedia && window.matchMedia(q).matches);
  useEffect(() => {
    if (!window.matchMedia) return undefined;
    const m = window.matchMedia(q); const upd = () => setOn(m.matches); upd();
    m.addEventListener('change', upd); return () => m.removeEventListener('change', upd);
  }, [q]);
  return on;
}
const useWide = () => useMedia(WIDE);
const focusables = (root) => [...root.querySelectorAll('button, input, select, textarea, a[href]')].filter((e) => !e.disabled && e.getClientRects().length);

// A filter chip. Declared at module level on purpose: declared inside the render it was a NEW component type every render, so React remounted it
// and a chip that was just pressed lost focus (found by the independent iPad score, 12/13/2026; spec flightsShortAndSplit).
function Chip({ on, off, onClick, children, ...rest }) {
  return <button type="button" className="neu-fl-key neu-fl-chip-key" aria-pressed={!!on} disabled={!!off} onClick={onClick} {...rest}>{children}</button>;
}

// A leg drawn as a ROUTE LINE (boards FD1/FD2: times on the line, stops and duration beside it; owner 12/14/2026 adds the codes and a plane).
// Every leg reads left to right in TIME ORDER (owner ruling, option 1, round 2): its own origin and departure time, a plane, the arrival time (with its +1 mark) and the destination.
// The return therefore starts at the far airport and ends at home; the plane points right on both legs and the order of the codes carries the direction.
// The screen-reader text is one plain sentence.
const IATA3 = (v) => { const c = String(v || '').trim().toUpperCase(); return /^[A-Z]{3}$/.test(c) ? c : ''; };
const PlaneGlyph = ({ dir }) => <Glyph name="plane" className="neu-fl-plane" data-route-plane="" data-dir={dir} />;
function RouteLeg({ leg, home, far, dir, returning }) {
  if (!leg || !leg.departAt || !leg.arriveAt) return null;
  const parts = (legsLine(leg) || '').split(' · ').filter(Boolean);
  const stops = parts.find((x) => /stop/i.test(x)) || ''; const dur = parts.find((x) => /^\d+[hm]/.test(x)) || '';
  const via = leg.via && leg.via.length ? 'via ' + leg.via.join(', ') : '';
  const dep = localClock(leg.departAt); const arr = localClock(leg.arriveAt) + (leg.arriveDayOffset > 0 ? ' ' + dayMark(leg.arriveDayOffset) : '');
  const said = (returning ? 'Back ' : '') + dep + ' → ' + arr + (parts.length ? ' · ' + parts.join(' · ') : '') + (via ? ' · ' + via : '');
  const [origin, dest] = returning ? [far, home] : [home, far];   // each leg starts at its own origin
  return (
    <div className="neu-fl-leg" data-route-leg={dir} data-return-leg={returning ? '' : undefined}>
      <span className="neu-fl-sr">{(origin && dest ? origin + ' to ' + dest + ', ' : '') + said}</span>
      <span className="neu-fl-route" aria-hidden="true">
        <span className="neu-fl-end" data-route-end="departure">{origin && <b className="neu-fl-code" data-route-code="from">{origin}</b>}<span className="neu-fl-clock" data-route-time>{dep}</span></span>
        <span className="neu-fl-track">
          <span className="neu-fl-wire"><PlaneGlyph dir={dir} /></span>
        </span>
        <span className="neu-fl-end is-far" data-route-end="arrival"><span className="neu-fl-clock" data-route-time>{arr}</span>{dest && <b className="neu-fl-code" data-route-code="to">{dest}</b>}</span>
      </span>
      <span className="neu-fl-meta" aria-hidden="true">{returning && <span data-route-dir>Back · </span>}<span data-route-stops>{stops}</span>{stops && dur ? ' · ' : ''}<span data-route-duration>{dur}</span>{via && <span data-route-via>{(stops || dur ? ' · ' : '') + via}</span>}</span>
    </div>);
}
function Badge({ o }) {
  return <span className="neu-fl-src" data-fare-source={lookedUp(o) ? 'duffel' : isPasted(o) ? 'paste' : 'typed'}>{sourceLine(o)}</span>;
}

function Steps({ view, back, goBack, inert, onPillFocus }) {
  const [n, word] = VIEW[view];
  return (
    <div className="neu-fl-steps" data-neu-fl-steps inert={inert}>
      {back && <button type="button" className="neu-fl-back" onClick={goBack} {...onPillFocus}>{back}</button>}
      <span className="neu-lc-dots" aria-hidden="true">{STEPS.map((s, i) => <span key={s} className={'neu-fl-dot' + (i + 1 === n ? ' is-on' : i + 1 < n ? ' is-done' : '')} />)}</span>
      <span className="neu-fl-step-t">{word}</span>
      <span className="neu-fl-step-n">{n} of {STEPS.length}</span>
    </div>
  );
}

function Head({ kicker, title }) {
  return <div className="neu-fl-head"><span className="neu-fl-kicker">{kicker}</span><h2 className="neu-fl-h1">{title}</h2></div>;
}

export default function FlightsCockpit({ event, patch, findFares = defaultFindFares, serviceOn: serviceOnProp }) {
  const serviceNow = useFareServiceOn();
  const modeNote = fareModeNote(useFareMode());   // 'Test mode: …' only when the service is on Duffel's sandbox
  const testBanner = modeNote ? <p className="neu-fl-note" data-fare-test-mode role="note">{modeNote}</p> : null;
  const serviceOn = serviceOnProp === undefined ? serviceNow : serviceOnProp;
  const f = (event.flights && typeof event.flights === 'object') ? event.flights : {};
  const [from, setFrom] = useState(f.from || '');
  const [opts, setOpts] = useState(Array.isArray(f.options) ? f.options.filter((o) => o && tripMoney(o.total) != null) : []);
  const [code, setCode] = useState(f.confirmation || '');
  const [note, setNote] = useState(f.note || '');
  const [pasted, setPasted] = useState('');
  const [linkSaid, setLinkSaid] = useState(null);
  const [drafts, setDrafts] = useState([]);       // pasted options not yet kept: they count toward nothing
  const [filt, setFilt] = useState(emptyFilters);          // traveler filters on the drafts: this session only, never saved to the plan
  const wide = useWide();
  const side = useMedia(SIDE);
  // the typed-total field of an expired fare lives in the panel beside the rows and in the row under 1024px: turning an iPad swaps one for the other,
  // so a field that had focus hands it to its twin (the typed text is already shared state)
  const retypeEl = useRef(null); const retypeHad = useRef(false);
  useLayoutEffect(() => { const el = retypeEl.current; if (retypeHad.current && el && document.activeElement !== el) el.focus({ preventScroll: true }); }, [side]);
  // ASSUMPTION (flights redesign): filters are quiet. Closed to begin with at every width (it used to open inline from 900px up); on a wide screen
  // they are a popover under the Filters pill, on a phone the inline panel it always was.
  const [filtOpen, setFiltOpen] = useState(false);
  const [ticked, setTicked] = useState([]);        // draft ids ticked for "Keep N fares" (wide); this session only, never saved
  const [focusRow, setFocusRow] = useState(null);   // index in `opts` of the fare the Compare panel previews; null = the first row of the current order
  const pillRef = useRef(null); const popRef = useRef(null); const backToPill = useRef(false);
  const [pickedTravelers, setPickedTravelers] = useState(null);   // the host's own answer when the page did not say how many travelers; never preselected
  const [compareSort, setCompareSort] = useState(null);   // view-only order of the kept fares in Compare; null is the order they were added
  const [sortMode, setSortMode] = useState('suggested');   // how the drafts are ordered; never saved, never changes a total
  const [pasteSaid, setPasteSaid] = useState(null); // { site, skipped, reason, count, at } for the last results paste
  const [newAir, setNewAir] = useState('');
  const [newTot, setNewTot] = useState('');
  const [answer, setAnswer] = useState(null);
  const [started, setStarted] = useState(null);
  const [picked, setPicked] = useState([]);
  const [retype, setRetype] = useState('');
  const [nav, setNav] = useState(null);
  const token = useRef(0);

  const chosen = chosenFare(opts);
  const evFlights = { ...event, flights: { ...f, from } };
  const door = flightSearchLink(evFlights);
  useWorldAirports();
  const choices = flightSearchChoices(evFlights);
  const missing = flightSearchMissing(evFlights);
  const place = destinationPlace(evFlights);
  const search = fareSearchFrom(evFlights, place.code);
  const travelers = travelerCount(event);
  const hasFrom = !!from.trim();
  const expiredNow = (o) => isExpired(o, Date.now());

  // Where the host is: what they last asked for, else what the plan already holds.
  const rest = !hasFrom ? 'empty' : f.confirmation && chosen ? 'booked' : chosen ? (expiredNow(chosen) ? 'expired' : 'choose') : opts.length ? 'compare' : 'find';
  const view = (nav === 'choose' || nav === 'booked') && !chosen ? rest : nav || rest;
  const go = (v) => { setNav(v); if (v !== 'compare' && v !== 'expired') { setCompareSort(null); setFocusRow(null); } if (v !== 'pasted' && wide) setFiltOpen(false); };   // leaving Compare puts the order back
  // The Filters popover (wide only) is a real modal: focus goes in, Tab and Shift+Tab wrap inside it, the page behind is inert, and Esc, Done and a click
  // outside all give focus back to the Filters pill. `inert` on the pill itself is belt and braces: the trap alone would not keep it out.
  const inertNow = wide && filtOpen && view === 'pasted';
  // From 720px, on the stages that list fares, the step row is drawn in the shell's Back row, BETWEEN Back and the menu. It is put there in the page too
  // (the menu's row, before the menu), so Tab goes Back, the pill, the menu: the order the header is drawn in. CSS alone only moved it on screen.
  const secRef = useRef(null); const pillHad = useRef(false);
  const fold = wide && (view === 'compare' || view === 'expired' || view === 'pasted');
  const [slot, setSlot] = useState(null);
  useLayoutEffect(() => {
    if (!fold) return undefined;
    const row = secRef.current && secRef.current.closest('.view') && secRef.current.closest('.view').querySelector(':scope > .ltrow');
    if (!row) return undefined;
    const el = document.createElement('div'); el.className = 'neu-fl-stepslot'; row.insertBefore(el, row.firstChild); row.setAttribute('data-sn-skip', ''); setSlot(el);
    return () => { el.remove(); row.removeAttribute('data-sn-skip'); setSlot(null); };
  }, [fold]);
  // the pill moves between the page and the slot when the stage changes; a pill that had focus keeps it
  useLayoutEffect(() => {
    if (!pillHad.current || document.activeElement !== document.body) return;
    const b = secRef.current && secRef.current.closest('.view') && secRef.current.closest('.view').querySelector('.neu-fl-back');
    if (b) b.focus({ preventScroll: true });
  }, [slot, fold, view]);
  const closePop = () => { backToPill.current = true; setFiltOpen(false); };
  useEffect(() => { if (!filtOpen && backToPill.current) { backToPill.current = false; if (pillRef.current) pillRef.current.focus(); } }, [filtOpen]);
  useEffect(() => {
    if (!inertNow) return undefined;
    const first = popRef.current ? focusables(popRef.current)[0] : null; if (first) first.focus();
    const onKey = (e) => {
      const pop = popRef.current; if (!pop) return;
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); backToPill.current = true; setFiltOpen(false); return; }
      if (e.key !== 'Tab') return;
      const items = focusables(pop); if (!items.length) return;
      const i = items.indexOf(document.activeElement);
      if (i === -1) { e.preventDefault(); items[e.shiftKey ? items.length - 1 : 0].focus(); }
      else if (e.shiftKey && i === 0) { e.preventDefault(); items[items.length - 1].focus(); }
      else if (!e.shiftKey && i === items.length - 1) { e.preventDefault(); items[0].focus(); }
    };
    // The popover never runs off a short screen: it takes the room under the pill (at least 240px) and scrolls inside itself, so Clear and Done stay on screen.
    const fit = () => { const pop = popRef.current; const pill = pillRef.current; if (!pop || !pill) return; const H = window.innerHeight; const W = window.innerWidth; const pr = pill.getBoundingClientRect();
      pop.style.maxHeight = Math.min(640, H - 16) + 'px'; const ph = Math.min(pop.getBoundingClientRect().height, H - 16);
      const top = Math.max(8, Math.min(pr.bottom + 6, H - Math.max(ph, Math.min(360, H - 16)) - 8)); pop.style.top = top + 'px';
      pop.style.left = Math.max(8, Math.min(pr.left, W - pop.getBoundingClientRect().width - 8)) + 'px'; pop.style.maxHeight = Math.min(640, H - top - 8) + 'px'; };
    fit(); window.addEventListener('resize', fit);
    window.addEventListener('keydown', onKey, true); return () => { window.removeEventListener('keydown', onKey, true); window.removeEventListener('resize', fit); };
  }, [inertNow]);
  const [back, backLabel] = BACK[view] || [null, null];

  const save = (p, msg) => patch({ flights: { ...f, ...p } }, msg);
  const saveFrom = () => { const v = from.trim(); if (v !== String(f.from || '')) save({ from: v }); };
  const totalsOf = (o) => fareTotals(o.total, travelers);

  // The field decides: two or more lines of text are a results list (read on this device, nothing sent); one address is a link.
  const readResults = () => {
    const r = parseFlightResults(pasted);
    setPasteSaid({ site: r.site, skipped: r.skipped, reason: r.reason, count: r.options.length, at: new Date().toISOString() });
    setDrafts(r.options); setSortMode('suggested'); setPickedTravelers(null); setFilt(emptyFilters()); setTicked([]); setLinkSaid(null); go('pasted');
  };
  const keepDraft = (d) => {
    const next = addPastedFare(opts, withTravelers(d, d.travelers != null ? d.travelers : pickedTravelers), pasteSaid.site, pasteSaid.at);
    if (next !== opts) { setOpts(next); save({ options: next }, 'Added to your fares.'); }
    go('compare');
  };
  // ASSUMPTION (owner requirement 12/13/2026, "from drafts the host can keep MORE THAN ONE fare at once and stays on drafts"): on a wide screen the host ticks
  // rows and presses "Keep N fares" once; the fares are kept together, the host stays on Drafts, and the kept rows stay listed as Kept. A draft with no
  // traveler count can never be ticked (the app never guesses a count). The phone keeps its own "Keep this one", one at a time.
  const keepTicked = (list) => {
    let next = opts; list.forEach((d) => { next = addPastedFare(next, d, pasteSaid.site, pasteSaid.at); });
    if (next !== opts) { setOpts(next); save({ options: next }, 'Added to your fares.'); }
    setTicked((t) => t.filter((id) => !list.some((d) => d.id === id)));
  };
  // Several lines are pasted results, unless an address with a readable flight route is in them (a phone's Copy link
  // copies the page title above the address): then it is a link.
  const isResultsText = looksLikeResults(pasted) && !readFlightLink(pasted, linkPlaceLookup(event));
  const readPasted = async () => {
    if (isResultsText) { readResults(); return; }
    await loadWorldAirports();   // a link may name a city; the world list is what resolves it
    const r = readFlightLink(pasted, linkPlaceLookup(event));
    if (!r) { setLinkSaid({ bad: true }); go('link'); return; }
    const air = Array.isArray(f.airports) ? f.airports : [];
    const hasTo = air.some((x) => x && String(x.code || '').toUpperCase() === r.to);
    setFrom(r.from);
    patch({ flights: { ...f, from: r.from, link: pasted.trim(), airports: hasTo ? air : [...air, { code: r.to, name: '' }] } }, 'Read ' + r.from + ' to ' + r.to + ' from the link.');
    setLinkSaid({ r, differs: !!(event && event.date && String(event.date).slice(0, 10) !== r.depart) });
    go('link');
    // ASSUMPTION (owner 12/13/2026, "paste flight link should work like the Airbnb functionality and build our options"):
    // pasting is the host's action, so a link whose trip is still ahead asks the licensed fare service for the LINK's route
    // and dates (not the plan's), and lands on the results. A link carries no fare, so nothing is read from the site it came from.
    const today = new Date().toISOString().slice(0, 10);
    // ASSUMPTION (owner 12/13/2026, "still only come back with Duffel"): in Duffel's TEST mode the fares are made up, so a pasted
    // link does not become them; the link screen says how to get the site's own fares instead (paste its results page).
    if (serviceOn && !modeNote && r.from && r.to && r.depart && r.depart >= today) {
      runSearch({ from: r.from, to: r.to, depart: r.depart, back: r.back && r.back !== r.depart ? r.back : null, travelers });
    }
  };

  const addTyped = () => {
    const t = tripMoney(newTot);
    if (t == null) return;
    const next = addFare(opts, { airline: newAir, total: t, link: linkSaid && linkSaid.r ? pasted : '' });
    setOpts(next); setNewAir(''); setNewTot('');
    save({ options: next }, 'Added to your fares.');
    go('compare');
  };
  const dropOpt = (i) => {
    const next = opts.filter((_, j) => j !== i);
    setOpts(next);
    save({ options: next });
    setFocusRow((f) => (f == null || f === i ? null : f > i ? f - 1 : f));
    if (!next.length) go('find');
  };

  // Choosing is saved, like picking a stay: the fare is marked chosen and its trip total lands in Your money.
  const choose = (i) => {
    const o = opts[i];
    const next = chooseFare(opts, i);
    const now = next[i] && next[i].status === 'chosen';
    const air = o.airline === 'Another airline' ? '' : o.airline;
    const trip = totalsOf(o).forTrip;
    setOpts(next);
    patch({
      ...(now ? withTripRow(event, 'flights', String(trip)) : null),
      flights: { ...f, options: next, ...(now ? { totalCost: trip, airline: air } : null) },
    }, now ? 'Chosen: ' + o.airline + '. It is the Flights line in Your money.' : 'Let go.');
    go(now ? 'choose' : 'compare');
  };

  const typeOver = (i) => {
    const t = tripMoney(retype);
    if (t == null) return;
    const next = retypeFare(opts, i, t);
    const trip = fareTotals(t, travelers).forTrip;
    const was = opts[i] && opts[i].status === 'chosen';
    setOpts(next); setRetype('');
    patch({ ...(was ? withTripRow(event, 'flights', String(trip)) : null), flights: { ...f, options: next, ...(was ? { totalCost: trip } : null) } }, 'Typed in place of the expired fare.');
    go(was ? 'choose' : 'compare');
  };

  // `ask` is a request read from a pasted link; otherwise the plan's own route and dates.
  const runSearch = async (ask) => {
    const want = ask && ask.depart ? ask : search;
    if (!want) return;
    const id = ++token.current;
    setStarted(new Date()); go('searching');
    let r;
    try { r = normalizeFareResponse(await findFares(want)); } catch (e) { r = { status: 'unreachable', searchedAt: null, offers: [], reason: 'network' }; }
    if (token.current !== id) return;
    setAnswer(r); setPicked([]);
    go(r.status === 'ok' ? 'results' : r.status);
  };
  const cancelSearch = () => { token.current += 1; go('find'); };
  const takePicked = () => {
    if (!answer || !picked.length) return;
    const next = addFoundFares(opts, answer.offers.filter((o) => picked.includes(o.id)), answer.searchedAt);
    setOpts(next); save({ options: next }, 'Added to your fares.'); go('compare');
  };

  const saveCode = () => save({ confirmation: code.trim(), note: note.trim() }, code.trim() ? 'Confirmation saved.' : 'Saved.');

  const compareList = compareSort && opts.length >= 3 ? rankKept(opts, compareSort).ordered.map((x) => ({ o: opts[x.index], i: x.index, reason: x.reason })) : opts.map((o, i) => ({ o, i, reason: null }));
  const remainingDrafts = drafts.filter((d) => !opts.some((o) => o.offerId === d.id)).length;
  const tripish = /trip|couple/i.test(String((event && event.type) || '')) || !!String((event && event.venueCountry) || '').trim();
  const lowest = opts.length > 1 ? Math.min(...opts.map((o) => tripMoney(o.total))) : null;
  const found = opts.filter(lookedUp); const pastedKept = opts.filter(isPasted); const typed = opts.length - found.length - pastedKept.length;
  const latest = found.map((o) => o.searchedAt).sort().pop();
  const compareKicker = [[found.length, 'found'], [pastedKept.length, 'pasted'], [typed, 'typed']].filter(([n]) => n)
    .map(([n, w], i) => { const word = String(WORDS[n] || n); return (i ? word.toLowerCase() : word) + ' ' + w; }).join(', ') || 'Nothing yet';

  // Where the plan is going, read from the place already in the plan. Never a guess: two airports in one town ask which.
  const flyingTo = (
    <p className="neu-fl-note" data-flying-to><b>Flying to</b> {place.code ? (place.city || place.code) + ' (' + place.code + ') · from your plan'
      : place.city ? place.city + ' · which airport? Add one under Airports worth flying into.' : 'not in your plan'}</p>);
  const fromField = (
    <label className="neu-fl-f"><span className="neu-fl-lab">Flying from</span>
      <span onBlur={saveFrom}><CityField placeholder="Your airport or city, like IAD or Lisbon" value={from} ariaLabel="Airport or city you fly from"
        suggest={(q) => airportPicks(q, 'code')} onChange={setFrom} /></span></label>);
  const pasteRow = (
    <div className="neu-fl-paste" data-flight-paste>
      <label className="neu-fl-f"><span className="neu-fl-lab">Paste a flight link, or the results text</span>
        <textarea className="field neu-fl-in" rows={2} placeholder="A link from Google Flights, Kayak or Skyscanner, or the results list copied from Kayak or Skyscanner" value={pasted}
          onChange={(e) => { setPasted(e.target.value); setLinkSaid(null); }} aria-label="Paste a flight link or results" /></label>
      <button type="button" className="neu-fl-key" {...whyOff('why-read-paste', !pasted.trim(), 'Paste a link or the results text above first.')} onClick={readPasted}>{isResultsText ? 'Read these results' : 'Read this link'}</button>
      <WhyOff id="why-read-paste" off={!pasted.trim()}>Paste a link or the results text above first.</WhyOff>
      <p className="neu-fl-note" data-paste-private>Results text is read on this device. Nothing is sent anywhere.</p>
    </div>);
  const doors = door && (
    <div className="neu-fl-doors" data-flight-door>
      {choices.map((c) => <a key={c.name} className="neu-fl-key neu-fl-door" data-flight-choice={c.name} href={c.href} target="_blank" rel="noopener noreferrer">
        <span>{choices.length > 1 ? 'Search on ' + c.name.replace(' Flights', '') : 'Search flights on Google'}</span></a>)}
      <p className="neu-fl-note">Opens with {door.said.join(', ')} already in it. Fares are {choices.length > 1 ? 'theirs' : 'Google’s'}, not ours; type the ones you find.</p>
      {missing.length > 0 && <p className="neu-fl-note" data-flight-missing>Add {missing.join(' and ')} to search Kayak and Skyscanner too.</p>}
    </div>);
  const typeForm = (
    <div className="neu-fl-type" data-flight-options>
      <label className="neu-fl-f"><span className="neu-fl-lab">Airline</span>
        <select className="field neu-fl-in" value={newAir} aria-label="Airline for this fare" onChange={(e) => setNewAir(e.target.value)}>
          <option value="">Airline</option>{AIRLINES.map((a) => <option key={a} value={a}>{a}</option>)}<option value="Another airline">Another airline</option>
        </select></label>
      <label className="neu-fl-f"><span className="neu-fl-lab">Total, per person</span>
        <input className="field neu-fl-in" inputMode="decimal" placeholder="Per person, in dollars" value={newTot} onChange={(e) => setNewTot(e.target.value)} aria-label="Total for this fare" /></label>
      {typedMoney(newTot) === null ? <p className="neu-fl-note" role="alert">{MONEY_HINT}</p> : null}
      <button type="button" className="neu-fl-key" disabled={tripMoney(newTot) == null} onClick={addTyped}>Add to my fares</button>
    </div>);
  const sites = (
    <div className="neu-fl-doors" data-flight-alt>
      <button type="button" className="neu-fl-key" onClick={() => { setLinkSaid(null); go('link'); }}>Type a total</button>
      {choices[0] && <a className="neu-fl-key" href={choices[0].href} target="_blank" rel="noopener noreferrer">Google</a>}
    </div>);

  let body = null;
  if (view === 'empty') {
    body = (<>
      <Head kicker="Flights" title="Not yet" />
      <div className="neu-fl-panel" data-flights-empty>
        <p className="neu-fl-lead">Nothing to search yet</p>
        <p className="neu-fl-sub">Add where you’re flying from.</p>
        <p className="neu-fl-note">Find fares and the search sites open on your airport and your dates. We don’t guess either one.</p>
        {flyingTo}
        <dl className="neu-fl-facts"><div><dt>Flying from</dt><dd>not added</dd></div><div><dt>Dates</dt><dd>{search || (door && door.said[1]) ? 'in your plan' : 'not in your plan'}</dd></div></dl>
        {fromField}
        <p className="neu-fl-note">With an airport but no dates: Google can open. Find fares, Kayak and Skyscanner wait for a start date. No fares are listed until you search or type one.</p>
      </div>
      <div className="neu-fl-panel">{pasteRow}{linkSaid && linkSaid.bad && <p className="neu-fl-note" data-flight-link-bad role="alert">I could not read a route from that link. Type the airports instead.</p>}</div>
    </>);
  } else if (view === 'find') {
    body = (<>
      <Head kicker="Flights" title="Go look" />
      <div className="neu-fl-panel" data-flights-find>
        <span className="neu-fl-tag"><i className="neu-lc-led" aria-hidden="true" /> Read from your plan</span>
        <p className="neu-fl-lead" data-flight-plan>{door ? door.said.join(', ') + (travelers > 1 ? ', for ' + travelers + '.' : '.') : 'Add the dates to your plan.'}</p>
        {flyingTo}
        {fromField}
        {serviceOn && search && <button type="button" className="neu-fl-key is-lit" data-find-fares onClick={runSearch}>Find fares</button>}
        {serviceOn && search && <p className="neu-fl-note">Starts only when you tap it. Asks {SRC}, a licensed fare service.</p>}
        {serviceOn && !search && <p className="neu-fl-note">Find fares waits for both airports and a start date.</p>}
        {doors}
        {pasteRow}
        {linkSaid && linkSaid.bad && <p className="neu-fl-note" data-flight-link-bad role="alert">I could not read a route from that link. Type the airports instead.</p>}
      </div>
      <div className="neu-fl-panel" data-flight-options>
        <span className="neu-fl-lab">Fares you are comparing</span>
        {opts.length ? <>
          <ul className="neu-fl-list">{opts.map((o, i) => <li key={i} data-fare-row><span className="neu-fl-airline"><AirlineMarks airline={o.airline} /><span>{o.airline}</span></span> · {money(totalsOf(o).perPerson)} per person · <Badge o={o} /></li>)}</ul>
          <button type="button" className="neu-fl-key" onClick={() => go('compare')}>Compare {opts.length === 1 ? 'this fare' : 'these ' + opts.length}</button></>
          : <p className="neu-fl-note">None yet. Found fares and totals you type show here.</p>}
        {!opts.length && <button type="button" className="neu-fl-key" onClick={() => { setLinkSaid(null); go('link'); }}>Type a total</button>}
      </div>
      <p className="neu-fl-note">Google, Kayak and Skyscanner open their own sites. A fare you find there, you type in.</p>
    </>);
  } else if (view === 'link') {
    const r = linkSaid && linkSaid.r;
    body = (<>
      <Head kicker={r ? 'From the link' : linkSaid && linkSaid.bad ? 'From the link' : 'You found it elsewhere'} title={r ? 'Read it' : linkSaid && linkSaid.bad ? 'Not read' : 'Type it'} />
      {r && <div className="neu-fl-panel" data-flight-link-said role="status">
        <span className="neu-fl-tag"><i className="neu-lc-led" aria-hidden="true" /> Link read</span>
        <p className="neu-fl-note">{pasted.trim().replace(/^https?:\/\/(www\.)?/, '').slice(0, 40)}…</p>
        <p className="neu-fl-lead">Read {r.from} → {r.to}, {r.depart}{r.back ? ' to ' + r.back : ''} from the link</p>
        {linkSaid.differs && <p className="neu-fl-note">These dates are not your plan’s dates.</p>}
        {fromField}
        <p className="neu-fl-note">A link has no fare, so type the total.</p>
      </div>}
      {r && (r.source === 'Kayak' || r.source === 'Skyscanner') && <div className="neu-fl-panel" data-site-fares-howto>
        <p className="neu-fl-lead">To get {r.source}’s own fares</p>
        <p className="neu-fl-note">A link carries the trip, not the fares. Open the search, wait for the results to finish loading, select all and copy the page, then paste it into the box on Find fares. Each fare comes in as a draft you keep one at a time.</p>
        {(pasted.match(/https?:\/\/[^\s"'<>()]+/i) || [])[0] && <a className="neu-fl-key" href={pasted.match(/https?:\/\/[^\s"'<>()]+/i)[0]} target="_blank" rel="noopener noreferrer">Open this search on {r.source}<small>opens their site</small></a>}
        <button type="button" className="neu-fl-key is-lit" onClick={() => { setLinkSaid(null); setPasted(''); go('find'); }}>Paste the results<small>back on Find fares</small></button>
      </div>}
      {linkSaid && linkSaid.bad && <div className="neu-fl-panel" data-flight-link-bad role="alert">
        <p className="neu-fl-lead">This address has no route we can read.</p>
        <p className="neu-fl-note">Open the search, copy the address from the address bar, and paste it again.{serviceOn && search ? ' Or use Find fares, or type the airline and total.' : ' Or type the airline and total.'}</p>
        {choices[0] && <a className="neu-fl-key" href={choices[0].href} target="_blank" rel="noopener noreferrer">Open Google</a>}
        <button type="button" className="neu-fl-key" onClick={() => { setLinkSaid(null); setPasted(''); go('find'); }}>Paste again</button>
      </div>}
      {!(linkSaid && linkSaid.bad) && <div className="neu-fl-panel">{typeForm}</div>}
      {r && doors}
    </>);
  } else if (view === 'pasted') {
    const ps = pasteSaid || { site: null, count: 0, skipped: 0, reason: '' };
    // ranked over EVERY option read, so "of 10" stays 10 when some are kept; kept ones are shown in Compare, not here
    // Filter first, then rank what is left (ranks count over what is shown); kept fares live in Compare and are never touched by a filter.
    // Counted per person: listed total / travelers, from the count the page said or the host chose. No count, no division: the price stays as listed.
    const dview = drafts.map((d) => withTravelers(d, d.travelers != null ? d.travelers : pickedTravelers));
    const needCount = dview.some((d) => d.travelers == null);
    const askCount = drafts.some((d) => d.travelers == null);   // the host's own count is in play: the control stays after a pick so a wrong count can be changed (blocking still follows needCount)
    const fopt = filterOptions(dview);
    const filtered = applyFilters(dview, filt);
    // ASSUMPTION (owner item 4): a draft with no traveler count ranks after the counted ones and is never a tab's answer (rankDraftsCounted).
    const rankedAll = rankDraftsCounted(filtered, sortMode, { read: dview.length }).ordered;
    const keptIds = new Set(opts.map((o) => o.offerId).filter(Boolean));
    const ranked = rankedAll.filter((x) => !keptIds.has(x.draft.id));
    const shown = wide ? rankedAll : ranked;     // ASSUMPTION (owner item 3): kept fares ARE listed on a wide screen, marked Kept, so the host sees what is already kept; the phone drops them as before
    const nActive = activeKeys(filt).length;
    const setF = (k, v) => setFilt({ ...filt, [k]: v });
    const toggleIn = (k, v) => setF(k, filt[k].includes(v) ? filt[k].filter((x) => x !== v) : [...filt[k], v]);
    const money0 = (n) => '$' + (Number.isInteger(n) ? n : n.toFixed(2));
    const said = ps.count ? 'Read ' + ps.count + (ps.count === 1 ? ' option' : ' options') + '.' + (ps.skipped ? ' Skipped ' + ps.skipped + ' that were ads or incomplete.' : '') : '';
    const showing = 'Showing ' + filtered.length + ' of ' + drafts.length + ' read' + (nActive ? ' (' + filterWords(filt).map((w) => w.label).join(', ') + ')' : '') + '.';
    const stopChips = [['any', 'Any'], ['0', 'Nonstop'], ['1', '1 stop or fewer'], ['2+', '2+ stops']].map(([k, label]) => (
      <Chip key={k} on={filt.stops === k} off={!fopt.stops.enabled || (k !== 'any' && fopt.stops.counts[k] === 0)} data-filter-stops={k} onClick={() => setF('stops', k)}>{label} <small>{fopt.stops.counts[k]}</small></Chip>));
    // every filter group but the stops: the same list in the phone's inline panel and in the wide popover
    const groups = (<>
      <div className="neu-fl-fgroup" role="group" aria-label="Price"><span className="neu-fl-lab">Price {filt.maxTotal != null ? '· Up to ' + money0(filt.maxTotal) : ''}</span>
        <div className="neu-fl-chiprow">{fopt.price.steps.map((v) => <Chip key={v} on={filt.maxTotal === v} data-filter-price={v} onClick={() => setF('maxTotal', filt.maxTotal === v ? null : v)}>Up to {money0(v)}</Chip>)}</div></div>
      <div className="neu-fl-fgroup" role="group" aria-label="Airlines"><span className="neu-fl-lab">Airlines</span>
        <p className="neu-fl-note">{PICK_ALL}</p>
        {fopt.airlines.map((a) => (
          <div key={a.name} className="neu-fl-airrow" data-filter-airline={a.name}>
            <Chip data-pick-many="" on={filt.airlines.includes(a.name)} onClick={() => toggleIn('airlines', a.name)}><AirlineMarks airline={a.name} /> {a.name} · from {money0(a.cheapest)}</Chip>
            <button type="button" className="neu-fl-key" onClick={() => setF('airlines', [a.name])}>Only</button>
          </div>))}
        {filt.airlines.length > 0 && <button type="button" className="neu-fl-key" onClick={() => setF('airlines', [])}>Clear airlines</button>}</div>
      {[['leaves', 'Leaves'], ['returns', 'Returns']].map(([k, label]) => (
        <div key={k} className="neu-fl-fgroup" role="group" aria-label={label}><span className="neu-fl-lab">{label}</span>
          <p className="neu-fl-note">{PICK_ALL}</p>
          <div className="neu-fl-chiprow">{BANDS.map((b) => <Chip key={b.key} data-pick-many="" on={filt[k].includes(b.key)} off={fopt[k][b.key] === 0} data-filter-band={k + ':' + b.key} onClick={() => toggleIn(k, b.key)}>{b.label} <small>{b.hint} · {fopt[k][b.key]}</small></Chip>)}</div></div>))}
      <div className="neu-fl-fgroup" role="group" aria-label="Arrives"><span className="neu-fl-lab">Arrives</span>
        <div className="neu-fl-chiprow">
          <Chip on={filt.sameDay} data-filter-sameday onClick={() => setF('sameDay', !filt.sameDay)}>Same day <small>{fopt.sameDay.count}</small></Chip>
          {ARRIVE_BY.map((h) => <Chip key={h} on={filt.arriveBy === h} data-filter-by={h} onClick={() => setF('arriveBy', filt.arriveBy === h ? null : h)}>By {h % 12 || 12} {h < 12 ? 'am' : 'pm'}</Chip>)}</div></div>
      <div className="neu-fl-fgroup" role="group" aria-label="Layovers"><span className="neu-fl-lab">Layovers</span>
        <div className="neu-fl-chiprow">
          <Chip on={filt.noLong} off={!fopt.layovers.enabled} data-filter-nolong onClick={() => setF('noLong', !filt.noLong)}>Layovers 4h or less</Chip>
          <Chip on={false} off data-filter-overnight>No overnight layovers</Chip></div>
        {!fopt.layovers.enabled && <p className="neu-fl-note">{fopt.layovers.reason}</p>}
        <p className="neu-fl-note">{fopt.overnight.reason}</p></div>
      <div className="neu-fl-fgroup" role="group" aria-label="Fare"><span className="neu-fl-lab">Fare</span>
        <div className="neu-fl-chiprow"><Chip on={filt.bags} off={!fopt.bags.enabled} data-filter-bags onClick={() => setF('bags', !filt.bags)}>Bags included</Chip></div>
        <p className="neu-fl-note">Based on the fare class on the page.{!fopt.bags.enabled ? ' ' + fopt.bags.reason : ''}</p></div>
      {(fopt.airports.from.length > 0 || fopt.airports.to.length > 0) && <div className="neu-fl-fgroup" role="group" aria-label="Airports"><span className="neu-fl-lab">Airports</span>
        <p className="neu-fl-note">{PICK_ALL}</p>
        <div className="neu-fl-chiprow">
          {fopt.airports.from.map((c) => <Chip key={'f' + c} data-pick-many="" on={filt.from.includes(c)} data-filter-airport={'from:' + c} onClick={() => toggleIn('from', c)}>From {c}</Chip>)}
          {fopt.airports.to.map((c) => <Chip key={'t' + c} data-pick-many="" on={filt.to.includes(c)} data-filter-airport={'to:' + c} onClick={() => toggleIn('to', c)}>To {c}</Chip>)}</div></div>}
    </>);
    // a sort tab carries its own answer (wide): the first COUNTED fare in that order, from the same ranker the rows use
    const answer = (m) => {
      const x = rankDraftsCounted(filtered, m.key, { read: dview.length }).ordered.find((r) => r.draft.travelers != null);
      if (!x) return needCount && filtered.length ? 'Pick travelers first' : '';   // ASSUMPTION: copy reused from the blocked row; no count means no answer
      const d = tabDetail(x.draft, m.key); return money(x.draft.total) + (d ? ' · ' + d : '');
    };
    const tickedNow = rankedAll.map((x) => x.draft).filter((d) => ticked.includes(d.id) && d.travelers != null && !keptIds.has(d.id));
    const blocked = rankedAll.filter((x) => x.draft.travelers == null).length;
    const toggleTick = (id) => setTicked((t) => (t.includes(id) ? t.filter((x) => x !== id) : [...t, id]));
    const draftTabs = (
        <div className={'neu-fl-sort' + (wide ? ' neu-fl-tabs' : '')} role="group" aria-label="Order the pasted options" data-draft-sort inert={inertNow}>
          {RANK_MODES.map((m) => <button key={m.key} type="button" className="neu-fl-key neu-fl-chip-key neu-fl-tab" aria-pressed={sortMode === m.key} data-sort={m.key} onClick={() => setSortMode(m.key)}>
            <span>{m.label}</span>{wide && <span className="neu-fl-tab-ans" data-tab-answer>{answer(m)}</span>}</button>)}
        </div>
    );
    const countNote = <p className="neu-fl-note" data-paste-count role="status">{said}</p>;
    const basisNote = ps.count > 0 && !needCount && <p className="neu-fl-note" data-paste-basis>{ps.site} listed these for {dview[0].travelers} {dview[0].travelers === 1 ? 'traveler' : 'travelers'}{drafts[0].travelers != null ? ', as the page says' : ', as you chose'}. Counted per person from {dview[0].travelers} {dview[0].travelers === 1 ? 'traveler' : 'travelers'}.</p>;
    body = (<>
      <Head kicker={ps.site ? 'Pasted from ' + ps.site : 'Pasted text'} title={ps.count ? 'Drafts' : 'Not read'} />
      {ps.count === 0 && <div className="neu-fl-panel" data-paste-none role="alert">
        <p className="neu-fl-lead">{ps.reason || 'Couldn’t read any fares from that text. Paste the results list from Kayak or Skyscanner.'}</p>
        {ps.skipped > 0 && <p className="neu-fl-note" data-paste-count>Skipped {ps.skipped} that were ads or incomplete.</p>}
        <p className="neu-fl-note">Nothing was saved and nothing changed.</p>
        <button type="button" className="neu-fl-key is-lit" onClick={() => { setPasted(''); go('find'); }}>Paste again</button>
        <button type="button" className="neu-fl-key" onClick={() => { setLinkSaid(null); go('link'); }}>Type a total instead</button>
      </div>}
      {ps.count > 0 && <>
        {/* where the list was read from and how many travelers it was for are a footnote under the list from 720px up (the first fare belongs near the top of the screen);
            "these are drafts" and the ask for a traveler count stay above it */}
        <div className="neu-fl-notes">
          {!wide && countNote}
          <p className="neu-fl-note" data-paste-note>These are drafts: none counts toward your total until you keep it. Times are each airport’s own clock. Check each one against the page.</p>
          {!wide && basisNote}
          {needCount && wide && <p className="neu-fl-note" data-paste-basis>The page did not say how many travelers this search was for, so prices are shown as listed. Choose the count to keep one.</p>}
        </div>
        {askCount && !wide && <div className="neu-fl-fgroup" role="group" aria-label="How many travelers was this search for?" data-paste-travelers>
          {needCount && <p className="neu-fl-note" data-paste-basis>The page did not say how many travelers this search was for, so prices are shown as listed. Choose the count to keep one.</p>}
          <div className="neu-fl-chiprow">{[1, 2, 3, 4, 5, 6].map((n) => <button key={n} type="button" className="neu-fl-key neu-fl-chip-key" aria-pressed={pickedTravelers === n} data-travelers={n} onClick={() => setPickedTravelers(n)}>{n} {n === 1 ? 'traveler' : 'travelers'}</button>)}</div></div>}
        {wide && draftTabs}
        {!wide && <div className="neu-fl-filters" data-draft-filters>
          <div className="neu-fl-chiprow" role="group" aria-label="Stops">
            {stopChips}
            <button type="button" className="neu-fl-key neu-fl-chip-key" aria-expanded={filtOpen} data-filters-toggle onClick={() => setFiltOpen(!filtOpen)}>Filters{nActive ? ' (' + nActive + ')' : ''}</button>
          </div>
          {filtOpen && <div className="neu-fl-fpanel" data-filters-panel>{groups}</div>}
          <p className="neu-fl-note" data-draft-showing role="status">{showing}</p>
          {nActive > 0 && <button type="button" className="neu-fl-key" data-filters-clear onClick={() => setFilt(emptyFilters())}>Clear filters</button>}
          {filtered.length === 0 && <p className="neu-fl-note" data-draft-zero role="status">{emptyMessage(drafts, filt)}</p>}
        </div>}
        {!wide && draftTabs}
        {wide && <div className="neu-fl-filters" data-draft-filters>
          <div className="neu-fl-fbar">
            <button type="button" className="neu-fl-pill" ref={pillRef} data-filters-toggle aria-haspopup="dialog" aria-expanded={filtOpen} inert={inertNow} onClick={() => setFiltOpen(true)}>
              <svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" aria-hidden="true"><path d="M2 4h12M4.5 8h7M7 12h2" /></svg>Filters{nActive ? <b> ({nActive})</b> : null}</button>
            <p className="neu-fl-note neu-fl-showing" data-draft-showing role="status" inert={inertNow}>{showing}</p>
            {askCount && <div className="neu-fl-trav" role="group" aria-label="How many travelers was this search for?" data-paste-travelers inert={inertNow}>
              <span className="neu-fl-lab">Travelers</span>
              <span className="neu-fl-seg">{[1, 2, 3, 4, 5, 6].map((n) => <button key={n} type="button" className="neu-fl-segbtn" aria-pressed={pickedTravelers === n} aria-label={n + (n === 1 ? ' traveler' : ' travelers')} data-travelers={n} onClick={() => setPickedTravelers(n)}>{n}</button>)}</span></div>}
            {nActive > 0 && <button type="button" className="neu-fl-link" data-filters-clear inert={inertNow} onClick={() => setFilt(emptyFilters())}>Clear filters</button>}
            {filtOpen && <>
              <div className="neu-fl-scrim" onClick={closePop} />
              <div className="neu-fl-pop" role="dialog" aria-modal="true" aria-label="Filters" data-filters-panel ref={popRef}>
                <div className="neu-fl-pophead"><b>Filters</b><span className="neu-fl-note" role="status">{showing}</span></div>
                <div className="neu-fl-popbody">
                  <div className="neu-fl-fgroup" role="group" aria-label="Stops"><span className="neu-fl-lab">Stops</span><div className="neu-fl-chiprow">{stopChips}</div></div>
                  {groups}
                </div>
                <div className="neu-fl-popfoot">
                  <button type="button" className="neu-fl-link" disabled={!nActive} data-filters-clear-all onClick={() => setFilt(emptyFilters())}>Clear filters</button>
                  <button type="button" className="neu-fl-key" onClick={closePop}>Done</button>
                </div>
              </div></>}
          </div>
          {filtered.length === 0 && <p className="neu-fl-note" data-draft-zero role="status" inert={inertNow}>{emptyMessage(drafts, filt)}</p>}
        </div>}
        <ul className="neu-fl-offers neu-fl-rows" data-paste-drafts inert={inertNow}>
          {shown.map(({ draft: d, reason, flags }) => {
            const kept = keptIds.has(d.id); const blockedRow = d.travelers == null;
            return (
            <li key={d.id} className="neu-fl-card neu-fl-row neu-fl-drow" data-paste-draft data-kept={kept ? '' : undefined}>
              {wide && <label className="neu-fl-check"><input type="checkbox" data-draft-check aria-label={(kept ? 'Kept: ' : 'Keep ') + d.airline + ' ' + money(d.total)}
                checked={!kept && ticked.includes(d.id)} disabled={kept || blockedRow} onChange={() => toggleTick(d.id)} /></label>}
              <div className="neu-fl-who">
                <div className="neu-fl-cardtop"><AirlineMarks airline={d.airline} /><span className="neu-fl-air">{d.airline}</span>
                  <span className="neu-fl-src" data-fare-source="paste">{pasteSourceLine({ site: ps.site, searchedAt: ps.at })}</span></div>
              </div>
              <div className="neu-fl-when">
                {wide ? <><RouteLeg leg={d} dir="out" home={IATA3(d.from) || (search ? search.from : '')} far={IATA3(d.to) || (search ? search.to : '')} />
                  {d.back && <RouteLeg leg={d.back} dir="back" returning home={IATA3(d.from) || (search ? search.from : '')} far={IATA3(d.to) || (search ? search.to : '')} />}</> : <>
                <span className="neu-fl-times">{legSay(d)}</span>
                {d.back && <span className="neu-fl-times neu-fl-return" data-return-leg>Back {legSay(d.back)}</span>}</>}
                {d.fareClass && <span className="neu-fl-note">{d.fareClass}</span>}
                {d.label && <span className="neu-fl-source-tag" data-source-label>{ps.site} marks it {d.label}</span>}
                {d.note && <span className="neu-fl-note">{d.note}</span>}
                <span className="neu-fl-note" data-draft-rank-reason>{reason}</span>
                {flags.length > 0 && <span className="neu-fl-flags">{flags.map((f) => <span key={f} className="neu-fl-flag" data-draft-flag>{f}</span>)}</span>}
              </div>
              <span className="neu-fl-price" data-row-price>{money(d.total)}<small>{d.travelers != null ? 'per person · listed ' + money(d.listedTotal) + ' for ' + d.travelers + (d.travelers === 1 ? ' traveler' : ' travelers') : 'as listed'}</small></span>
              {wide && <span className="neu-fl-status">{kept ? <span className="neu-fl-keptmark" data-kept-tag><svg width="12" height="12" viewBox="0 0 12 12" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><path d="M2 6.5l2.5 2.5L10 3.5" /></svg>Kept</span>
                : blockedRow ? <span className="neu-fl-note">Pick travelers first</span> : null}</span>}
              {!wide && <button type="button" className="neu-fl-key is-pick" aria-label={'Keep this one: ' + d.airline + ' ' + money(d.total)} disabled={d.travelers == null} onClick={() => keepDraft(d)}>Keep this one</button>}
            </li>); })}
        </ul>
        {!wide && ranked.length === 0 && <p className="neu-fl-note">Every pasted option was kept.</p>}
        {wide && <div className="neu-fl-notes" data-paste-source>{countNote}{basisNote}</div>}
        {wide && <div className="neu-fl-keepbar" ref={coveredByBar} data-keep-bar role="region" aria-label="Keep fares" inert={inertNow}>
          <div className="neu-fl-keepsay"><b>{tickedNow.length ? tickedNow.length + ' checked' : 'Nothing checked'}</b>
            <span className="neu-fl-note">{blocked > 0 ? (blocked === 1 ? '1 fare is blocked: pick travelers first.' : blocked + ' fares are blocked: pick travelers first.') : 'You stay on these drafts.'}</span></div>
          {opts.length > 0 && <button type="button" className="neu-fl-link" data-see-kept onClick={() => go('compare')}>See kept fares ({opts.length})</button>}
          <button type="button" className="neu-fl-key is-lit" disabled={!tickedNow.length} onClick={() => keepTicked(tickedNow)}>Keep {tickedNow.length} {tickedNow.length === 1 ? 'fare' : 'fares'}</button>
        </div>}
      </>}
    </>);
  } else if (view === 'searching') {
    body = (<>
      <Head kicker="Fares" title="Searching" />
      <div className="neu-fl-panel" data-flights-searching role="status">
        <p className="neu-fl-lead">Asking {SRC}</p>
        <p className="neu-fl-sub">{door ? door.said.join(', ') + (travelers > 1 ? ', for ' + travelers + '.' : '.') : ''}</p>
        <p className="neu-fl-note">Started {clockTime(started)}. Nothing is listed until the service answers. You can stop at any time.</p>
        <button type="button" className="neu-fl-key" onClick={cancelSearch}>Cancel<small>stops the search</small></button>
      </div>
      <div className="neu-fl-panel"><span className="neu-fl-lab">Rather not wait</span>
        <p className="neu-fl-note">Type a total you already found, or open Google, Kayak or Skyscanner.</p>{sites}</div>
    </>);
  } else if (view === 'results') {
    const list = (answer && answer.offers) || [];
    body = (<>
      <Head kicker="Fares found" title="Results" />
      <p className="neu-fl-note" data-flights-sourceline>Fares from {SRC}, searched {clockTime(answer && answer.searchedAt)}. Prices can change before booking. Times are local to each airport.</p>
      {testBanner}
      <p className="neu-fl-note" data-pick-all>{PICK_ALL}</p>
      <ul className="neu-fl-offers" data-flights-results>
        {list.map((o) => { const on = picked.includes(o.id); return (
          <li key={o.id}><button type="button" className="neu-fl-offer" data-pick-many="" aria-pressed={on} data-offer={o.id} onClick={() => setPicked(on ? picked.filter((x) => x !== o.id) : [...picked, o.id])}>
            <span className="neu-fl-airline"><AirlineMarks airline={o.airline} /><span className="neu-fl-air">{o.airline}</span></span>
            <span className="neu-fl-times">{o.departAt && o.arriveAt ? localClock(o.departAt) + ' → ' + localClock(o.arriveAt) : ''}</span>
            <span className="neu-fl-legs">{legsLine(o)}</span>
            {backLine(o) && <span className="neu-fl-legs neu-fl-return" data-return-leg>{backLine(o)}</span>}
            <span className="neu-fl-price">{money(o.total)}<small>per person</small></span>
          </button></li>); })}
      </ul>
      <p className="neu-fl-note">Listed by total, lowest first. That is the only order.</p>
      <button type="button" className="neu-fl-key is-lit" disabled={!picked.length} data-compare-these onClick={takePicked}>{picked.length ? 'Compare these ' + picked.length : 'Pick fares to compare'}</button>
    </>);
  } else if (view === 'none') {
    body = (<>
      <Head kicker="Fares" title="None found" />
      <div className="neu-fl-panel" data-flights-none>
        <span className="neu-fl-tag">{SRC}, searched {clockTime(answer && answer.searchedAt)}</span>
        <p className="neu-fl-lead">No fares came back for {door ? door.said.join(', ') : 'these dates'}.</p>
        <p className="neu-fl-note">That is the service’s answer for these dates. Try other dates, or look on a site and type what you find.</p>
        {sites}{choices.slice(1).map((c) => <a key={c.name} className="neu-fl-key" href={c.href} target="_blank" rel="noopener noreferrer">{c.name}<small>Search on</small></a>)}
      </div>
    </>);
  } else if (view === 'unreachable') {
    body = (<>
      <Head kicker="Fares" title="Not reached" />
      <div className="neu-fl-panel" data-flights-unreachable role="alert">
        {typeof navigator !== 'undefined' && navigator.onLine === false && <span className="neu-fl-tag">Offline</span>}
        {answer && answer.reason === 'signed_out'
          ? <p className="neu-fl-lead" data-fare-why>{whyNotReached('signed_out')}</p>
          : (<><p className="neu-fl-lead">Couldn’t reach the fare service</p>
        <p className="neu-fl-sub">No fares were looked up.</p>
        <p className="neu-fl-note" data-fare-why>{whyNotReached(answer && answer.reason)}</p></>)}
        <p className="neu-fl-note">Nothing was saved and nothing changed.</p>
        <button type="button" className="neu-fl-key" onClick={() => { setLinkSaid(null); go('link'); }}>Type a total instead</button>
        {!(answer && answer.reason === 'signed_out') && <button type="button" className="neu-fl-key is-lit" onClick={runSearch}>Try again<small>asks again</small></button>}
        {choices[0] && <a className="neu-fl-key" href={choices[0].href} target="_blank" rel="noopener noreferrer">Google<small>Search on</small></a>}
        <p className="neu-fl-note">Fares you already added stay as they were. A found fare keeps the time it was searched.</p>
      </div>
    </>);
  } else if (view === 'compare' || view === 'expired') {
    // ASSUMPTION (owner items 1, 2, 5, 6, ruled 12/13/2026; wide screens only): a fare is a ROW with a short "Use this one" beside its price; the panel at the side
    // (a sheet along the bottom on an iPad held upright, same element) PREVIEWS the focused row's effect on Your money and holds no commit button. The focused
    // row is the first row of the current order until the host taps or focuses another, and moves back to the first row when the tab changes. The chosen
    // row says Chosen and its one button reads Undo. A tab's answer skips an expired fare, because its price is no longer offered.
    const firstI = compareList.length ? compareList[0].i : null;
    const focusedI = focusRow != null && focusRow < opts.length ? focusRow : firstI;
    const pf = focusedI != null ? opts[focusedI] : null; const pt = pf ? totalsOf(pf) : null;
    const pickTab = (key) => { setCompareSort(compareSort === key ? null : key); setFocusRow(null); };
    const answer = (m) => {
      const r = rankKept(opts, m.key).ordered.find((x) => !expiredNow(opts[x.index])); if (!r) return '';
      const o = opts[r.index]; const d = tabDetail(o, m.key); return money(totalsOf(o).perPerson) + (d ? ' · ' + d : '');
    };
    const liveFares = opts.filter((o) => !expiredNow(o));
    const clockSay = (o) => (o && o.departAt && o.arriveAt ? localClock(o.departAt) + ' → ' + localClock(o.arriveAt) : '');
    // an expired fare: how long ago it was seen, and the typed-total field. Beside the rows the panel holds both (the row stays one short row); elsewhere the row does.
    const lastSeen = (o, t) => 'Last seen at ' + clockTime(o.searchedAt) + ' · ' + money(t.forTrip) + ' ' + forWord(travelers) + '. Fares are only held for a while. This one may no longer be offered at this price.';
    const retypeField = (i, cls = 'neu-fl-retype') => (
      <div className={cls}>
        <label className="neu-fl-f"><span className="neu-fl-lab">Total, per person</span>
          <input className="field neu-fl-in" inputMode="decimal" placeholder="Per person, in dollars" value={retype} onChange={(e) => setRetype(e.target.value)} aria-label="Type a total for this fare"
            ref={(el) => { if (i === focusedI) retypeEl.current = el; }} onFocus={() => { retypeHad.current = true; }} onBlur={() => { retypeHad.current = false; }} /></label>
        {typedMoney(retype) === null ? <p className="neu-fl-note" role="alert">{MONEY_HINT}</p> : null}
        <button type="button" className="neu-fl-key" disabled={tripMoney(retype) == null} onClick={() => typeOver(i)}>Type a total instead</button>
      </div>);
    // where each fare's list was read from: above the list on the phone; a footnote under it from 720px up (the first fare belongs near the top of the screen)
    const sourceNotes = (<>
      {found.length > 0 && <p className="neu-fl-note" data-flights-sourceline>Fares from {SRC}, searched {clockTime(latest)}. Prices can change before booking. Times are local to each airport.</p>}
      {pastedKept.length > 0 && <p className="neu-fl-note" data-paste-sourceline>Pasted fares are copied from {[...new Set(pastedKept.map((o) => o.site))].join(' and ')} as that page showed them when you pasted. Prices can change before booking. Times are local to each airport.</p>}
    </>);
    body = (<>
      {view === 'expired' && chosen ? <Head kicker={chosen.airline + ' offer'} title="Expired" /> : <Head kicker={compareKicker} title="Compare" />}
      {!wide && sourceNotes}
      {found.length > 0 && testBanner}
      <div className="neu-fl-compare is-rows"><div className="neu-fl-cmpgrid">
      {/* ASSUMPTION (owner 12/13/2026, "go" on Compare sort chips): the order chips show only from 3 kept fares up; with 2 they are clutter.
              They only reorder the cards: nothing is saved, hidden or changed, and the "Lowest total" chip and the chosen fare stay as they are. */}
      {opts.length >= 3 && <div className={'neu-fl-sort' + (wide ? ' neu-fl-tabs' : '')} role="group" aria-label="Order the kept fares" data-compare-sort>
            {RANK_MODES.map((m) => <button key={m.key} type="button" className="neu-fl-key neu-fl-chip-key neu-fl-tab" aria-pressed={compareSort === m.key} data-compare-sort-key={m.key} onClick={() => pickTab(m.key)}>
              <span>{m.label}</span>{wide && <span className="neu-fl-tab-ans" data-tab-answer>{answer(m)}</span>}</button>)}
          </div>}
        <div className="neu-fl-cards">
          {compareList.map(({ o, i, reason }) => {
            const t = totalsOf(o); const isChosen = o.status === 'chosen';
            const rowProps = wide ? { onClick: () => setFocusRow(i), onFocus: () => setFocusRow(i), 'data-focused': focusedI === i ? '' : undefined, 'aria-current': focusedI === i ? 'true' : undefined } : {};
            if (expiredNow(o)) return (
              <div key={i} className="neu-fl-card neu-fl-row neu-fl-crow is-expired" data-fare-row data-expired {...rowProps}>
                <div className="neu-fl-who"><div className="neu-fl-cardtop"><AirlineMarks airline={o.airline} /><span className="neu-fl-air">{o.airline}</span><Badge o={o} />{side && <span className="neu-fl-cue" data-retype-cue>Type a total in the panel</span>}</div></div>
                <div className="neu-fl-when">
                  {reason && <span className="neu-fl-note" data-compare-rank-reason>{reason}</span>}
                  <p className="neu-fl-lead">Price changed or expired, search again.</p>
                  <p className="neu-fl-times">{o.departAt && o.arriveAt ? localClock(o.departAt) + ' → ' + localClock(o.arriveAt) + ' · ' + legsLine(o) : ''}</p>
                  {backLine(o) && <p className="neu-fl-times neu-fl-return" data-return-leg>{backLine(o)}</p>}
                  {!side && <p className="neu-fl-note">{lastSeen(o, t)}</p>}
                </div>
                {serviceOn && search && <button type="button" className="neu-fl-key is-lit neu-fl-xs" onClick={runSearch}>Search again</button>}
                {!side && retypeField(i)}
                <button type="button" className={'neu-fl-key' + (wide ? ' neu-fl-rm' : '')} aria-label={'Remove ' + o.airline} onClick={() => dropOpt(i)}>Remove</button>
              </div>);
            return (
              <div key={i} className="neu-fl-card neu-fl-row neu-fl-crow" data-fare-row data-chosen={isChosen ? '' : undefined} {...rowProps}>
                <div className="neu-fl-who"><div className="neu-fl-cardtop"><AirlineMarks airline={o.airline} /><span className="neu-fl-air">{o.airline}</span>
                  {lowest != null && tripMoney(o.total) === lowest && <span className="neu-fl-chip" data-chip="lowest">{wide && <span className="neu-fl-chipdot is-done" data-chip-dot aria-hidden="true" />}Lowest total</span>}
                  {wide && isChosen && <span className="neu-fl-chip" data-chosen-tag data-chip="chosen"><span className="neu-fl-chipdot is-now" data-chip-dot aria-hidden="true" />Chosen</span>}
                  <Badge o={o} /></div></div>
                <div className="neu-fl-when">
                  {reason && <span className="neu-fl-note" data-compare-rank-reason>{reason}</span>}
                  {wide ? <><RouteLeg leg={o} dir="out" home={IATA3(o.from) || (search ? search.from : '')} far={IATA3(o.to) || (search ? search.to : '')} />
                    <RouteLeg leg={o.back} dir="back" returning home={IATA3(o.from) || (search ? search.from : '')} far={IATA3(o.to) || (search ? search.to : '')} /></> : <>
                  {o.departAt && o.arriveAt && <div className="neu-fl-times">{localClock(o.departAt)} → {localClock(o.arriveAt)}{o.arriveDayOffset ? ' ' + dayMark(o.arriveDayOffset) : ''}<span className="neu-fl-legs">{legsLine(o)}{o.via && o.via.length ? ' · via ' + o.via.join(', ') : ''}</span></div>}
                  {backLine(o) && <div className="neu-fl-times neu-fl-return" data-return-leg>{backLine(o)}</div>}</>}
                  {!wide && <div className="neu-fl-totals">
                    <div><span className="neu-fl-lab">Per person</span><span className="neu-fl-price">{money(t.perPerson)}</span></div>
                    {travelers > 1 && <div><span className="neu-fl-lab">For {travelers} travelers</span><span className="neu-fl-price">{money(t.forTrip)}</span></div>}
                  </div>}
                  {isPasted(o) && o.listedTotal != null && <p className="neu-fl-note" data-paste-basis>Listed {money(o.listedTotal)} for {o.travelers} {o.travelers === 1 ? 'traveler' : 'travelers'}; counted per person from {o.travelers}.</p>}
                  {o.link && <a className="neu-fl-note" href={o.link} target="_blank" rel="noopener noreferrer">the link</a>}
                </div>
                {wide && <span className="neu-fl-price" data-row-price>{money(t.perPerson)}<small>per person{travelers > 1 ? ' · ' + money(t.forTrip) + ' for ' + travelers : ''}</small></span>}
                <div className="neu-fl-acts">
                  {wide
                    ? <button type="button" className="neu-fl-key neu-fl-act" data-row-action aria-label={isChosen ? 'Undo choosing ' + o.airline : 'Use this one: ' + o.airline + ', Flights becomes ' + money(t.forTrip)} onClick={() => choose(i)}>{isChosen ? 'Undo' : 'Use this one'}</button>
                    : <button type="button" className={'neu-fl-key' + (isChosen ? '' : ' is-pick')} aria-pressed={isChosen} onClick={() => choose(i)}>{isChosen ? 'Chosen' : 'Use this one · Flights becomes ' + money(t.forTrip)}</button>}
                  <button type="button" className={'neu-fl-key' + (wide ? ' neu-fl-rm' : '')} aria-label={'Remove ' + o.airline} onClick={() => dropOpt(i)}>Remove</button>
                </div>
              </div>);
          })}
          <div className="neu-fl-card neu-fl-more"><button type="button" className={'neu-fl-key' + (wide ? ' neu-fl-rm' : '')} onClick={() => { setLinkSaid(null); go('link'); }}>Type another total</button>
            {remainingDrafts > 0 && <button type="button" className={'neu-fl-key' + (wide ? ' neu-fl-rm' : '')} data-back-to-drafts onClick={() => go('pasted')}>{remainingDrafts === 1 ? 'See the other pasted option' : 'See the other ' + remainingDrafts + ' pasted options'}</button>}
            {serviceOn && search && <button type="button" className={'neu-fl-key' + (wide ? ' neu-fl-rm' : '')} onClick={runSearch}>Find fares</button>}</div>
        </div>
        {wide && <aside className="neu-fl-panelx" ref={coveredByBar} data-flights-panel aria-label="Flights in Your money">
          <span className="neu-fl-lab neu-fl-p-lab">Flights in Your money</span>
          {pf && <span className="neu-fl-airline"><AirlineMarks airline={pf.airline} /><span className="neu-fl-air" data-panel-airline>{pf.airline}</span></span>}
          {pf && !expiredNow(pf) && <>
            {clockSay(pf) && <p className="neu-fl-sub neu-fl-p-times">{clockSay(pf)}{legsLine(pf) ? ' · ' + legsLine(pf) : ''}</p>}
            <p className="neu-fl-sub neu-fl-p-line">If you use {pf.airline}{clockSay(pf) ? ', ' + clockSay(pf) : ''}, Flights becomes</p>
            <p className="neu-fl-bigprice" data-panel-total>{money(pt.forTrip)}</p>
            <p className="neu-fl-note neu-fl-p-pp">{money(pt.perPerson)} per person{travelers > 1 ? ' × ' + travelers + ' travelers' : ''}</p>
            <p className="neu-fl-note neu-fl-p-src"><Badge o={pf} /> {lookedUp(pf) || isPasted(pf) ? 'Prices can change before booking.' : ''}</p>
            {/* ASSUMPTION (coordinator item 2): in the bottom sheet (an iPad held upright) the sheet carries a commit for the focused fare, in the thumb zone; beside the rows it is hidden and the panel only previews */}
            <button type="button" className="neu-fl-key neu-fl-act neu-fl-sheetact" data-panel-action aria-label={pf.status === 'chosen' ? 'Undo choosing ' + pf.airline : 'Use this one: ' + pf.airline + ', Flights becomes ' + money(pt.forTrip)} onClick={() => choose(focusedI)}>{pf.status === 'chosen' ? 'Undo' : 'Use this one'}</button></>}
          {pf && expiredNow(pf) && <p className="neu-fl-note">Expired: this fare counts for nothing until it is searched again or you type a total.</p>}
          {pf && expiredNow(pf) && side && <><p className="neu-fl-note">{lastSeen(pf, pt)}</p>{retypeField(focusedI, 'neu-fl-pretype')}</>}
        </aside>}
        {(wide ? liveFares.length > 1 : true) && <aside className={wide ? 'neu-fl-changes' : 'neu-fl-side'} data-flights-changes>
          <span className="neu-fl-lab">What choosing changes</span>
          {liveFares.map((o, i) => (
            <div key={i} className="neu-fl-change"><span className="neu-fl-airline"><AirlineMarks airline={o.airline} /><span>If you choose {o.airline}</span></span><span className="neu-fl-lab">Flights line in Your money</span>
              <b>{money(totalsOf(o).forTrip)} {forWord(travelers)}</b></div>))}
          {travelers > 1 && <p className="neu-fl-note">“For {travelers === 2 ? 'two' : travelers}” is the per-person total times {travelers}.</p>}
        </aside>}
      </div></div>
      {wide && sourceNotes}
    </>);
  } else if (view === 'choose' && chosen) {
    const t = totalsOf(chosen); const site = airlineSite(chosen.airline);
    const insure = tripish ? tripInsuranceRange(tripPrepaid(event, 'flights', String(t.forTrip))) : null;
    const mark = insure ? (moneyDisclosure(insure.provenanceKeys).marker || 'est.') : '';
    const others = opts.filter((o) => o !== chosen);
    body = (<>
      <Head kicker="One fare kept" title={chosen.airline} />
      <div className="neu-fl-compare">
        <div className="neu-fl-panel" data-flights-chosen>
          <span className="neu-fl-chip">Chosen</span>
          <p className="neu-fl-airline"><AirlineMarks airline={chosen.airline} /><span className="neu-fl-air">{chosen.airline}</span></p>
          <p className="neu-fl-bigprice">{money(t.forTrip)}</p>
          <p className="neu-fl-sub">{forWord(travelers)}{travelers > 1 ? ' · ' + money(t.perPerson) + ' each' : ''}</p>
          {(chosen.departAt && chosen.arriveAt) && <p className="neu-fl-times">{localClock(chosen.departAt)} → {localClock(chosen.arriveAt)}{chosen.arriveDayOffset ? ' ' + dayMark(chosen.arriveDayOffset) : ''} · {legsLine(chosen)}</p>}
          {backLine(chosen) && <p className="neu-fl-times neu-fl-return" data-return-leg>{backLine(chosen)}</p>}
          <p className="neu-fl-note"><Badge o={chosen} /> {lookedUp(chosen) || isPasted(chosen) ? 'Prices can change before booking.' : ''}</p>
          {site && <a className="neu-fl-note" href={site.href} target="_blank" rel="noopener noreferrer">{chosen.airline}’s own site</a>}
          <p className="neu-fl-lead">This is the Flights line in Your money: <b>{money(t.forTrip)} {forWord(travelers)}</b>.</p>
          {insure && <p className="neu-fl-note" role="note">Travel insurance, if you want it, usually runs 4–10% of what is prepaid: {formatCurrency(insure.low)}–{formatCurrency(insure.high)} ({mark}). Source: Squaremouth, 2026.</p>}
        </div>
        <aside className="neu-fl-side is-always">
          {others.length > 0 && <><span className="neu-fl-lab">Not chosen</span>
            {others.map((o, i) => <p key={i} className="neu-fl-change" data-not-chosen><AirlineMarks airline={o.airline} /> {o.airline}, {lookedUp(o) || isPasted(o) ? money(totalsOf(o).forTrip) + ' ' + forWord(travelers) : 'typed by you'}</p>)}</>}
        </aside>
      </div>
      <div className="neu-fl-actions">
        <button type="button" className="neu-fl-key" onClick={() => go('compare')}>Undo<small>back to comparing</small></button>
        <button type="button" className="neu-fl-key" aria-pressed="true" onClick={() => choose(opts.indexOf(chosen))}>Use this one again<small>lets it go</small></button>
        <button type="button" className="neu-fl-key is-lit" onClick={() => go('booked')}>I booked it · add my code</button>
      </div>
      <p className="neu-fl-note">You book on the airline’s site, not here. Then come back and add your code.</p>
    </>);
  } else if (view === 'booked') {
    const t = chosen ? totalsOf(chosen) : null; const site = chosen && airlineSite(chosen.airline);
    const said = door ? door.said : [];
    body = (<>
      <Head kicker="Your record" title="Booked" />
      <div className="neu-fl-panel" data-flights-booked>
        <label className="neu-fl-f"><span className="neu-fl-lab">Confirmation</span>
          <input className="field neu-fl-in" placeholder="Confirmation number" value={code} onChange={(e) => setCode(e.target.value)} aria-label="Flight confirmation number" /></label>
        <label className="neu-fl-f"><span className="neu-fl-lab">Note</span>
          <input className="field neu-fl-in" placeholder="Who is on which booking" value={note} onChange={(e) => setNote(e.target.value)} aria-label="Flight booking note" /></label>
        <span className="neu-fl-note">typed by you</span>
        <button type="button" className="neu-fl-key is-lit" disabled={!code.trim() && !note.trim()} onClick={saveCode}>Save my code</button>
        <dl className="neu-fl-facts">
          {said[0] && <div><dt>Route</dt><dd>{said[0]}</dd></div>}
          {said[1] && <div><dt>Dates</dt><dd>{said[1]}</dd></div>}
          {chosen && <div><dt>Airline</dt><dd><AirlineMarks airline={chosen.airline} /> {chosen.airline} · {travelers} {travelers === 1 ? 'traveler' : 'travelers'}</dd></div>}
          {chosen && <div><dt>Fare you chose</dt><dd>{money(t.forTrip)} {forWord(travelers)} <Badge o={chosen} /></dd></div>}
        </dl>
        {site && <a className="neu-fl-key" href={site.href} target="_blank" rel="noopener noreferrer" data-change-or-cancel>Change or cancel · opens {chosen.airline}’s site</a>}
        <p className="neu-fl-note">The airline or the booking service handles changes and refunds. We can’t change or cancel a booking, and we didn’t take payment.</p>
        {chosen && <p className="neu-fl-lead">Your money · Flights · {money(t.forTrip)} {forWord(travelers)}</p>}
      </div>
    </>);
  }

  return (
    <section className="neu-fl" ref={secRef} data-trip-flights data-neu-flights data-flights-stage={view}>
      {(() => { const steps = <Steps view={view} back={back ? backLabel : null} goBack={() => go(back)} inert={inertNow} onPillFocus={{ onFocus: () => { pillHad.current = true; }, onBlur: () => { pillHad.current = false; } }} />; return fold && slot ? createPortal(steps, slot) : steps; })()}
      {body}
      <p className="neu-fl-note">Names, times and amounts come from you{serviceOn ? ' or the fare service' : ''}. Booking happens on the airline’s site.</p>
    </section>
  );
}
