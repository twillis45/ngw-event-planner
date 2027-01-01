// ─── AFTER (stage 'after') ─────────────────────────────────────────────────────
// Moved out of HostShellV2.jsx unchanged (Wave 3, frozen spec 12/1/2026, §1c):
// the hero, the money, guests waiting, how many came, thank-yous & gifts, the
// recap for guests and the lesson for next time. Everything it reads or writes
// is the shell's own (state, writers, sheets), passed in; nothing here keeps a
// second copy of a fact.
import { tippable, tipAfterLabel, tipAfterWords } from '@app/lib/tips';
import { NATIONAL_SHORT } from '@app/lib/nationalNote';
import { useLayoutEffect, useRef } from 'react';
import { isSolemnEvent } from '@app/lib/solemn';
import { mourningPlan } from '@app/lib/mourningPlans';
import { isCalledOff, offHeadline } from '@app/lib/offState';
import { whyOff, WhyOff } from './whyOff.jsx';
import AfterGuestLines from './AfterGuestLines.jsx';
import { EAT_OUT } from '@app/lib/stayTypes';
import { planHeadroomLine, expectedHeadroom, afterSpendVerdict } from '@app/lib/budgetCopy';
import { moneyFigures, moneyText, expectedLabel } from '@app/lib/moneyFigures';
import { formatMoney } from '@app/lib/currency';
import { mealsNotPricedLine } from '@app/lib/hostSpending';
import { applyReconciliation, isReconciled } from '@app/lib/hostIntel';
import { BRAND } from '@app/lib/brand';
import { giftCashTotal, isAbsentGiver } from '@app/lib/giftLog';
import { plusOneCount } from '@app/lib/plusOneCount';
import { draftRecap } from '@app/lib/doItForMe';
import { setLesson, getLesson } from '@app/lib/eventMemory';
import PartPage, { PartRows } from '@app/guestsKit/PartPage.jsx';
import { partPath } from '@app/lib/partPath';
import { AFTER_PART, afterPathState, afterStepFor } from '@app/lib/afterPart';
import '@app/guestsKit/kit.css';
import './guestsKitSkin.css';
import { Glyph } from './glyphs';
import { neuOn } from './neuMode.js';
import NeuAfterPage from './NeuAfterPage.jsx';
import { coveredByBar } from './coveredByBar.js';
import { MONEY_HINT, typedMoney } from '@app/lib/vendorMoney';

// A money row is an estimate when the plan priced it (not a vendor, her own
// line, a priced crab order or a chosen stay).
const rowIsEst = (r) => r.source === 'estimate' && !['crabs', 'lodging'].includes(r.kind);

// The page's own blocks, shared by the stage as it is today (AfterStage) and by
// After as a path (AfterPartPage, ?parts=new). `ui` says how a block is framed:
// its heading, its card, and whether the thank-yous door is the lit button.
// One source for every control, so the two never drift.
// The headroom line under After's headline (lib/budgetCopy planHeadroomLine),
// or what there is to say without a budget. One expression for both pages.
// Headroom and overage are BOTH derived from `committed`, so when committed is
// part guess so are they (app-wide estimate pass, 2026-07-29). ONE FIGURE WITH
// THE TOTAL BELOW (Renna audit P0-15): planHeadroomLine reads the figure the
// total row prints.
const headroomLine = (money, spend, isPast) => (money.planned
  ? planHeadroomLine(money, isPast)
  // Booked vendors with no price are not "nothing to settle" (live hunt item 5).
  : ((spend.unpricedBooked || []).length
    ? 'No budget yet — ' + spend.unpricedBooked.map(x => x.name).join(', ') + ' ' + (spend.unpricedBooked.length === 1 ? 'has' : 'have') + ' no price on record, so there’s nothing to total yet.'
    : 'No budget yet — nothing to settle up when it’s over.'));

