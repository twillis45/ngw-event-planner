// ─── THE PLAN SWITCHER: "YOUR PLANS" (Wave 1 leftovers; owner, 12/1/2026) ────
// The body of the `events` sheet, in the shared frame (the sheet's grabber,
// title and Done are HostShellV2's). Her plans first as one flat panel, then
// the samples as another, the Your plan look (UX_12 §3). Approved renders:
// https://claude.ai/artifact/JzxnFWZS9CzmmTnh1VdAZS.
//
// WHAT COUNTS AS "YOURS" (2026-09-27, kept from the shell): storage is not
// ownership. Synced, seeded-real, or made on this phone five minutes ago, if
// it is the host's it is under Yours, and nothing of hers renders under
// Samples. Rename, Run it again and Delete are siblings of the row, never
// nested in it (a button inside a button reads unpredictably to a screen
// reader). Delete is two steps and names the plan; a co-hosted plan has none.
import EventNameField from './EventNameField.jsx';
import { whenLabel } from './shellLists.js';
import { planStatus } from '@app/lib/planStatus';
import { isCalledOff, occasionWord } from '@app/lib/offState';
import './shellLists.css';
import { planDial, neuOn } from './neuMode.js';
import { Glyph } from './glyphs';

export default function PlanSwitcherSheet({
  eventId, realEvents, hydratedEvents, customs, roster, crabSample, appCrab,
  onSwitch, renaming, setRenaming, onRename, runItAgain,
  confirmDelete, setConfirmDelete, deleteThisEvent,
  eventTypeLabel, venueFor, daysUntil, rowEnter,
  canReset, onReset, shellOn, startNewEvent, prices, onCallOff,
}) {
  const seen = new Set();
  const own = [
    ...realEvents,
    ...hydratedEvents,
    ...customs.map((c) => ({ ...c, _custom: true })),
  ].filter((e) => e && e.id && !seen.has(e.id) && seen.add(e.id));
  const synced = hydratedEvents.length > 0;
  const isHers = (e) => e._custom || hydratedEvents.some((h) => h && h.id === e.id);

  const ownItem = (e, i) => {
    const isActive = e.id === eventId;
    const d = daysUntil(e.date);
    // RUN IT AGAIN sits only on plans whose day has passed (the annual feast,
    // the reunion that rotates hosts).
    const isPast = d !== null && d < 0;
    const off = isCalledOff(e);
    const meta = [eventTypeLabel(e), venueFor(e).name].filter(Boolean).join(' · ');
    // The open plan reads with the shell's own prices, as its hero does.
    const st = planStatus(e, undefined, isActive ? prices : null);
    // RENAME, ON THE OPEN PLAN (owner, render 4b, 11/24/2026): the board's
    // title field, in place of the row.
    if (isActive && renaming === 'sheet') return (
      <div key={e.id} className="sl-item is-cur">
        <div className="frow evname-row">
          <EventNameField mode="sheet" name={e.name} saveLabel="Save" onSave={onRename} onCancel={() => setRenaming(null)} />
          <span className="v-meta">{meta}</span>
        </div>
      </div>
    );
    const canDelete = isHers(e) && !e._cohostOf;
    const hasActs = isActive || isPast || e._cohostOf || canDelete;
    return (
      <div key={e.id} className={'sl-item' + (isActive ? ' is-cur' : '')}>
        <button type="button" className="frow sl-row" style={{ animation: rowEnter(i, 30) }} aria-current={isActive ? 'true' : undefined}
          onClick={() => onSwitch(e.id)}>
          {/* THE DIAL (canvas HX6, ?neu=1 only; kit css hides it): the runway in one number. */}
          {(() => { const dl = off ? { n: 'Off', u: '' } : planDial(d); return <span className="neu-plan-dial" aria-hidden="true"><b>{dl.n}</b><small>{dl.u}</small></span>; })()}
          <span className="f-main">
            <span className="f-name">{e.name}</span>
            {off && isActive && <span className="v-meta" data-plan-off-mark>Off</span>}
            {meta && <span className="v-meta">{meta}</span>}
            {/* Its status, from the same checklist the plan shows (lib/planStatus). */}
            {!isPast && !off && st && (
              <span className="sl-status" data-plan-status aria-label={st.line}>
                <i className="sl-well" aria-hidden="true"><b style={{ width: st.pct + '%' }} /></i>
                {st.line}
              </span>
            )}
          </span>
          <span className="sl-when">{isActive ? <><span className="sl-tick">✓ </span>Open now</> : off ? 'Off' : whenLabel(d)}</span>
          {!isActive && <Glyph name="chevron" size={12} className="chev" />}
          <span className="sl-when">{isActive ? <><Glyph name="tick" size={12} /> Open now</> : off ? 'Off' : whenLabel(d)}</span>
          {!isActive && <Glyph name="chevron" size={12} className="chev" />}
        </button>
        {hasActs && (
          <div className="sl-acts">
            {isActive && (
              <button type="button" className="mini evrename" data-rename-open onClick={() => setRenaming('sheet')}
                aria-label={'Rename ' + (e.name || 'this plan')}>Rename</button>
            )}
            {isPast && (
              <button type="button" className="mini runagain" onClick={() => runItAgain(e)}
                aria-label={'Start a new event from ' + (e.name || 'this one')}>Run it again</button>
            )}
            {/* A co-hosted plan (026) is hers: labeled, and no Delete; the database refuses it anyway. */}
            {e._cohostOf && <span className="of" data-cohosting>Co-hosting</span>}
            {canDelete && !isPast && !off && confirmDelete !== e.id && (
              <button type="button" className="delrow" data-call-it-off onClick={() => onCallOff(e.id)}>This {occasionWord(e)} is off…</button>
            )}
            {canDelete && (confirmDelete === e.id ? (
              <span className="frow-confirm">
                <span className="v-meta">Delete “{e.name || 'this event'}” for good?</span>
                <button type="button" className="mini danger" onClick={() => deleteThisEvent(e)}
                  aria-label={'Delete ' + (e.name || 'this event') + ' for good'}>Delete it</button>
                <button type="button" className="mini" onClick={() => setConfirmDelete(null)}>Keep it</button>
              </span>
            ) : (
              <button type="button" className="delrow" onClick={() => setConfirmDelete(e.id)}
                aria-label={'Delete ' + (e.name || 'this event')}>Delete…</button>
            ))}
          </div>
        )}
      </div>
    );
  };

  // ROSTER ONLY. Nothing here belongs to anybody, except My Crab Feast once it
  // has been promoted to her real crab feast (appCrab): only that row loses
  // the Sample tag.
  const sampleItem = (e, i) => {
    const isActive = e.id === eventId;
    const d = daysUntil(e.date);
    const label = e === crabSample ? 'My Crab Feast' : eventTypeLabel(e);
    const isSample = !(e === crabSample && appCrab);
    // The venue through venueFor, the one reader (venueSourceProof).
    const where = venueFor(e).name;
    const meta = `${e.name === label ? '' : e.name}${where ? (e.name === label ? '' : ' · ') + where : ''}`;
    return (
      <div key={e.id} className={'sl-item' + (isActive ? ' is-cur' : '')}>
        <button type="button" className="frow sl-row" style={{ animation: rowEnter(i, 30) }} aria-current={isActive ? 'true' : undefined}
          onClick={() => onSwitch(e.id)}>
          {(() => { const dl = planDial(d); return <span className="neu-plan-dial" aria-hidden="true"><b>{dl.n}</b><small>{dl.u}</small></span>; })()}
          <span className="f-main">
            <span className="f-name">{label}{isSample ? <span className="eb-sample">Sample</span> : null}</span>
            {meta && <span className="v-meta">{meta}</span>}
          </span>
          <span className="sl-when">{isActive ? <><span className="sl-tick">✓ </span>Open now</> : whenLabel(d)}</span>
          {!isActive && <Glyph name="chevron" size={12} className="chev" />}
          <span className="sl-when">{isActive ? <><Glyph name="tick" size={12} /> Open now</> : whenLabel(d)}</span>
          {!isActive && <Glyph name="chevron" size={12} className="chev" />}
        </button>
      </div>
    );
  };

  // THE OPEN PLAN FLOATS TO THE TOP (owner screenshot 12/10 6:08 AM, ?neu=1): it leads the sheet, in its own card,
  // and leaves the list it came from, so she never scrolls to find where she is.
  const floatOn = (() => { try { return neuOn(window.location.search); } catch { return false; } })();
  const curOwn = floatOn ? own.find((e) => e.id === eventId) : null;
  const curSample = floatOn && !curOwn ? roster.find((e) => e && e.id === eventId) : null;
  // SOONEST FIRST, PAST LAST (owner 12/11 04:40): in the depth look a party two days gone sat above tomorrow's.
  // Upcoming by days left, then past ones, most recent first; a plan with no date keeps its place after them.
  const byWhen = (a, b) => {
    const da = daysUntil(a.date); const db = daysUntil(b.date);
    const rank = (d) => (d == null || !Number.isFinite(d) ? 2 : d < 0 ? 1 : 0);
    const ra = rank(da); const rb = rank(db);
    if (ra !== rb) return ra - rb;
    if (ra === 0) return da - db;
    if (ra === 1) return db - da;
    return 0;
  };
  const ownBase = curOwn ? own.filter((e) => e.id !== eventId) : own;
  const ownList = floatOn ? [...ownBase].sort(byWhen) : ownBase;
  // CREATE AT THE TOP (owner 12/11 04:40, "Should new plan be at bottom?"): in the depth look it is the key under the
  // open plan, where a thumb finds it without scrolling past every plan and sample.
  const newKey = (
    <div className="sl-panel">
      <button type="button" className="frow sl-row yp-newplan" data-new-plan onClick={startNewEvent}>
        <span className="f-main"><span className="f-name">+ New plan</span></span>
      </button>
    </div>
  );
  const sampleList = curSample ? roster.filter((e) => e !== curSample) : roster;
  return (
    <div className="sl" data-plan-switcher>
      {(curOwn || curSample) && (
        <div className="sl-panel" data-plans="open-now">{curOwn ? ownItem(curOwn, 0) : sampleItem(curSample, 0)}</div>
      )}
      {floatOn && shellOn && newKey}
      {own.length > 0 && (
        <>
          <h3 className="sl-gt">Yours</h3>
          <p className="sl-cap">{synced ? 'Synced to your account' : 'On this device'}</p>
          <div className="sl-panel" data-plans="yours">{ownList.map(ownItem)}</div>
          {/* CREATE IS AN ACTION, NOT A PLACE (?shell=new; owner 11/29/2026):
              right under her plans, not below the samples (owner, 12/1/2026). */}
          {shellOn && !floatOn && newKey}
          <h3 className="sl-gt">Samples</h3>
        </>
      )}
      <div className="sl-panel" data-plans="samples">{sampleList.map(sampleItem)}</div>
      {canReset && (
        <div className="actions-row" style={{ marginTop: 'var(--sp-3)' }}>
          <button type="button" className="mini" onClick={onReset}>Reset changes to this event</button>
        </div>
      )}
      {!own.length && shellOn && !floatOn && newKey}
    </div>
  );
}
