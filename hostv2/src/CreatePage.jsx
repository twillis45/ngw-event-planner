// ─── CREATE, ON THE WAVE 1 FRAME (owner, 12/1/2026: approved from renders) ──────
//
// The "+ New plan" page, moved out of HostShellV2.jsx. What it does is what it
// did: one sentence, read by the real parser, corrected by the host, built by
// assemble() through lib/eventFromSentence. What changed is how it reads:
//   - the question at the display size, no label above it (UX_12 §4);
//   - the field shows her whole sentence (a textarea that grows; Return still
//     submits, never adds a line);
//   - "What I heard" is one row per fact (lib: ./createRows.js) instead of a
//     chip row; a row opens the same editor the chip opened, under it;
//   - from 1280 wide the rows and the button sit in Next step's panel beside
//     the question; on the phone the button spans the column, pinned in view;
//   - a blocked date says why right ABOVE the button.
// State lives in the shell (the reveal, the draft, assemble read it); this file
// only draws it. Every rule carried over keeps the dated reason it was made.
import { rainRow } from '@app/lib/rainDate';
import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import CityField from './CityField.jsx';
import { landOn } from './focusLanding.js';
import { AskColumn, TierRow } from './parity/askKit';
import { estimateTotalRange } from '@app/lib/budgetEstimator';
import { budgetChoices } from '@app/lib/budgetChoices';
import { NATIONAL_NOTE } from '@app/lib/nationalNote';
import { spanNights, localISO } from '@app/lib/dates';
import { heardVendorIntents, vendorRolesLine, clausesNotUsed } from '@app/lib/heardClauses';
import { passVerdictAtCreation, creationDisclosure } from '@app/lib/passGate';
import { devicePassPriceCents } from '@app/lib/passPrice';
import { exampleSentenceFor } from '@app/lib/acquisition';
import { likelyAttendancePhrase } from '@app/lib/attendanceModel';
import { landingStage } from '@app/lib/landingStage';
import { endTimeLine } from '@app/lib/eventWhen';
import { heardRows, dayQuestion, moneyQuestion, planLine, occasionShown } from './createRows.js';
import { noMatchLine } from '@app/lib/occasionSearch';
import { Glyph } from './glyphs';
import { speechCtor, MIC_DEBUG, micCheckLine } from '@app/lib/voiceInput';
import { MONEY_HINT, typedMoney } from '@app/lib/vendorMoney';

// A row's editor opens in place, and on a short phone that is behind the pinned
// "Put my plan together" bar (owner review 12/10/2026: 360x640, editor at 451 to
// 532, bar from 447). It scrolls itself clear of the bar: its scroll margin is the
// bar's own height while the bar is pinned (sticky; from 1280 it is a grid cell,
// not over anything), so the one measure follows the bar's wording and wrapping.
// Module-level so the ref callback is stable and runs once per opening.
function revealAboveBar(el) {
  if (!el) return;
  const bar = el.ownerDocument.querySelector('.create-submitbar');
  const pinned = !!bar && getComputedStyle(bar).position === 'sticky';
  el.style.scrollMarginBottom = pinned ? bar.offsetHeight + 12 + 'px' : '0px';
  if (typeof el.scrollIntoView === 'function') el.scrollIntoView({ block: 'nearest' });
}