// The writers both pages call: the final headcount (applyReconciliation onto
// profile.hostIntelligence, once per event) and the lesson (setLesson).
function writers(p) {
  const { event, profile, guests, toast, patchEvent, patchProfile, lessonDraft } = p;
  // `value` is the depth look's keypad (NeuAfterPage); every other caller hands this a click event and the field is read.
  const recordTurnout = (value) => {
    const planned = guests || 0;
    const el = document.getElementById('v2-actual-attendance');
    // An empty field is not a count: Number('') is 0, and recording that
    // nobody came would size the next plan from 0 (12/2/2026).
    const typed = String((typeof value === 'number' || typeof value === 'string') ? value : ((el && el.value) || '')).trim();
    if (!typed) { toast('Add a count.'); if (el) el.focus(); return; }
    const actual = Number(typed);
    if (!Number.isFinite(actual) || actual < 0) { toast('The real headcount — a number.'); return; }
    try {
      const entry = { eventId: event.id, date: (event.date && String(event.date).slice(0, 10)) || undefined, attendance: { planned, actual } };
      const before = profile && profile.hostIntelligence;
      // A count recorded already is CHANGED, not added: applyReconciliation replaces the event's own observation in place (once per
      // event, never counted twice), so correcting from the current store equals recording the right number the first time.
      const again = isReconciled(profile, event.id);
      patchProfile({ hostIntelligence: applyReconciliation(before, entry) });
      // The count is the host's own number, once per event, so a wrong one has to be fixable: Undo puts the profile back and
      // the stepper returns (owner ruling: "once per event" holds; an undone record is not a record).
      toast(again ? `Count changed to ${actual}.` : `Recorded — ${BRAND.short} learns from the real number.`,
        { label: 'Undo', fn: () => patchProfile({ hostIntelligence: before }, again ? 'Count put back.' : 'Count cleared.') });
    } catch { toast('Couldn’t record it.'); }
  };
  const saveLesson = () => patchEvent({ lessons: setLesson(event, lessonDraft).lessons },
    lessonDraft.trim() ? 'Saved — it’ll come back when you plan the next one.' : 'Note cleared.');
  return { recordTurnout, saveLesson };
}

