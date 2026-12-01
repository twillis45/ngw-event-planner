// ─── AFTER (stage 'after') ─────────────────────────────────────────────────────
// Moved out of HostShellV2.jsx unchanged (Wave 3, frozen spec 12/1/2026, §1c):
// the hero, the money, guests waiting, how many came, thank-yous & gifts, the
// recap for guests and the lesson for next time. Everything it reads or writes
// is the shell's own (state, writers, sheets), passed in; nothing here keeps a
// second copy of a fact.
import AfterGuestLines from './AfterGuestLines.jsx';
import { planHeadroomLine, expectedHeadroom, afterSpendVerdict } from '@app/lib/budgetCopy';
import { applyReconciliation, isReconciled } from '@app/lib/hostIntel';
import { BRAND } from '@app/lib/brand';
import { giftCashTotal, isAbsentGiver } from '@app/lib/giftLog';
import { plusOneCount } from '@app/lib/plusOneCount';
import { draftRecap } from '@app/lib/doItForMe';
import { setLesson, getLesson } from '@app/lib/eventMemory';

export function AfterStage({
  event, profile, isPast, money, spend, guests, fmt, elegantMode, ttHead, titleHead, setSheet, hostRowsGo,
  toast, patchEvent, patchProfile, writeGuest, giftsAsked, albumAsked,
  recapDraft, setRecapDraft, albumDraft, setAlbumDraft, recapPreview, setRecapPreview, lessonDraft, setLessonDraft,
  guestPhotoList, guestQuestionsWaiting,
}) {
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
      {elegantMode && (ttHead ? titleHead(null) : titleHead(
        <button className="ev-eyebrow tt-menu" onClick={() => setSheet({ kind: 'nav' })} aria-haspopup="true" aria-label="Menu">
          <span className="eb-menu" aria-hidden="true"><span /><span /><span /></span>
        </button>
      ))}
      <div className="eyebrow">{isPast ? 'Afterward' : 'Preview — how it’ll wrap up'}</div>
      {/* Sans, not serif (font audit): After is an OPERATIONAL host-shell
          tab, so its hero matches Plan's "56 days" / the sheet heroes (the
          .mega sans display face). Serif stays reserved for the ceremonial
          /editorial surfaces — welcome gate, invite, the create Reveal. */}
      <h1 className="mega" style={{ fontSize: 'var(--t-display-xl)', lineHeight: 1.08 }}>
        {isPast ? 'How it landed.' : 'How it’ll land.'}
      </h1>
      <p className="mega-sub">
        {/* Headroom and overage are BOTH derived from `committed`, so when
            committed is part guess so are they (app-wide estimate pass,
            2026-07-29). Stating "$X of headroom" as a flat fact hid that
            the figure moves the moment a real price replaces a guess. */}
        {/* ONE FIGURE WITH THE TOTAL BELOW (Wanda audit P0-15): it read
            "$3,410 of headroom" from what is spoken for, over an
            "Expected total $5,263 · against $5,000". lib/budgetCopy
            planHeadroomLine reads the figure that row prints. */}
        {money.planned
          ? planHeadroomLine(money, isPast)
          // Booked vendors with no price are not "nothing to settle" (live hunt item 5).
          : ((spend.unpricedBooked || []).length
            ? 'No budget yet — ' + spend.unpricedBooked.map(x => x.name).join(', ') + ' ' + (spend.unpricedBooked.length === 1 ? 'has' : 'have') + ' no price on record, so there’s nothing to total yet.'
            : 'No budget yet — nothing to settle up when it’s over.')}
      </p>

      {/* HOST MODEL (Rule 4): the money reads as ONE number plus where
          the plan priced it — never planner category rows. */}
      {(money.committed > 0 || money.planned > 0) && (
        <>
          <div className="sect"><h2>The money</h2><div className="rule" /><span className="when">from your plan</span></div>
          <div className="card no-hover"><div className="card-head">
            {/* Same row-level CTA rule as the live Budget sheet — tapping
                "Food, drinks & supplies" here opens the same food/shopping sheet for
                reference, even after the event. Used to be inert divs
                (cursor:default, no onClick) — the one thing on this whole
                screen you couldn't tap into. */}
            {hostRowsGo().map(r => (
              // .line-go: its inline padding:0 left this row 20px tall, so the
              // touch floor is a class (styles.css, audit 2 lane F P1-5).
              <button key={r.label} className="line line-go" style={{ width: '100%', background: 'none', border: 'none', font: 'inherit', color: 'inherit', textAlign: 'left', cursor: 'pointer', padding: 0 }}
                onClick={r.go} aria-label={'Open ' + r.label}>
                <span>{r.label} <span className="chev" aria-hidden="true" style={{ position: 'static', color: 'var(--faint)' }}>›</span></span>
                <span className="amt">{fmt(r.got)} <span className="of">of ~{fmt(r.est)}</span></span>
              </button>
            ))}
            {/* Same missing-on-purpose food row as the Budget sheet — this
                block renders the identical hostRowsGo() and would
                otherwise just drop Food, drinks & supplies and Supplies silently. */}
            {spend.foodUnpriced ? (
              <p className="grounding" style={{ margin: '6px 0 0' }}>
                Food is not in this total — with no kitchen the meals are eaten out, and this app
                only has grocery prices.
              </p>
            ) : null}
            <div className="line total">
              <span>{isPast ? 'Recorded spent' : 'Expected total'}</span>
              <span className={'amt' + (money.planned && (isPast ? afterSpendVerdict(money).state === 'inside' : (expectedHeadroom(money) || 0) >= 0) ? ' under' : '')}>
                {/* The rows above each wear "~" (est.); this total is the
                    sum of them, so it wears the marker too (app-wide
                    estimate pass 2026-07-29) — a total is not firmer than
                    its parts. Suppressed once the event is past, where
                    "Spent, all in" is real money, not a projection. */}
                {fmt(isPast ? money.spent : money.expected)}{money.planned ? ' · against ' + fmt(money.planned) : ''}
              </span>
            </div>
          </div></div>
        </>
      )}

      {/* Waiting on her from guests, where she lands after the day. */}
      {isPast && <AfterGuestLines guestPhotoList={guestPhotoList} guestQuestionsWaiting={guestQuestionsWaiting} setSheet={setSheet} />}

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
          <div className="sect"><h2>How many came?</h2><div className="rule" /><span className="when">{planned} planned</span></div>
          <div className="card no-hover"><div className="card-head" style={{ cursor: 'default' }}>
            <label className="of" htmlFor="v2-actual-attendance" style={{ display: 'block', marginBottom: 'var(--sp-1)' }}>The final number</label>
            <div className="actions-row" style={{ alignItems: 'center', marginTop: 0 }}>
              <input className="field" type="number" min="0" style={{ maxWidth: 110, fontSize: 'var(--t-input)' }}
                placeholder={String(planned)} aria-label="Actual attendance" id="v2-actual-attendance" />
              <span className="of">of {planned} planned</span>
              <button className="mini" onClick={() => {
                const el = document.getElementById('v2-actual-attendance');
                const actual = Number(el && el.value);
                if (!Number.isFinite(actual) || actual < 0) { toast('The real headcount — a number.'); return; }
                try {
                  const entry = { eventId: event.id, date: (event.date && String(event.date).slice(0, 10)) || undefined, attendance: { planned, actual } };
                  patchProfile({ hostIntelligence: applyReconciliation(profile && profile.hostIntelligence, entry) },
                    `Recorded — ${BRAND.short} learns from the real number.`);
                } catch { toast('Couldn’t record it.'); }
              }}>Record it</button>
            </div>
            <p className="grounding" style={{ margin: 'var(--sp-2) 0 0' }}>One number, once. Your next plan sizes the food and chairs from it.</p>
          </div></div>
          </>
        );
      })()}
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
                <input className="field" style={{ flex: '0 0 112px', width: 112, minHeight: 'var(--tap-min)', fontSize: 'var(--t-input)' }} type="number" min="0" step="1" inputMode="decimal"
                  placeholder="$ cash/card" aria-label={'Cash or card amount from ' + g.name} defaultValue={Number(g.giftCash) > 0 ? String(g.giftCash) : ''}
                  onBlur={(e) => { const n = Math.max(0, Number(e.target.value) || 0); if (n !== (Number(g.giftCash) || 0)) writeGuest(i, { giftCash: n }, null); }} />
              </div>
            )}
          </div>
        );
        return (
          <div id="after-gifts" data-gift-log>
            <div className="sect"><h2>Thank-yous &amp; gifts</h2><div className="rule" /><span className="when">{thanked} of {yesIdx.length} thanked</span></div>
            <div className="card no-hover"><div className="card-head" style={{ cursor: 'default' }}>
              {/* THE ONE DOOR TO THE THANK-YOUS (audit #11, #29; owner E1): the
                  run, one note at a time, each naming the gift. The stage's
                  one lit action. */}
              <button className="cta" style={{ width: '100%' }} onClick={() => setSheet({ kind: 'thanks' })}>Write the thank-yous</button>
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
            </div></div>
          </div>
        );
      })()}
      {/* No named guests (a headcount plan): the thank-yous keep their one
          door, the run, which writes one note for everyone (owner E1). */}
      {isPast && !(event.guests || []).some(g => g && String(g.name || '').trim()) && (
        <>
          <div className="sect"><h2>Thank-yous</h2><div className="rule" /></div>
          <div className="card no-hover"><div className="card-head" style={{ cursor: 'default' }}>
            <button className="cta" style={{ width: '100%' }} onClick={() => setSheet({ kind: 'thanks' })}>Write the thank-yous</button>
          </div></div>
        </>
      )}
      {/* THE RECAP FOR GUESTS, PREVIEWED FIRST (audit #30, owner E2
          11/24/2026): it goes on every guest's invite link, so nothing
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
            <div className="sect"><h2>The recap for guests</h2><div className="rule" /><span className="when">{state}</span></div>
            <div className="card no-hover"><div className="card-head" style={{ cursor: 'default' }}>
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
                    {isPast ? 'Anyone who opens your invite link sees this, in place of the invitation.' : 'Anyone who opens your invite link sees this once the party’s over.'} You can change it or take it down any time.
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
                  {!isPast && <p className="grounding" style={{ margin: '0 0 var(--sp-3)' }}>On your invite link, guests see it once the party’s over.</p>}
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
                    <button className="mini" data-recap-preview-open disabled={!dirty || !albumOk} onClick={() => setRecapPreview(true)}>Preview what guests see</button>
                  </div>
                  <p className="grounding" style={{ margin: 'var(--sp-2) 0 0' }}>
                    {live && !dirty ? 'This is on your invite link now.' : 'Nothing goes on the invite link until you’ve seen the preview.'}
                  </p>
                </>
              )}
            </div></div>
          </>
        );
      })()}
      {/* Event memory capture — writes event.lessons via the canonical
          setLesson (lib/eventMemory); recalled on Plan for the next
          same-type event. Past events only. Quiet, never lit (one lit
          action on After, audit #11). The carry-forward line replaces
          "What carries forward" (audit #34: no "foundation facts", no
          "wrap-up meter"). */}
      {isPast && (
        <>
          <div className="sect"><h2>For next time</h2><div className="rule" /></div>
          <div className="card no-hover"><div className="card-head" style={{ cursor: 'default' }}>
            <label className="of" htmlFor="v2-lesson" style={{ display: 'block', marginBottom: 'var(--sp-1)' }}>The one thing you’d tell yourself</label>
            <textarea id="v2-lesson" className="field" style={{ maxWidth: 'none', minHeight: 58, resize: 'vertical', fontSize: 'var(--t-input)' }}
              placeholder="For example: two bags of ice per cooler wasn’t enough — get three"
              value={lessonDraft} onChange={e => setLessonDraft(e.target.value)} aria-label="Lesson for next time" />
            <div className="actions-row" style={{ marginTop: 'var(--sp-2)' }}>
              <button className="mini" disabled={lessonDraft.trim() === getLesson(event)}
                onClick={() => patchEvent({ lessons: setLesson(event, lessonDraft).lessons },
                  lessonDraft.trim() ? 'Saved — it’ll come back when you plan the next one.' : 'Note cleared.')}>
                {getLesson(event) ? 'Update it' : 'Save it'}
              </button>
              {getLesson(event) && lessonDraft.trim() === getLesson(event) && (
                <span className="of" style={{ color: 'var(--ok)' }}>on record</span>
              )}
            </div>
            <p className="grounding" style={{ margin: 'var(--sp-3) 0 0' }}>
              It comes back the next time you plan {event.type ? `${/^[aeiou]/i.test(String(event.type)) ? 'an' : 'a'} ${String(event.type).toLowerCase()}` : 'one of these'}. Your guest list, vendors and every money line above stay saved with this plan.
            </p>
          </div></div>
        </>
      )}
    </section>
  );
}