export default function CreatePage({ c }) {
  const {
    smartText, setSmartText, listening, startVoice, stopVoice, voiceNote, micLast, intakeOpen, setIntakeOpen, intakePick, setIntakePick,
    arrival, eventIsTheHostsOwn, event, setStage, assemble, dstatC, expectC, customs, parsed,
    effType, effGuests, effDate, effEndDate, effName, effCityText, effBudget, effIsDestination, effOvernight, effTravelMode, saidOvernight,
    fGuests, fDate, fEndDate, fCity, fBudget, fIsDestination, fOvernight, fTravelMode,
    setFType, setFName, setFCity, setFDate, setFEndDate, setFGuests, setFBudget, setFIsDestination, setFOvernight, setFTravelMode,
    createEdit, setCreateEdit, setTypeOpen, typeQuery, setTypeQuery, typeMatches, browseAllTypes, setBrowseAllTypes, pickType,
    QUICK_TYPES, TYPE_GROUPS, dayAnswer, answerDay, asks, createAnswers, answerAsk,
  } = c;
  const [micLine, setMicLine] = useState('');
  const [ownBudget, setOwnBudget] = useState(null);   // what she typed in the budget box, shown as typed
  useEffect(() => { if (MIC_DEBUG) micCheckLine(micLast).then(setMicLine); }, [micLast, listening]);
  const empty = smartText.trim() === '';
  const blocked = !!effDate && dstatC.blocking;

  // THE FIELD SHOWS ALL OF HER SENTENCE (owner, 12/1/2026). A one-line input cut
  // an 80th-birthday sentence off at "Santa Fe, N"; the textarea grows instead.
  const fieldRef = useRef(null);
  const [moreKinds, setMoreKinds] = useState(false);   // 'Something else': the rest of the catalog in place of the six chips
  useLayoutEffect(() => {
    const el = fieldRef.current;
    if (!el) return;
    el.style.height = 'auto';
    el.style.height = el.scrollHeight + 2 + 'px';
  }, [smartText]);

  // WHICH DAY (owner, 12/25/2026): asked after the occasion, until she answers or picks a date in the Date row.
  const clash = !empty && effType && !fDate && !dayAnswer && !blocked ? parsed.weekdayClash : null;
  const ask = clash ? dayQuestion(clash) : null;

  // Only a count she gave makes a total (REVIEW-create #2). "Each" is kept for the figure she answered it about,
  // and the total follows her count, including one she adds or changes afterward.
  const [answered, setAnswered] = useState(null);   // { amount, each }: the figure she answered about, and how
  const asked = parsed.moneyAsk ? parsed.moneyAsk.amount : null;
  const shareEach = !!answered && answered.each && answered.amount === asked;
  // A changed figure is a new question: what the old answer set is cleared.
  useEffect(() => { if (answered && answered.amount !== asked) { setAnswered(null); setFBudget(null); } }, [answered, asked, setFBudget]);
  const herCount = fGuests ?? parsed.guests ?? null;
  const eachTotal = shareEach && herCount ? asked * herCount : null;
  useEffect(() => { if (eachTotal) setFBudget(eachTotal); }, [eachTotal, fBudget, setFBudget]);
  const share = !empty && effType && fBudget == null && !shareEach ? moneyQuestion(parsed.moneyAsk, herCount) : null;

  const shown = occasionShown(effType, smartText, createAnswers);
  // While "Is this a memorial?" is unanswered the page says nothing else about the loss or the guess.
  const memorialOpen = asks.some(q => q.key === 'memorial') && createAnswers.memorial === undefined;
  const rows = empty ? [] : heardRows({
    shown,
    parsed, effType, effGuests, fGuests, effDate, effEndDate, effName, effCityText, effBudget, fBudget, shareEach,
    effIsDestination, fIsDestination, effOvernight, fOvernight, saidOvernight, effTravelMode, fTravelMode, dateBlocking: blocked, dayAsked: !!clash,
  });

  // The tri-state rows cycle on a tap, as their chips did; null stays a real
  // state — "not told" — never a default.
  const cycle = (k) => {
    if (k === 'travel') setFIsDestination(effIsDestination === true ? false : effIsDestination === false ? null : true);
    if (k === 'overnight') setFOvernight(effOvernight === true ? false : effOvernight === false ? null : true);
    if (k === 'mode') setFTravelMode(effTravelMode === 'drive' ? 'fly' : effTravelMode === 'fly' ? 'mixed' : effTravelMode === 'mixed' ? null : 'drive');
  };
  const openRow = (r) => {
    if (r.cycle) { cycle(r.cycle); return; }
    setCreateEdit(createEdit === r.edit ? null : r.edit);
    if (r.edit === 'type') { setTypeOpen(true); setTypeQuery(''); }
  };

  // The occasion list: the type's own name (11/20/2026), so "Watch Party"
  // never reads "Watch" (owner, 12/1/2026).
  const typeChip = (t) => (
    <button key={t} className="chip" aria-pressed={effType === t} onClick={() => { pickType(t); setCreateEdit(null); }}>{t}</button>
  );
  const typeBrowser = (
    <div className="typebrowser">
      <input className="field" style={{ maxWidth: 'none' }} placeholder="Search occasions — bbq, boil, sweet 16…"
        value={typeQuery} onChange={e => setTypeQuery(e.target.value)} aria-label="Search occasions" />
      {typeMatches ? (
        <div className="chips" style={{ marginTop: 'var(--sp-3)' }}>
          {typeMatches.length ? typeMatches.map(typeChip)
            : <p className="grounding">{noMatchLine(typeQuery)}</p>}
        </div>
      ) : browseAllTypes ? (
        TYPE_GROUPS.map(([group, list]) => (
          <div key={group} className="shelf-wrap">
            <div className="shelf-label">{group}</div>
            <div className="shelf">{list.map(typeChip)}</div>
          </div>
        ))
      ) : (
        <>
          <div className="chips" style={{ marginTop: 'var(--sp-3)' }}>{QUICK_TYPES.map(typeChip)}</div>
          <button type="button" className="create-more" onClick={() => setBrowseAllTypes(true)}>See every occasion ›</button>
        </>
      )}
    </div>
  );

  const editor = (key) => {
    if (key === 'type') return typeBrowser;
    if (key === 'count') return (
      <div className="chips hc-row">
        {[10, 18, 30, 50, 75, 120].map(n => (
          <button key={n} className="chip" aria-pressed={effGuests === n} onClick={() => { setFGuests(n); setCreateEdit(null); }}>~{n}</button>
        ))}
      </div>
    );
    if (key === 'date') return (
      <AskColumn style={{ gap: 6 }}>
        {parsed.monthYear && !fDate && (() => {
          // A month + year is a real signal, never precise enough to commit
          // alone: real Saturdays as OPTIONS, never one day guessed silently.
          const { year, month, label } = parsed.monthYear;
          const sats = [];
          const d = new Date(year, month, 1);
          while (d.getMonth() === month) {
            // LOCAL format, not toISOString (UTC): east of Greenwich the UTC
            // slice writes a Saturday as Friday's date.
            if (d.getDay() === 6) sats.push(localISO(d));
            d.setDate(d.getDate() + 1);
          }
          return (
            <>
              <p className="grounding create-flush">Got {label} — pick a Saturday, or set the exact day below.</p>
              <div className="chips">
                {sats.map(s => (
                  <button key={s} className="chip" onClick={() => setFDate(s)}>
                    {new Date(s + 'T12:00:00').toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' })}
                  </button>
                ))}
              </div>
            </>
          );
        })()}
        <label className="field-lbl">
          <span>{effEndDate ? 'First day' : 'Event date'}</span>
          <input className="field" type="date" value={effDate} onChange={e => setFDate(e.target.value)} />
        </label>
        {effDate && dstatC.status !== 'ok' && (
          <p className={'grounding' + (dstatC.blocking ? '' : ' warn-note')} style={dstatC.blocking ? { color: 'var(--danger)' } : undefined}>{dstatC.reason}</p>
        )}
        {/* THE LAST DAY (2026-09-27): a span she typed survives a corrected
            start, and has a field to come back to. Shown once a span is in
            play; "Runs more than one day?" is the quiet way in otherwise. */}
        {effDate && (effEndDate || fEndDate !== '' || saidOvernight) ? (
          <>
            <label className="field-lbl" style={{ marginTop: 'var(--sp-2)' }}>
              <span>Last day</span>
              <input className="field" type="date" value={effEndDate} min={effDate} onChange={e => setFEndDate(e.target.value)} />
            </label>
            {effEndDate && effEndDate <= effDate && (
              <p className="grounding warn-note">
                The last day needs to be after {new Date(effDate + 'T12:00:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}.
              </p>
            )}
          </>
        ) : effDate ? (
          <button type="button" className="create-more" onClick={() => setFEndDate(effDate)}>Runs more than one day?</button>
        ) : null}
      </AskColumn>
    );
    if (key === 'name') return (
      <div className="hc-row">
        <input className="field" placeholder="Who’s it for?" value={effName} onChange={e => setFName(e.target.value)} aria-label="Who is it for" />
      </div>
    );
    if (key === 'city') return (
      <AskColumn style={{ gap: 6 }}>
        {/* CityField, not a bare input (2026-07-23): the shared suggestion list. */}
        <CityField value={fCity || effCityText} onChange={v => setFCity(v)} onPick={v => setFCity(v)}
          placeholder="Street, city, state — a ZIP, or City, Country" ariaLabel="Town or ZIP" />
        <p className="grounding create-flush">The town is how weather and maps find the place — it rides into the plan from day one. A resort or hall goes under Venue; outside the US, add the country: Cancún, Mexico.</p>
      </AskColumn>
    );
    if (key === 'budget') {
      // PROPOSE-DON'T-ASK (2026-07-22): the same estimator and TierRow atoms
      // as every other budget surface, grounded in the type and count on
      // screen; no type yet leaves the honest custom field alone.
      const estC = (() => {
        try {
          return effType ? estimateTotalRange({ type: effType, guestCount: effGuests, date: effDate || undefined, isDestination: effIsDestination, nights: spanNights({ date: effDate, endDate: effEndDate }) }) : null;
        } catch { return null; }
      })();
      // The choices and the lit one are the budget question's own (lib/budgetChoices), read for the plan this would be.
      const bcC = estC ? budgetChoices({
        type: effType, date: effDate || undefined, endDate: effEndDate || undefined, isDestination: effIsDestination,
        guestEstimate: effGuests, guestCountSource: (fGuests ?? parsed.guests) != null ? 'host' : 'playbook-typical',
      }) : null;
      const optsC = bcC ? bcC.choices : [];
      const fmtC = (n) => '$' + Number(n).toLocaleString();
      return (
        <AskColumn style={{ gap: 8 }}>
          {optsC.map((c) => (
            <TierRow key={c.key}
              label={c.label}
              amount={fmtC(c.amount)}
              selected={effBudget === c.amount}
              pick={c.lit}
              onClick={() => { setOwnBudget(null); setAnswered(null); setFBudget(c.amount); setCreateEdit(null); }}
              ariaLabel={c.label + ' ' + fmtC(c.amount)} />
          ))}
          <input className="field" type="text" inputMode="decimal" autoComplete="off" placeholder="Your own number"
            value={ownBudget ?? fBudget ?? (parsed.budget ?? '')}
            onChange={e => { const v = e.target.value; const n = typedMoney(v); setOwnBudget(v); setAnswered(null); setFBudget(n === '' || n === null ? null : Math.round(n)); }}
            aria-label="Total budget" />
          {ownBudget != null && typedMoney(ownBudget) === null ? <p className="grounding create-flush" role="alert">{MONEY_HINT}</p> : null}
          {estC && (
            <p className="grounding create-flush">
              For {effGuests} at a {String(effType).toLowerCase()}: lean runs about {fmtC(estC.lowTotal)}, all-out about {fmtC(estC.highTotal)}.{estC.destinationAdjusted ? ' These ranges run wider because guests are traveling in.' : estC.nightsAdjusted ? ' Food and drinks for the extra days are in these numbers.' : (effEndDate ? ' That prices the main day — a multi-day stretch adds food and drinks for each extra day.' : '')}
            </p>
          )}
          {/* The create page prices with no area, so its sizes are always national (4.14). */}
          {estC && <p className="grounding create-flush" data-national>{NATIONAL_NOTE}</p>}
        </AskColumn>
      );
    }
    return null;
  };

  // SMALL INTAKE (Figma 626:78, 2026-07-23): three taps compose the same
  // sentence the host would have typed, into the same parser path.
  const intake = () => {
    const OCCS = ['Birthday', 'Cookout', 'Retirement', 'Graduation', 'Reunion', 'Something else'];
    const COUNTS = [['10-ish', 10], ['25', 25], ['50', 50], ['75+', 75]];
    const pick = intakePick;
    const setP = (k, v) => setIntakePick(prev => ({ ...prev, [k]: prev[k] === v ? null : v }));
    const canBuild = !!(pick.occ || pick.count);
    const build = () => {
      const bits = [];
      if (pick.occ) bits.push(pick.occ.toLowerCase());
      if (pick.count) bits.push((pick.occ ? 'for ' : 'party for ') + pick.count);
      let out = bits.join(' ');
      // 'this month' is the parser's own vocabulary: real Saturdays as options.
      if (pick.when === 'month') out += ' this month';
      if (pick.when === 'date' && pick.date) {
        const d = new Date(pick.date + 'T12:00:00');
        if (!isNaN(d)) out += ' ' + d.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
      }
      setIntakeOpen(false);
      setSmartText(out);
      setFType(null); setCreateEdit(null);
    };
    // THE REST OF THE CATALOG. Every HOST_TYPE's lowercase name parses back to itself (test/everyKindInTheListIsHeard), so a pick
    // composes the same sentence the six chips do and the three questions go on.
    if (moreKinds) {
      return (
        <div className="create-intake" data-more-kinds>
          <div className="create-q">Pick the closest kind of event</div>
          {TYPE_GROUPS.map(([group, list]) => (
            <div key={group}>
              <div className="shelf-label">{group}</div>
              <div className="chips">
                {list.map(t => (
                  <button key={t} className="chip" aria-pressed={pick.occ === t}
                    onClick={() => { setIntakePick(prev => ({ ...prev, occ: t })); setMoreKinds(false); }}>{t}</button>
                ))}
              </div>
            </div>
          ))}
          <button className="create-more" data-own-words onClick={() => {
            // The text-field escape: the cursor goes in INSIDE the tap (a phone keyboard opens only for a focus() made in the tap
            // itself, not from a timer after it) through the one landing.
            landOn(document.getElementById('smart-text-input'));
            setMoreKinds(false); setIntakeOpen(false);
          }}>Describe it in my own words</button>
          <button className="create-more" data-short-list onClick={() => setMoreKinds(false)}><Glyph name="chevron" back size={12} /> Back to the short list</button>
        </div>
      );
    }
    return (
      <div className="create-intake">
        <div className="create-q">What’s the occasion?</div>
        <div className="chips">
          {pick.occ && !OCCS.includes(pick.occ) && (
            <button className="chip" aria-pressed="true" data-picked-kind onClick={() => setP('occ', pick.occ)}>{pick.occ}</button>
          )}
          {OCCS.map(o => (
            <button key={o} className="chip" aria-pressed={pick.occ === o}
              onClick={() => {
                // 'Something else' opens the REST of the catalog (TYPE_GROUPS, the one list the type browser also reads) in
                // place of these six (owner 12/17/2026: it used to just close the questions and look like nothing happened).
                if (o === 'Something else') { setMoreKinds(true); return; }
                setP('occ', o);
              }}>{o}</button>
          ))}
        </div>
        <div className="create-q">About how many people?</div>
        <div className="chips">
          {COUNTS.map(([l, v]) => (
            <button key={l} className="chip" aria-pressed={pick.count === v} onClick={() => setP('count', v)}>{l}</button>
          ))}
        </div>
        <div className="create-q">When?</div>
        <div className="chips">
          <button className="chip" aria-pressed={pick.when === 'month'} onClick={() => setP('when', 'month')}>This month</button>
          <button className="chip" aria-pressed={pick.when === 'date'} onClick={() => setP('when', 'date')}>Pick a date</button>
          <button className="chip" aria-pressed={pick.when === null || pick.when === 'none'} onClick={() => setP('when', 'none')}>Not sure yet</button>
        </div>
        {pick.when === 'date' && (
          <input type="date" className="field" style={{ maxWidth: 200, fontSize: 'var(--t-input)' }}
            value={pick.date} onChange={e => setIntakePick(prev => ({ ...prev, date: e.target.value }))} aria-label="Event date" />
        )}
        <p className="grounding create-flush">Rough is fine — everything can change later.</p>
        <button className="cta create-build" disabled={!canBuild} onClick={build}>Build my plan</button>
        <button className="create-more" onClick={() => setIntakeOpen(false)}><Glyph name="chevron" back size={12} /> Back to just telling me</button>
      </div>
    );
  };

  let dropped = [];
  // The readers creation uses (heardMustHaves, heardStayStyle, heardAccessNeeds)
  // are passed through clausesNotUsed, so a clause they consumed is never
  // listed as dropped (2026-10-18, Sprint 0 P1-3).
  if (!empty) { try { dropped = clausesNotUsed(smartText, createAnswers); } catch { dropped = []; } }
  if (memorialOpen) dropped = dropped.filter((c) => !/\bpass(?:ed|ing)\b/i.test(c));
  const vendorLine = empty ? null : vendorRolesLine(heardVendorIntents(smartText));

  return (
    <div className={'create-stage' + (empty ? ' centered' : ' has-heard') + (!empty && effType ? ' has-submit' : '')}>
      <div className="create-head">
        {/* A WAY BACK (P1-1): Create opened over a plan of hers keeps it one tap away. */}
        {eventIsTheHostsOwn && (
          <button className="mini" data-back-to-plan onClick={() => setStage(landingStage({ event, ownPlan: true, now: new Date() }))}
            style={{ alignSelf: 'flex-start', marginBottom: 'var(--sp-2)' }}>
            ‹ Back to my plan
          </button>
        )}
        <h1 className="mega create-prompt">What are we planning?</h1>
        {/* The three the plan cannot start without, and an honest promise
            (2026-10-06): it says what it could not use, it does not "take it
            from there". */}
        <p className="create-sub">The occasion, roughly how many, and when — I’ll tell you what I couldn’t use.</p>
        {empty && <p className="grounding">Like “{exampleSentenceFor(arrival)}”.</p>}
        {/* RETURN SUBMITS, WITH THE BUTTON'S OWN GUARD (2026-10-06): no back
            door around the date block. It never adds a line to her sentence. */}
        <div className="create-inputrow">
          <textarea
            ref={fieldRef}
            id="smart-text-input"
            className="field"
            rows={1}
            placeholder={listening ? 'Listening…' : 'Try: crab feast for 20, Aug 2'}
            value={smartText}
            onChange={e => { setSmartText(e.target.value.replace(/\n/g, ' ')); setFType(null); setCreateEdit(null); }}
            onKeyDown={e => {
              if (e.key !== 'Enter') return;
              e.preventDefault();
              if (clash) { e.currentTarget.blur(); return; }   // close the keyboard so the question is seen (12/25/2026)
              if (!effType) return;                    // nothing to assemble yet
              if (effDate && dstatC.blocking) return;  // the button is disabled here
              assemble();
            }}
            enterKeyHint="go"
            aria-label="Describe your event"
          />
        </div>
        {/* VOICE IS A QUIET DOOR, NOT THE FIELD'S SUBMIT (2026-10-06). It retires
            once there is text — but never while listening, or a live microphone
            would lose its only off switch (2026-10-07). */}
        {(empty || listening) && speechCtor() && (
          <button className="voice-door" onClick={() => listening ? stopVoice() : startVoice()} aria-pressed={listening}>
            <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor"
              strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" focusable="false">
              <path d="M12 2a3 3 0 0 0-3 3v7a3 3 0 0 0 6 0V5a3 3 0 0 0-3-3z" />
              <path d="M19 10v2a7 7 0 0 1-14 0v-2" />
              <line x1="12" y1="19" x2="12" y2="22" />
              <line x1="8" y1="22" x2="16" y2="22" />
            </svg>
            {listening ? 'Listening… tap to stop' : 'Or speak it instead'}
          </button>
        )}
        {voiceNote && <p id="voice-status" className="grounding" role="status" aria-live="polite">{voiceNote}</p>}
        {MIC_DEBUG && <p id="mic-check" className="grounding" style={{ wordBreak: 'break-word' }}>{micLine}</p>}
        {empty && !intakeOpen && (
          <>
            <button className="intake-door" onClick={() => setIntakeOpen(true)}>Answer a few quick questions instead ›</button>
            <p className="grounding create-get">You get a real plan — guests, food, budget, the day. Change anything.</p>
          </>
        )}
        {empty && intakeOpen && intake()}
        {/* NOTHING NAMED THE OCCASION: ask for it, with the reason, before
            anything else — the checklist, risks and food all follow from it. */}
        {!empty && !effType && (
          <div className="create-ask">
            <h2 className="create-h">Which occasion is it?</h2>
            <p className="grounding create-flush">{parsed && parsed.noPlanFor
              ? `We have no plan for this yet: ${parsed.noPlanFor}. Pick the closest occasion, then change what does not fit.`
              : parsed && parsed.typeHeard
              ? `We did not guess one because you said “${String(parsed.typeHeard).toLowerCase()}”, which names no kind of event. Pick it — the checklist, the risks and the food all follow from it.`
              : 'Nothing in your words named one, so pick it — the checklist, the risks and the food all follow from it.'}</p>
            {typeBrowser}
          </div>
        )}
        {ask && (
          <div className="create-ask" data-which-day>
            <h2 className="create-h">{ask.heading}</h2>
            <p className="grounding create-flush">{ask.reason}</p>
            <div className="chips hc-row">
              {ask.days.map(d => (
                <button key={d.iso} type="button" className="chip" onClick={() => answerDay(d.iso)}>{d.label}</button>
              ))}
            </div>
          </div>
        )}
        {!empty && asks.map(q => (   // stays up, her answer lit, so a wrong tap can be taken back
          <div key={q.key} className="create-ask" data-ask={q.key}>
            <h2 className="create-h">{q.heading}</h2>
            <div className="chips hc-row">
              {q.answers.map(a => (
                <button key={a.label} type="button" className="chip" aria-pressed={createAnswers[q.key] === a.value} onClick={() => answerAsk(q.key, a.value)}>{a.label}</button>
              ))}
            </div>
          </div>
        ))}
        {share && (
          <div className="create-ask" data-whole-or-share>
            <h2 className="create-h">{share.heading}</h2>
            <div className="chips hc-row">
              {share.answers.map(a => (
                <button key={a.label} type="button" className="chip" onClick={() => { setAnswered({ amount: asked, each: !!a.each }); if (!a.each) setFBudget(a.budget); }}>{a.label}</button>
              ))}
            </div>
          </div>
        )}
      </div>

      {!empty && (
        <section className="heard-panel" aria-labelledby="heard-h">
          <h2 id="heard-h" className="create-h">What I heard</h2>
          <div data-heard>
            {rows.map(r => {
              const inner = (
                <>
                  <span className="heard-t">{r.label}</span>
                  <span className={'heard-v' + (r.bad ? ' bad' : r.unset ? ' unset' : '')}>
                    {r.value}
                  </span>
                </>
              );
              const open = !!r.edit && createEdit === r.edit && !(r.edit === 'type' && !effType);
              return (
                <React.Fragment key={r.key}>
                  {r.readOnly
                    ? <div className="heard-row" data-heard-row={r.key}>{inner}</div>
                    : <button type="button" className="heard-row" data-heard-row={r.key} onClick={() => openRow(r)}
                        {...(r.edit ? { 'aria-expanded': open } : {})}>{inner}</button>}
                  {open && <div className="heard-editor" ref={revealAboveBar}>{editor(r.edit)}</div>}
                </React.Fragment>
              );
            })}
          </div>
        </section>
      )}

      {!empty && (
        <div className="create-notes">
          {/* A GUESSED OCCASION IS DECLARED (2026-09-23): a typo or a bare
              "party" lands on Birthday; say so, one tap from correction. */}
          {parsed && parsed.typeBasis === 'milestone' && effType && parsed.milestone && (
            <p className="grounding">
              Reading this as a <strong className="honey">{String(effType).toLowerCase()}</strong> from “{parsed.milestone}” —
              nothing else named the occasion. If that’s not it, change it above: the checklist,
              the risks and the food all follow from it.
            </p>
          )}
          {vendorLine && <p className="grounding">{vendorLine}</p>}
          {/* WHAT WE DID NOT USE: handed back so she carries it, measured by
              the parser itself so a read clause is never listed. */}
          {dropped.length > 0 && (
            <div className="create-dropped">
              <h2 className="create-h">Didn’t make it into the plan</h2>
              <p className="create-quotes">{dropped.map((d, i) => <span key={d}>{i ? ' · ' : ''}“{d}”</span>)}</p>
              <p className="grounding create-note">
                Kept in your description, but the plan won’t act on {dropped.length === 1 ? 'it' : 'them'} yet. Handle {dropped.length === 1 ? 'it' : 'them'} yourself.
              </p>
            </div>
          )}
        </div>
      )}

      {!empty && effType && (
        /* PINNED, because the stack above it grows with the sentence (2026-10-07):
           sticky, a direct child of the stage so it has the stage's travel. From
           1280 wide it sits at the foot of the panel instead. */
        <div className="create-submitbar" data-kb-pin>
          {/* A DISABLED BUTTON SAYS WHY, right above it (run 2, R2-3). */}
          {blocked && <p className="grounding create-why" role="alert">{dstatC.reason}</p>}
          {parsed.endTime && <p className="grounding" data-create-end>{endTimeLine({ endTime: parsed.endTime })}</p>}
          {effDate && parsed.rainDate > effDate && <p className="grounding" data-create-rain>{rainRow(parsed.rainDate)}</p>}
          <button className="cta big" data-kb-key onClick={assemble} disabled={blocked}
            style={blocked ? { opacity: .45, cursor: 'not-allowed' } : undefined}>
            Put my plan together
          </button>
          <p className="grounding create-planline">
            {effGuests ? planLine(shown, effGuests, fGuests == null && parsed.guests == null) : ''}
            {expectC ? ` — likely ${likelyAttendancePhrase(expectC)} make it.` : ''}
            {!effDate && parsed.impossibleDate ? ` “${parsed.impossibleDate.trim()}” isn’t a day on the calendar, so there’s no date yet — the plan will ask.` : !effDate ? ' No date yet is fine — the plan will ask.' : ''}
          </p>
          {/* MODEL D disclosure: informs, never sells; null while billing is dormant. */}
          {(() => {
            let line = null;
            try {
              line = creationDisclosure(passVerdictAtCreation(
                { id: 'cust-draft', isDestination: !!effIsDestination, date: effDate || null, endDate: effEndDate || null, type: effType },
                customs), devicePassPriceCents());
            } catch { line = null; }
            return line ? <p className="grounding create-note">{line}</p> : null;
          })()}
        </div>
      )}
    </div>
  );
}