function blocks(p, ui) {
  const {
    event, profile, isPast, money, spend, guests, fmt, setSheet, hostRowsGo,
    toast, patchEvent, writeGuest, giftsAsked, albumAsked,
    recapDraft, setRecapDraft, albumDraft, setAlbumDraft, recapPreview, setRecapPreview, lessonDraft, setLessonDraft,
    guestPhotoList, guestQuestionsWaiting,
  } = p;
  const { recordTurnout, saveLesson } = writers(p);
  // A day of mourning owes no thank-you, so none is offered (review of audit 2.1). Gifts are still logged.
  const noThankYous = !!(mourningPlan(event) || {}).noThankYous;
  return {
    money: (<>
      {/* HOST MODEL (Rule 4): the money reads as ONE number plus where
          the plan priced it — never planner category rows. */}
      {(money.committed > 0 || money.planned > 0) && (
        <>
          <ui.Head t="The money" when={'from your plan'} />
          <ui.Card plain>
            {/* Same row-level CTA rule as the live Budget sheet — tapping
                "Food, drinks & supplies" here opens the same food/shopping sheet for
                reference, even after the event. Used to be inert divs
                (cursor:default, no onClick) — the one thing on this whole
                screen you couldn't tap into. */}
            {hostRowsGo().map(r => (
              // .line-go (styles.css): the row's button reset and its touch
              // floor (audit 2 lane F P1-5).
              <button key={r.label} className="line line-go"
                onClick={r.go} aria-label={'Open ' + r.label}>
                <span>{r.label} <Glyph name="chevron" size={12} className="chev" style={{ position: 'static', color: 'var(--faint)' }} /></span>
                {/* One mark, after the figure, from the row's source (budget audit
                    class F, 12/5/2026): a booked vendor's price is not a guess. */}
                <span className="amt">{fmt(r.got)} <span className="of">of {formatMoney(r.est, { estimate: rowIsEst(r) })}{rowIsEst(r) ? ' est.' : ''}{rowIsEst(r) && spend.areaPrices === false ? ' · ' + NATIONAL_SHORT : ''}</span></span>
              </button>
            ))}
            {/* Same missing-on-purpose food row as the Budget sheet — this
                block renders the identical hostRowsGo() and would
                otherwise just drop Food, drinks & supplies and Supplies silently. */}
            {spend.foodUnpriced ? (
              <p className="grounding" style={{ margin: '6px 0 0' }}>
                Food is not in this total — with no kitchen, {EAT_OUT}, and this app
                only has grocery prices.
              </p>
            ) : null}
            {spend.mealsUnpriced > 0 ? (
              <p className="grounding" style={{ margin: '6px 0 0' }}>
                {mealsNotPricedLine(spend.mealsUnpriced)}: meals cooked in, or a breakfast or lunch out, have no price here.
              </p>
            ) : null}
            {tipRowsFor(p).map((r) => (
              <button key={r.key} type="button" className="line line-go" data-tip-after onClick={r.go}>
                <span>{r.label}</span><span className="amt">{r.val}</span>
              </button>
            ))}
            <div className="line total">
              <span>{isPast ? 'Recorded spent' : expectedLabel(moneyFigures(money), 'Expected total')}</span>
              <span className={'amt' + (money.planned && (isPast ? afterSpendVerdict(money).state === 'inside' : expectedHeadroom(money) != null && expectedHeadroom(money) >= 0) ? ' under' : '')}>
                {/* The estimated rows above say "est."; this total is the
                    sum of them, so it wears the marker too (app-wide
                    estimate pass 2026-07-29) — a total is not firmer than
                    its parts. Suppressed once the event is past, where
                    "Spent, all in" is real money, not a projection. */}
                {isPast ? fmt(money.spent) : moneyText(moneyFigures(money), 'expected')}{money.planned ? ' · against ' + fmt(money.planned) : ''}
              </span>
            </div>
          </ui.Card>
        </>
      )}
    </>),
    lines: (<>
      {/* Waiting on her from guests, where she lands after the day. */}
      {isPast && <AfterGuestLines guestPhotoList={guestPhotoList} guestQuestionsWaiting={guestQuestionsWaiting} setSheet={setSheet} />}
    </>),
    turnout: (<>
      {/* The final number — teaches attendance learning (INTEL R1).
          Production contract verbatim: applyReconciliation entry
          {eventId, date, attendance:{planned, actual}} onto
          profile.hostIntelligence. Once per event; past events only. */}
      {isPast && (() => {
        const done = (() => { try { return isReconciled(profile, event.id); } catch { return false; } })();
        const planned = guests || 0;
        if (!planned) return null;
        if (done) return (
          <p className="grounding" style={{ marginTop: 'var(--sp-3)' }}>Turnout recorded — the next plan sizes smarter for it.</p>
        );
        return (
          <>
          <ui.Head t="How many came?" when={planned + ' planned'} />
          <ui.Card>
            <label className="of" htmlFor="v2-actual-attendance" style={{ display: 'block', marginBottom: 'var(--sp-1)' }}>The final number</label>
            <div className="actions-row" style={{ alignItems: 'center', marginTop: 0 }}>
              <input className="field" type="number" min="0" style={{ maxWidth: 110, fontSize: 'var(--t-input)' }}
                placeholder={String(planned)} aria-label="Actual attendance" id="v2-actual-attendance" />
              <span className="of">of {planned} planned</span>
              <button className="mini" onClick={recordTurnout}>Record it</button>
            </div>
            <p className="grounding" style={{ margin: 'var(--sp-2) 0 0' }}>One number, once. Your next plan sizes the food and chairs from it.</p>
          </ui.Card>
          </>
        );
      })()}
    </>),
    gifts: (<>
      {/* Thank-yous & gifts — per-guest flags on the SAME roster rows the
          wrap-up meter reads (phaseProgress post_event counts
          thankYouSent), so thanking someone literally moves the meter. */}
      {(isPast || giftsAsked) && (event.guests || []).some(g => g && String(g.name || '').trim()) && (() => {
        const all = (event.guests || []).map((g, i) => ({ g, i })).filter(x => x.g && String(x.g.name || '').trim());
        const yesIdx = all.filter(x => x.g.rsvp === 'Yes');
        // THE GIFT LOG (owner pick A, 11/21/2026): a received gift takes
        // what it was and the cash or card amount, on the same row; guests
        // who said No or Maybe join "Couldn't come, sent a gift" from the
        // + chips. One list of people, never a second log.
        const absent = all.filter(x => isAbsentGiver(x.g) && x.g.giftReceived);
        const couldAdd = all.filter(x => isAbsentGiver(x.g) && !x.g.giftReceived && ['No', 'Maybe'].includes(x.g.rsvp));
        const thanked = yesIdx.filter(x => x.g.thankYouSent === true).length;
        const cash = giftCashTotal(event);
        const row = ({ g, i }) => (
          <div key={i} data-gift-row={g.id || i} style={{ borderTop: '1px solid var(--line-soft)', padding: 'var(--sp-2) 0' }}>
            <div className="actions-row after-gift-line">
              <span className="after-gift-name">{g.name}{plusOneCount(g) ? <span className="of"> +{plusOneCount(g)}</span> : null}</span>
              <span className="after-gift-flags">
                <button className="mini" aria-pressed={g.giftReceived ? 'true' : 'false'} style={g.giftReceived ? { color: 'var(--ok)', background: 'var(--ok-tint)' } : undefined}
                  onClick={() => writeGuest(i, { giftReceived: !g.giftReceived }, null)}>
                  {g.giftReceived ? '✓ Gift received' : 'Gift received'}
                </button>
                {/* A RECORD, NOT A SEND (audit #12, owner E3 11/24/2026): the
                    thank-you run's own words. The toast offers Undo. */}
                <button className="mini" aria-pressed={g.thankYouSent ? 'true' : 'false'} style={g.thankYouSent ? { color: 'var(--ok)', background: 'var(--ok-tint)' } : undefined}
                  onClick={() => writeGuest(i, { thankYouSent: !g.thankYouSent }, g.thankYouSent ? `${g.name || 'Guest'} is not marked thanked.` : `Marked ${g.name || 'Guest'} thanked.`)}>
                  {g.thankYouSent ? '✓ Thanked' : 'Mark thanked'}
                </button>
              </span>
            </div>
            {g.giftReceived && (
              <div className="actions-row" style={{ marginTop: 'var(--sp-2)', flexWrap: 'nowrap' }}>
                <input className="field" style={{ flex: '1 1 auto', minWidth: 0, minHeight: 'var(--tap-min)', fontSize: 'var(--t-input)' }} maxLength={80}
                  placeholder="What it was" aria-label={'What ' + g.name + ' gave'} defaultValue={g.giftWhat || ''}
                  onBlur={(e) => { const v = e.target.value.trim(); if (v !== String(g.giftWhat || '')) writeGuest(i, { giftWhat: v }, null); }} />
                <input className="field" style={{ flex: '0 0 13ch', width: '13ch', minHeight: 'var(--tap-min)', fontSize: 'var(--t-input)' }} type="text" inputMode="decimal" autoComplete="off"
                  placeholder="$ cash/card" aria-label={'Cash or card amount from ' + g.name} defaultValue={Number(g.giftCash) > 0 ? String(g.giftCash) : ''}
                  onBlur={(e) => { const read = typedMoney(e.target.value); if (read === null) { toast(MONEY_HINT); return; } const n = Number(read); if (n !== (Number(g.giftCash) || 0)) writeGuest(i, { giftCash: n }, null); }} />
              </div>
            )}
          </div>
        );
        return (
          <div id="after-gifts" data-gift-log>
            <ui.Head t="Thank-yous & gifts" when={thanked + ' of ' + yesIdx.length + ' thanked'} />
            <ui.Card>
              {/* THE ONE DOOR TO THE THANK-YOUS (audit #11, #29; owner E1): the
                  run, one note at a time, each naming the gift. The stage's
                  one lit action. */}
              {ui.door && !noThankYous && <button className={ui.door} style={{ width: '100%' }} onClick={() => setSheet({ kind: 'thanks' })}>Write the thank-yous</button>}
              <p className="grounding" style={{ margin: 'var(--sp-2) 0 var(--sp-3)', textAlign: 'center' }}>One at a time. Each note names what they gave. You send it from your phone.</p>
              {yesIdx.map(row)}
              {absent.length > 0 && <div className="shelf-label" style={{ margin: 'var(--sp-3) 0 var(--sp-1)' }}>Couldn’t come, sent a gift</div>}
              {absent.map(row)}
              {couldAdd.length > 0 && (
                <>
                  <p className="grounding" style={{ margin: 'var(--sp-2) 0 6px' }}>A gift by mail, or from someone who couldn’t come:</p>
                  <div className="actions-row" style={{ flexWrap: 'wrap' }}>
                    {couldAdd.map(({ g, i }) => (
                      <button key={i} className="mini" style={{ minHeight: 'var(--tap-min)' }} onClick={() => writeGuest(i, { giftReceived: true }, null)}>+ {g.name}</button>
                    ))}
                  </div>
                </>
              )}
              <div className="line" data-gift-cash style={{ marginTop: 'var(--sp-2)' }}>
                <span>Cash and gift cards</span>
                <span className="amt">{fmt(cash.total)}{cash.from ? <span className="of"> from {cash.from}</span> : null}</span>
              </div>
              <p className="grounding" style={{ margin: 'var(--sp-2) 0 0' }}>Your record, not a bank. “Mark thanked” only checks them off here; it sends nothing.</p>
            </ui.Card>
          </div>
        );
      })()}
      {/* No named guests (a headcount plan): the thank-yous keep their one
          door, the run, which writes one note for everyone (owner E1). */}
      {isPast && ui.door && !noThankYous && !(event.guests || []).some(g => g && String(g.name || '').trim()) && (
        <>
          <ui.Head t="Thank-yous" />
          <ui.Card>
            <button className={ui.door} style={{ width: '100%' }} onClick={() => setSheet({ kind: 'thanks' })}>Write the thank-yous</button>
          </ui.Card>
        </>
      )}
    </>),
    recap: (<>
      {/* THE RECAP FOR GUESTS, PREVIEWED FIRST (audit #30, owner E2
          11/24/2026; REVERSED 12/12/2026 for the depth look, ?neu=1, where
          the drafted note is on the step and one tap publishes it with Undo:
          NeuAfterPage RecapStep. This older page still previews first):
          it goes on every guest's invite link, so nothing
          reaches it in one tap. Draft → preview → "Put it on the invite
          link". The host's note and a real album link only; blank ones
          never show (the recap never fabricates content). */}
      {(isPast || albumAsked) && (() => {
        const clean = albumDraft.trim();
        const albumOk = !clean || /^https?:\/\//i.test(clean);
        const dirty = recapDraft.trim() !== String(event.recapNote || '').trim() || clean !== String(event.albumUrl || '').trim();
        const live = !!(event.recapNote || event.albumUrl);
        const state = recapPreview ? 'preview' : live && !dirty ? 'on the invite link' : dirty ? 'not published' : 'not started';
        return (
          <>
            <ui.Head t="The recap for guests" when={state} />
            <ui.Card>
              {recapPreview ? (
                <div data-recap-preview>
                  <div className="shelf-label" style={{ margin: '0 0 var(--sp-2)' }}>What guests will see on the invite link</div>
                  <div className="recap-preview">
                    <div className="of" style={{ marginBottom: 'var(--sp-2)' }}>Preview · nothing is published yet</div>
                    {recapDraft.trim()
                      ? <p style={{ margin: '0 0 var(--sp-2)', whiteSpace: 'pre-wrap' }}>{recapDraft.trim()}</p>
                      : <p className="v-meta" style={{ margin: '0 0 var(--sp-2)' }}>No note.</p>}
                    {clean ? <span className="mini" aria-hidden="true">See the photos</span> : null}
                    {!recapDraft.trim() && !clean ? <p className="v-meta" style={{ margin: 0 }}>Guests see the invitation again.</p> : null}
                  </div>
                  <p className="grounding" style={{ margin: 'var(--sp-2) 0' }}>
                    {isPast ? 'Anyone who opens your invite link sees this, in place of the invitation.' : (isSolemnEvent(event) ? 'Anyone who opens your invite link sees this afterward.' : 'Anyone who opens your invite link sees this once the party’s over.')} You can change it or take it down any time.
                  </p>
                  <div className="actions-row" style={{ marginTop: 0 }}>
                    <button className="mini" data-recap-publish onClick={() => {
                      patchEvent({ recapNote: recapDraft.trim(), albumUrl: clean },
                        (recapDraft.trim() || clean) ? 'It’s on your invite link now.' : 'Recap taken down.');
                      setRecapPreview(false);
                    }}>{(recapDraft.trim() || clean) ? 'Put it on the invite link' : 'Take it down'}</button>
                    <button className="mini" onClick={() => setRecapPreview(false)}>Keep editing</button>
                  </div>
                </div>
              ) : (
                <>
                  {!isPast && <p className="grounding" style={{ margin: '0 0 var(--sp-3)' }}>{isSolemnEvent(event) ? 'On your invite link, guests see it afterward.' : 'On your invite link, guests see it once the party’s over.'}</p>}
                  <label className="of" htmlFor="v2-recap-note" style={{ display: 'block', marginBottom: 'var(--sp-1)' }}>A note to everyone</label>
                  <textarea id="v2-recap-note" className="field" style={{ maxWidth: 'none', minHeight: 52, resize: 'vertical', fontSize: 'var(--t-input)' }}
                    placeholder="For example: “What a day. Thank you all for coming.”"
                    value={recapDraft} onChange={e => setRecapDraft(e.target.value)} />
                  <label className="of" htmlFor="v2-recap-album" style={{ display: 'block', margin: 'var(--sp-3) 0 var(--sp-1)' }}>Photo album link</label>
                  <input id="v2-recap-album" className="field" style={{ maxWidth: 'none', fontSize: 'var(--t-input)' }}
                    type="url" inputMode="url" placeholder="Google Photos, iCloud, a shared drive…"
                    value={albumDraft} onChange={e => setAlbumDraft(e.target.value)} aria-label="Photo album link" />
                  {clean && !albumOk && (
                    <p className="grounding warn-note" style={{ margin: '4px 0 0' }}>Add the full link (starts with https://) so it opens for guests.</p>
                  )}
                  <div className="actions-row">
                    <button className="mini" onClick={() => { try { setRecapDraft(String((draftRecap(event, profile) || {}).body || '')); } catch { toast('Couldn’t draft it.'); } }}>Write it for me</button>
                    <button className="mini" data-recap-preview-open {...whyOff('why-recap-preview', !dirty || !albumOk, !albumOk ? 'Add the full link (starts with https://) first.' : 'Change the note or the link first.')} onClick={() => setRecapPreview(true)}>Preview what guests see</button>
                    <WhyOff id="why-recap-preview" off={!dirty || !albumOk}>{!albumOk ? 'Add the full link (starts with https://) first.' : 'Change the note or the link first.'}</WhyOff>
                  </div>
                  <p className="grounding" style={{ margin: 'var(--sp-2) 0 0' }}>
                    {live && !dirty ? 'This is on your invite link now.' : 'Nothing goes on the invite link until you’ve seen the preview.'}
                  </p>
                </>
              )}
            </ui.Card>
          </>
        );
      })()}
    </>),
    lesson: (<>
      {/* Event memory capture — writes event.lessons via the canonical
          setLesson (lib/eventMemory); recalled on Plan for the next
          same-type event. Past events only. Quiet, never lit (one lit
          action on After, audit #11). The carry-forward line replaces
          "What carries forward" (audit #34: no "foundation facts", no
          "wrap-up meter"). */}
      {isPast && (
        <>
          <ui.Head t="For next time" />
          <ui.Card>
            <label className="of" htmlFor="v2-lesson" style={{ display: 'block', marginBottom: 'var(--sp-1)' }}>The one thing you’d tell yourself</label>
            <textarea id="v2-lesson" className="field" style={{ maxWidth: 'none', minHeight: 58, resize: 'vertical', fontSize: 'var(--t-input)' }}
              placeholder="For example: two bags of ice per cooler wasn’t enough — get three"
              value={lessonDraft} onChange={e => setLessonDraft(e.target.value)} aria-label="Lesson for next time" />
            <div className="actions-row" style={{ marginTop: 'var(--sp-2)' }}>
              <button className="mini" disabled={lessonDraft.trim() === getLesson(event)}
                onClick={saveLesson}>
                {getLesson(event) ? 'Update it' : 'Save it'}
              </button>
              {getLesson(event) && lessonDraft.trim() === getLesson(event) && (
                <span className="of" style={{ color: 'var(--ok)' }}>on record</span>
              )}
            </div>
            <p className="grounding" style={{ margin: 'var(--sp-3) 0 0' }}>
              It comes back the next time you plan {event.type ? `${/^[aeiou]/i.test(String(event.type)) ? 'an' : 'a'} ${String(event.type).toLowerCase()}` : 'one of these'}. Your guest list, vendors and every money line above stay saved with this plan.
            </p>
          </ui.Card>
        </>
      )}
    </>),
  };
}

// The stage as it has been: old shell headings and cards, "Write the thank-yous" lit.
const LEGACY = {
  Head: ({ t, when }) => <div className="sect"><h2>{t}</h2><div className="rule" />{when != null && <span className="when">{when}</span>}</div>,
  Card: ({ plain, children }) => (plain
    ? <div className="card no-hover"><div className="card-head">{children}</div></div>
    : <div className="card no-hover"><div className="card-head" style={{ cursor: 'default' }}>{children}</div></div>),
  door: 'cta',
};

function LegacyAfter(p) {
  const { isPast, money, spend, elegantMode, ttHead, titleHead, setSheet, headerMenu } = p;
  const b = blocks(p, LEGACY);
  return (
    <section role="main">
      {/* Same day-of nav dead-end fix as the Day tab — see the comment
          on the liveDay day-sec branch above. After had the identical gap. */}
      {/* AFTER NAMES ITS EVENT, AND ITS TITLE IS THE SWITCHER (cohesion F,
          answering D's open question, 11/25/2026). A past plan lands on
          After, which had no event name and, on a phone or iPad, no way to
          another plan but back through Plan. It wears Plan's own title
          block: the same door (the title opens the events sheet), the same
          name, the Sample chip in its first row. Not a new surface. */}
      {elegantMode && (!headerMenu ? titleHead(null) : titleHead(
        <button className="ev-eyebrow tt-menu" onClick={() => setSheet({ kind: 'nav' })} aria-haspopup="true" aria-label="Menu">
          <span className="eb-menu" aria-hidden="true"><span /><span /><span /></span>
        </button>
      ))}
      {!(isPast && isSolemnEvent(event)) && <div className="eyebrow">{isPast ? 'Afterward' : 'Preview — how it’ll wrap up'}</div>}
      {/* Sans, not serif (font audit): After is an OPERATIONAL host-shell
          tab, so its hero matches Plan's "56 days" / the sheet heroes (the
          .mega sans display face). Serif stays reserved for the ceremonial
          /editorial surfaces — welcome gate, invite, the create Reveal. */}
      <h1 className="mega" style={{ fontSize: 'var(--t-display-xl)', lineHeight: 1.08 }}>
        {isSolemnEvent(event) ? 'Afterward.' : <>{isPast ? 'How it landed.' : 'How it’ll land.'}</>}
      </h1>
      <p className="mega-sub">
        {/* Headroom and overage are BOTH derived from `committed`, so when
            committed is part guess so are they (app-wide estimate pass,
            2026-07-29). Stating "$X of headroom" as a flat fact hid that
            the figure moves the moment a real price replaces a guess. */}
        {/* ONE FIGURE WITH THE TOTAL BELOW (Renna audit P0-15): it read
            "$3,410 of headroom" from what is spoken for, over an
            "Expected total $5,263 · against $5,000". lib/budgetCopy
            planHeadroomLine reads the figure that row prints. */}
        {headroomLine(money, spend, isPast)}
      </p>

      {b.money}
      {b.lines}
      {b.turnout}
      {b.gifts}
      {b.recap}
      {b.lesson}
    </section>
  );
}

// ─── AFTER AS A PATH (?parts=new; Wave 3, frozen spec 12/1/2026, §4b) ──────────
// #367's shape on a stage: one headline and one sentence, the money as rows
// (a row group, not a step: Q3), the page's own blocks in the path's order,
// then "Start to finish" folded, and one bottom button for the lit step
// (lib/afterPart AFTER_PART). The old stage's thank-yous door is a plain
// button here, so the bottom button is the one lit. The after-gifts route
// lights the thank-yous and after-album the recap (afterStepFor).
// On the path, the thank-yous door in the card is a plain button, and none at
// all while the thank-yous are the lit step (the bottom button is that door).
// ONE COMPONENT, NOT ONE PER RENDER (#417 flip, 12/3/2026, data loss). Head
// and Card were arrow functions made inside kitUi, so every render handed React
// a new component type and it remounted the whole card. Saving "What they gave"
// on blur re-rendered the page, and the amount field the host had just tapped
// was replaced: focus fell to the body and the typed amount was never stored
// (theGiftLogLivesOnTheGuestRows). LEGACY's are module-level, which is why the
// old stage kept them. These are too now.
const KitHead = ({ t }) => <h2 className="psh">{t}</h2>;
const KitCard = ({ children }) => <div className="gk-card after-card">{children}</div>;
const kitUi = (door) => ({ Head: KitHead, Card: KitCard, door });
const toStep = (k) => () => {
  try {
    const el = document.querySelector('[data-after-page] [data-after-step="' + k + '"]');
    if (el) el.scrollIntoView({ behavior: 'smooth', block: 'start' });
  } catch { /* the page is still the right place */ }
};
const focusOn = (id) => () => {
  try {
    const el = document.getElementById(id);
    if (el) { el.scrollIntoView({ behavior: 'smooth', block: 'center' }); el.focus({ preventScroll: true }); }
  } catch { /* focus is best-effort */ }
};

// The money as rows: each line the plan priced, then the total as the stage prints it (what was spent once it is past,
// what is expected before), against the budget. One list for After as a path and After in the depth look.
// After the event each booked hire or meal shows where its tip stands (W24).
const tipRowsFor = ({ event, isPast, setSheet }) => (!isPast ? [] : tippable(event).map((v, _i, all) => ({
  key: 'tip-' + v.id, label: tipAfterLabel(v, all.length > 1), val: tipAfterWords(v), go: () => setSheet({ kind: 'vendors', focus: v.id }),
})));

function moneyRowsFor({ money, spend, isPast, fmt, hostRowsGo, event, setSheet }) {
  const rows = (money.committed > 0 || money.planned > 0) ? hostRowsGo().map((r) => ({
    key: 'money-' + r.label, label: r.label, val: fmt(r.got) + ' of ' + formatMoney(r.est, { estimate: rowIsEst(r) }) + (rowIsEst(r) ? ' est.' : '') + (rowIsEst(r) && spend && spend.areaPrices === false ? ' · ' + NATIONAL_SHORT : ''), go: r.go,
  })) : [];
  if (rows.length) rows.push({ key: 'money-total', label: isPast ? 'Recorded spent' : expectedLabel(moneyFigures(money), 'Expected total'),
    val: (isPast ? fmt(money.spent) : moneyText(moneyFigures(money), 'expected')) + (money.planned ? ' · against ' + fmt(money.planned) : '') });
  rows.push(...tipRowsFor({ event, isPast, setSheet }));
  return rows;
}

function AfterPartPage(p) {
  const { event, profile, isPast, money, spend, guests, fmt, elegantMode, ttHead, titleHead, setSheet, headerMenu, hostRowsGo,
    giftsAsked, albumAsked, recapDraft, albumDraft, setRecapPreview, lessonDraft } = p;
  const { recordTurnout, saveLesson } = writers(p);
  const s = afterPathState(event, { isPast, profile, planned: guests, giftsAsked, albumAsked, recapDraft, albumDraft });
  // The engine: the route that opened After names its step (one route at a time).
  const routed = giftsAsked !== albumAsked ? afterStepFor({ kind: 'stage:after', focus: giftsAsked ? 'gifts' : 'album' }) : null;
  const routedAct = routed ? AFTER_PART.action(s, routed) : null;
  const path = partPath(AFTER_PART, s, routedAct ? { engine: { step: routed, label: routedAct.label } } : undefined);
  const b = blocks(p, kitUi(path.current === 'thanks' ? null : 'mini'));
  const albumOk = (() => { const c = String(albumDraft || '').trim(); return !c || /^https?:\/\//i.test(c); })();
  const go = {
    thanks: () => setSheet({ kind: 'thanks' }),
    recap: () => { if (s.recapDirty && albumOk) { setRecapPreview(true); toStep('recap')(); } else focusOn('v2-recap-note')(); },
    // recordTurnout asks for a count when the field is empty (one guard for both buttons).
    turnout: recordTurnout,
    lesson: () => { const t = String(lessonDraft || '').trim(); if (t && t !== getLesson(event)) saveLesson(); else focusOn('v2-lesson')(); },
  };
  if (routed) go.engine = go[routed];
  const rows = moneyRowsFor(p);
  const nav = (acts) => (<>
    {elegantMode && (!headerMenu ? titleHead(null) : titleHead(
      <button className="ev-eyebrow tt-menu" onClick={() => setSheet({ kind: 'nav' })} aria-haspopup="true" aria-label="Menu">
        <span className="eb-menu" aria-hidden="true"><span /><span /><span /></span>
      </button>
    ))}
    {acts && <div className="ltrow">{acts}</div>}
  </>);
  const after = (<>
    {rows.length > 0 && <><h2 className="psh">The money</h2><PartRows data="money" rows={rows} /></>}
    {spend.foodUnpriced ? <p className="fine">Food is not in this total — with no kitchen, {EAT_OUT}, and this app only has grocery prices.</p> : null}
    {spend.mealsUnpriced > 0 ? <p className="fine">{mealsNotPricedLine(spend.mealsUnpriced)}: meals cooked in, or a breakfast or lunch out, have no price here.</p> : null}
    {b.lines}
    <div data-after-step="thanks">{b.gifts}</div>
    <div data-after-step="recap">{b.recap}</div>
    <div data-after-step="turnout">{b.turnout}</div>
    <div data-after-step="lesson">{b.lesson}</div>
  </>);
  // the step's one button is pinned over the rows (guestsKitSkin .gk-stage .action): register it so a row reached with Tab scrolls clear (coveredByBar.js)
  const stage = useRef(null);
  useLayoutEffect(() => coveredByBar(stage.current && stage.current.querySelector('.action')));
  return (
    <div className="gk gk-v2 gk-part gk-stage" data-after-page ref={stage}>
      <PartPage part="after" nav={nav} sub="" status={null} question={null}
        hero={isSolemnEvent(event) ? { label: '', figure: 'Afterward.' } : { label: isPast ? 'Afterward' : 'Preview', figure: isPast ? 'How it landed.' : 'How it’ll land.' }}
        guide={headroomLine(money, spend, isPast)}
        heading="After, start to finish" path={path} hideEmptyPath
        tap={{ thanks: toStep('thanks'), recap: toStep('recap'), turnout: toStep('turnout'), lesson: toStep('lesson') }}
        go={go} after={after} moreTitle="After" more={[]} />
    </div>
  );
}

/** The After stage: as a path behind ?parts=new, otherwise as it has been. */
// CALLED OFF, AND THE DATE HAS PASSED (1/1/2027): there is nothing to ask how it went, no one to thank and no recap.
// It says it is off and keeps the money. One gate, for every look.
function OffAfter(p) {
  const { isPast, money, spend, elegantMode, titleHead, setSheet, headerMenu } = p;
  return (
    // The depth look's After class gives it that look's plate, and room under the floating keys.
    <section role="main" data-after-page data-after-off className={neuOn(typeof window !== 'undefined' ? window.location.search : '') ? 'neu-af' : undefined}>
      {elegantMode && (!headerMenu ? titleHead(null) : titleHead(
        <button className="ev-eyebrow tt-menu" onClick={() => setSheet({ kind: 'nav' })} aria-haspopup="true" aria-label="Menu">
          <span className="eb-menu" aria-hidden="true"><span /><span /><span /></span>
        </button>
      ))}
      <h1 className="mega" style={{ fontSize: 'var(--t-display-xl)', lineHeight: 1.08 }}>{offHeadline(p.event)}</h1>
      <p className="mega-sub">{headroomLine(money, spend, isPast)}</p>
      {blocks(p, LEGACY).money}
    </section>
  );
}

export function AfterStage(p) {
  if (isCalledOff(p.event)) return <OffAfter {...p} />;
  // The depth look (?neu=1): the canvas's After, one question per screen (NeuAfterPage). It takes the page's own writers and
  // rows, so nothing is written a second way.
  if (p.partsNew && neuOn(typeof window !== 'undefined' ? window.location.search : '')) {
    const { recordTurnout, saveLesson } = writers(p);
    return <NeuAfterPage {...p} recordTurnout={recordTurnout} saveLesson={saveLesson} moneyRows={moneyRowsFor(p)} headroom={headroomLine(p.money, p.spend, p.isPast)} />;
  }
  return p.partsNew ? <AfterPartPage {...p} /> : <LegacyAfter {...p} />;
}
