// ─── AFTER IN THE DEPTH LOOK (?neu=1; canvas AF0–AF6, owner 12/12/2026) ──────────────────────────────────────
// How it landed, one question per screen, drawn the way the canvas draws it and not as the old page re-skinned:
//   AF1 the count on a keypad          AF2 the guests as tokens that carry a gift   AF3 the thank-you run (ThanksSheet's deck)
//   AF4 the recap, previewed, then on the invite link          AF5 one lesson          AF6 every step done, each a well
// Nothing here owns a fact or a write. The steps and their done rules are lib/afterPart's (afterPathState, AFTER_PART);
// the count and the lesson go through AfterPage's own writers (passed in), guests through the shell's writeGuest, the
// recap through patchEvent, the money rows are AfterPage's. The canvas shows the count first; the app's own path puts it
// third (owner ruling Q4, lib/afterPart): this page SHOWS the canvas order and keeps the app's done rules.
// Every step is a module-level component (not one made inside a render): an input's focus must survive the page
// re-rendering on a save (#417, the gift amount that was never stored).
import { useState } from 'react';
import { Glyph } from './glyphs';
import AfterGuestLines from './AfterGuestLines.jsx';
import { NeuVenueKick } from './NeuVenuePage.jsx';
import { afterPathState, AFTER_PART } from '@app/lib/afterPart';
import { giftCashTotal, isAbsentGiver } from '@app/lib/giftLog';
import { draftRecap } from '@app/lib/doItForMe';
import { getLesson } from '@app/lib/eventMemory';
import TOK from './neuTokens.json';

const ORDER = ['turnout', 'thanks', 'recap', 'lesson'];
const MARK = TOK.glyph.size.mark;
const led = <i className="neu-led" aria-hidden="true" />;
const named = (g) => !!(g && String(g.name || '').trim());
const initials = (n) => String(n || '').trim().split(/\s+/).slice(0, 2).map((w) => w[0] || '').join('').toUpperCase();
const first = (n) => String(n || '').trim().split(/\s+/)[0] || '';

function Hero({ eyebrow, title, sub, children }) {
  return (
    <div className="neu-af-hero">
      <span className="neu-af-eyebrow">{led}{eyebrow}</span>
      <h2 className="neu-af-q">{title}</h2>
      {sub ? <p className="neu-af-sub">{sub}</p> : null}
      {children}
    </div>
  );
}

// AF1 · one number, once, on a keypad. The count is the host's own (applyReconciliation, once per event).
function TurnoutStep({ s, planned, record }) {
  const [digits, setDigits] = useState('');
  if (s.reconciled) {
    return (
      <Hero eyebrow="The final number" title={s.actual != null ? s.actual + ' came.' : 'Turnout recorded.'}
        sub="Turnout recorded — the next plan sizes smarter for it." />
    );
  }
  const press = (d) => setDigits((v) => (v + d).replace(/^0+(?=\d)/, '').slice(0, 4));
  return (
    <Hero eyebrow="The final number" title="How many came?"
      sub={'One number, once. Your next plan sizes the food and chairs from it.' + (s.yes ? ' ' + s.yes + ' said yes.' : '')}>
      <div className="neu-af-display" role="status" aria-live="polite">
        <span className={'neu-af-num' + (digits ? '' : ' is-empty')}>{digits || planned}</span>
        <span className="neu-af-unit">{digits ? 'came' : 'planned'}</span>
      </div>
      <div className="neu-af-pad" role="group" aria-label="Number who came">
        {['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((d) => (
          <button key={d} type="button" className="neu-af-key" onClick={() => press(d)}>{d}</button>
        ))}
        <span aria-hidden="true" />
        <button type="button" className="neu-af-key" onClick={() => press('0')}>0</button>
        <button type="button" className="neu-af-key" aria-label="Delete" disabled={!digits} onClick={() => setDigits((v) => v.slice(0, -1))}>
          <Glyph name="backspace" size={18} />
        </button>
      </div>
      <button type="button" className="neu-af-cta" data-turnout-record disabled={!digits} onClick={() => record(Number(digits))}>{led}Record it</button>
    </Hero>
  );
}

// A guest as a token: initials, a light (thanked), and a gift badge when a gift is logged.
function Token({ x, pressed, onPick }) {
  const { g } = x;
  const thanked = g.thankYouSent === true;
  return (
    <button type="button" className="neu-af-token" aria-pressed={pressed} aria-label={g.name + (thanked ? ', thanked' : '') + (g.giftReceived ? ', gift received' : '')} onClick={() => onPick(x.i)}>
      <span className="neu-af-disc">
        {initials(g.name)}
        <i className={'neu-light ' + (thanked ? 'is-done' : 'is-open')} aria-hidden="true" />
        {g.giftReceived ? <span className="neu-af-badge" aria-hidden="true"><Glyph name="gift" size={12} /></span> : null}
      </span>
      <span className="neu-af-name">{first(g.name)}</span>
    </button>
  );
}

// The selected guest's own card: a gift in, and a thank-you checked off (a RECORD; it sends nothing).
function GiftCard({ x, writeGuest }) {
  const { g, i } = x;
  return (
    <div className="neu-af-card" data-gift-row={g.id || i}>
      <div className="neu-af-card-head">{g.name}</div>
      <div className="neu-af-pair">
        <button type="button" className="neu-af-key" aria-pressed={!!g.giftReceived} onClick={() => writeGuest(i, { giftReceived: !g.giftReceived }, null)}>
          {g.giftReceived ? <Glyph name="tick" size={14} /> : null}Gift received
        </button>
        <button type="button" className="neu-af-key" aria-pressed={!!g.thankYouSent}
          onClick={() => writeGuest(i, { thankYouSent: !g.thankYouSent }, g.thankYouSent ? (g.name || 'Guest') + ' is not marked thanked.' : 'Marked ' + (g.name || 'Guest') + ' thanked.')}>
          {g.thankYouSent ? <Glyph name="tick" size={14} /> : null}{g.thankYouSent ? 'Thanked' : 'Mark thanked'}
        </button>
      </div>
      {g.giftReceived ? (
        <div className="neu-af-gift" key={g.id || i}>
          <input className="neu-af-field" maxLength={80} placeholder="What it was" aria-label={'What ' + g.name + ' gave'} defaultValue={g.giftWhat || ''}
            onBlur={(e) => { const v = e.target.value.trim(); if (v !== String(g.giftWhat || '')) writeGuest(i, { giftWhat: v }, null); }} />
          <input className="neu-af-field" type="number" min="0" step="1" inputMode="decimal" placeholder="$" aria-label={'Cash or card amount from ' + g.name}
            defaultValue={Number(g.giftCash) > 0 ? String(g.giftCash) : ''}
            onBlur={(e) => { const n = Math.max(0, Number(e.target.value) || 0); if (n !== (Number(g.giftCash) || 0)) writeGuest(i, { giftCash: n }, null); }} />
        </div>
      ) : null}
    </div>
  );
}

// AF2 · who came, as tokens; the gift rides on the token. The door to the run (AF3) is the one lit key.
function ThanksStep({ event, fmt, writeGuest, setSheet }) {
  const [sel, setSel] = useState(null);
  const all = (event.guests || []).map((g, i) => ({ g, i })).filter((x) => named(x.g));
  const yes = all.filter((x) => x.g.rsvp === 'Yes');
  const thanked = yes.filter((x) => x.g.thankYouSent === true).length;
  if (!all.length) {
    return (
      <Hero eyebrow="Thank-yous" title="Write the thank-yous." sub="One note for everyone, written from your plan.">
        <button type="button" className="neu-af-cta" data-thanks-open onClick={() => setSheet({ kind: 'thanks' })}>{led}Write the thank-yous</button>
      </Hero>
    );
  }
  const absent = all.filter((x) => isAbsentGiver(x.g) && x.g.giftReceived);
  const couldAdd = all.filter((x) => isAbsentGiver(x.g) && !x.g.giftReceived && ['No', 'Maybe'].includes(x.g.rsvp));
  const cash = giftCashTotal(event);
  const picked = all.find((x) => x.i === sel) || null;
  const pick = (i) => setSel((cur) => (cur === i ? null : i));
  return (
    <div className="neu-af-block" id="after-gifts" data-gift-log>
      <p className="neu-af-sub">{thanked + ' of ' + yes.length + ' thanked. Tap a guest to note a gift or mark them thanked. You send each note from your phone.'}</p>
      <div className="neu-af-tray">
        {yes.map((x) => <Token key={x.i} x={x} pressed={sel === x.i} onPick={pick} />)}
      </div>
      {absent.length > 0 ? (
        <>
          <span className="neu-af-label">Couldn’t come, sent a gift</span>
          <div className="neu-af-tray">{absent.map((x) => <Token key={x.i} x={x} pressed={sel === x.i} onPick={pick} />)}</div>
        </>
      ) : null}
      {couldAdd.length > 0 ? (
        <div className="neu-af-add">
          {couldAdd.length <= 3
            ? couldAdd.map(({ g, i }) => <button key={i} type="button" className="neu-af-key" onClick={() => { writeGuest(i, { giftReceived: true }, null); setSel(i); }}>+ {g.name}</button>)
            : (
              <select defaultValue="" aria-label="Add a gift from someone who couldn’t come"
                onChange={(e) => { const v = e.target.value; e.target.value = ''; if (v === '') return; const i = Number(v); writeGuest(i, { giftReceived: true }, null); setSel(i); }}>
                <option value="">A gift from someone who couldn’t come…</option>
                {couldAdd.map(({ g, i }) => <option key={i} value={i}>{g.name}</option>)}
              </select>
            )}
        </div>
      ) : null}
      {picked ? <GiftCard x={picked} writeGuest={writeGuest} /> : null}
      <div className="neu-af-row" data-gift-cash>
        <span>Cash and gift cards</span>
        <span className="neu-af-rowv">{fmt(cash.total)}{cash.from ? ' from ' + cash.from : ''}</span>
      </div>
      <p className="neu-af-fine">Your record, not a bank. “Mark thanked” only checks them off here; it sends nothing.</p>
      <button type="button" className="neu-af-cta" data-thanks-open onClick={() => setSheet({ kind: 'thanks' })}>{led}Write the thank-yous</button>
    </div>
  );
}

// AF4 · what guests will see on the invite link. Drafted, previewed, then put there; nothing reaches it in one tap.
function RecapStep({ event, profile, isPast, toast, patchEvent, recapDraft, setRecapDraft, albumDraft, setAlbumDraft, recapPreview, setRecapPreview }) {
  const note = recapDraft.trim();
  const clean = albumDraft.trim();
  const albumOk = !clean || /^https?:\/\//i.test(clean);
  const dirty = note !== String(event.recapNote || '').trim() || clean !== String(event.albumUrl || '').trim();
  const live = !!(event.recapNote || event.albumUrl);
  if (recapPreview) {
    const any = !!(note || clean);
    return (
      <Hero eyebrow="The recap for guests" title="Preview" sub="Preview · nothing is published yet">
        <div className="neu-af-preview" data-recap-preview>
          {note ? <p>{note}</p> : <p className="neu-af-fine">{clean ? 'No note.' : 'Guests see the invitation again.'}</p>}
          {clean ? <span className="neu-af-link" aria-hidden="true">See the photos</span> : null}
        </div>
        <p className="neu-af-fine">
          {isPast ? 'Anyone who opens your invite link sees this, in place of the invitation.' : 'Anyone who opens your invite link sees this once the party’s over.'} You can change it or take it down any time.
        </p>
        <button type="button" className="neu-af-cta" data-recap-publish
          onClick={() => { patchEvent({ recapNote: note, albumUrl: clean }, any ? 'It’s on your invite link now.' : 'Recap taken down.'); setRecapPreview(false); }}>
          {led}{any ? 'Put it on the invite link' : 'Take it down'}
        </button>
        <button type="button" className="neu-af-plain" onClick={() => setRecapPreview(false)}>Keep editing</button>
      </Hero>
    );
  }
  return (
    <Hero eyebrow="The recap for guests" title="Say thank you to everyone."
      sub={live && !dirty ? 'This is on your invite link now.' : (isPast ? 'Guests see it on your invite link. ' : 'On your invite link, guests see it once the party’s over. ') + 'Nothing goes there until you’ve seen the preview.'}>
      <label className="neu-af-label" htmlFor="v2-recap-note">A note to everyone</label>
      <textarea id="v2-recap-note" className="neu-af-field" placeholder="For example: “What a day. Thank you all for coming.”" value={recapDraft} onChange={(e) => setRecapDraft(e.target.value)} />
      <label className="neu-af-label" htmlFor="v2-recap-album">Photo album link</label>
      <input id="v2-recap-album" className="neu-af-field" type="url" inputMode="url" placeholder="Google Photos, iCloud, a shared drive…" value={albumDraft} onChange={(e) => setAlbumDraft(e.target.value)} />
      {clean && !albumOk ? <p className="neu-af-fine" role="alert">Add the full link (starts with https://) so it opens for guests.</p> : null}
      <button type="button" className="neu-af-key" onClick={() => { try { setRecapDraft(String((draftRecap(event, profile) || {}).body || '')); } catch { toast('Couldn’t draft it.'); } }}>Write it for me</button>
      <button type="button" className="neu-af-cta" data-recap-preview-open disabled={!dirty || !albumOk} onClick={() => setRecapPreview(true)}>{led}Preview what guests see</button>
    </Hero>
  );
}

// AF5 · the one thing she would tell herself; it comes back when she plans the next one of these.
function LessonStep({ event, lessonDraft, setLessonDraft, saveLesson }) {
  const saved = getLesson(event);
  const type = event.type ? (/^[aeiou]/i.test(String(event.type)) ? 'an ' : 'a ') + String(event.type).toLowerCase() : 'one of these';
  return (
    <Hero eyebrow="For next time" title="One lesson."
      sub={saved ? 'Saved — it’ll come back when you plan the next one.' : 'The one thing you’d tell yourself.'}>
      <textarea id="v2-lesson" className="neu-af-field" aria-label="Lesson for next time" placeholder="What would you do differently?" value={lessonDraft} onChange={(e) => setLessonDraft(e.target.value)} />
      <button type="button" className="neu-af-cta" data-lesson-save disabled={lessonDraft.trim() === saved} onClick={saveLesson}>{led}{saved ? 'Update it' : 'Save it'}</button>
      <p className="neu-af-fine">It comes back the next time you plan {type}. Your guest list, vendors and every money line stay saved with this plan.</p>
    </Hero>
  );
}

// AF6 · all four done; every step is a well that opens its own screen again.
function DoneStep({ s, steps, setView, patchEvent, setRecapDraft, setAlbumDraft }) {
  return (
    <div className="neu-af-block">
      <div className="neu-af-done">
        <span className="neu-af-donemark" aria-hidden="true"><Glyph name="tick" tone="ok" size={MARK} /></span>
        <p>
          <b>That’s everyone.</b>
          <span>{'Every yes has a thank-you.' + (s.actual != null ? ' ' + s.actual + ' came.' : '') + (s.recapLive ? ' The recap is on your invite link.' : '')}</span>
        </p>
      </div>
      <div className="neu-af-rows">
        {steps.map((st) => (
          <button key={st.k} type="button" className="neu-af-row" onClick={() => setView(st.k)}>
            <i className="neu-light is-done" aria-hidden="true" />
            <span>{st.label}</span>
            <span className="neu-af-rowv">{st.value(s)}</span>
          </button>
        ))}
      </div>
      {s.recapLive ? (
        <button type="button" className="neu-af-plain" data-recap-takedown
          onClick={() => { patchEvent({ recapNote: '', albumUrl: '' }, 'Recap taken down.'); setRecapDraft(''); setAlbumDraft(''); }}>
          Take the recap down
        </button>
      ) : null}
    </div>
  );
}

// The money, one row: what is left to settle, and the lines behind it when she opens it.
function MoneyRow({ rows, headroom }) {
  const [open, setOpen] = useState(false);
  if (!rows.length) return <div className="neu-af-row" data-after-money><span>The money</span><span className="neu-af-rowv">{headroom}</span></div>;
  return (
    <>
      <button type="button" className="neu-af-row" data-after-money aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <span>The money</span><span className="neu-af-rowv">{headroom}</span><Glyph name="caret" open={open} size={12} />
      </button>
      {open ? (
        <div className="neu-af-rows">
          {rows.map((r) => (r.go
            ? <button key={r.key} type="button" className="neu-af-row" aria-label={'Open ' + r.label} onClick={r.go}><span>{r.label}</span><span className="neu-af-rowv">{r.val}</span></button>
            : <div key={r.key} className="neu-af-row"><span>{r.label}</span><span className="neu-af-rowv">{r.val}</span></div>))}
        </div>
      ) : null}
    </>
  );
}

export default function NeuAfterPage(p) {
  const { event, profile, isPast, guests, fmt, elegantMode, titleHead, setSheet, headerMenu, giftsAsked, albumAsked,
    recapDraft, setRecapDraft, albumDraft, setAlbumDraft, recapPreview, setRecapPreview, lessonDraft, setLessonDraft,
    patchEvent, writeGuest, toast, guestPhotoList, guestQuestionsWaiting, moneyRows, headroom, recordTurnout, saveLesson } = p;
  const s = afterPathState(event, { isPast, profile, planned: guests, giftsAsked, albumAsked, recapDraft, albumDraft });
  const steps = ORDER.map((k) => AFTER_PART.steps.find((st) => st.k === k)).filter((st) => st && (!st.when || st.when(s)));
  const open = steps.find((st) => !st.done(s));
  const marks = steps.map((st) => ({ k: st.k, label: st.label, state: st.done(s) ? 'done' : st === open ? 'now' : 'open' }));
  // The route that opened After names its step (after-gifts → the thank-yous, after-album → the recap); else the first open one.
  const routed = giftsAsked !== albumAsked ? (giftsAsked ? 'thanks' : 'recap') : null;
  const [view, setView] = useState(routed);
  const cur = view && steps.some((st) => st.k === view) ? view : (open ? open.k : (steps.length ? 'done' : 'none'));
  const label = cur === 'done' ? 'All done' : cur === 'none' ? '' : (steps.find((st) => st.k === cur) || {}).label;
  return (
    <section className="neu-af" role="main" data-after-page data-after-neu data-after-step={cur}>
      {elegantMode && (!headerMenu ? titleHead(null) : titleHead(
        <button className="ev-eyebrow tt-menu" onClick={() => setSheet({ kind: 'nav' })} aria-haspopup="true" aria-label="Menu">
          <span className="eb-menu" aria-hidden="true"><span /><span /><span /></span>
        </button>
      ))}
      <h1 className="neu-af-title">{isPast ? 'How it landed.' : 'How it’ll land.'}</h1>
      {marks.length > 0 ? <NeuVenueKick steps={marks} label={label} /> : null}
      {cur === 'turnout' && <TurnoutStep s={s} planned={guests || 0} record={recordTurnout} />}
      {cur === 'thanks' && <ThanksStep event={event} fmt={fmt} writeGuest={writeGuest} setSheet={setSheet} />}
      {cur === 'recap' && <RecapStep event={event} profile={profile} isPast={isPast} toast={toast} patchEvent={patchEvent}
        recapDraft={recapDraft} setRecapDraft={setRecapDraft} albumDraft={albumDraft} setAlbumDraft={setAlbumDraft} recapPreview={recapPreview} setRecapPreview={setRecapPreview} />}
      {cur === 'lesson' && <LessonStep event={event} lessonDraft={lessonDraft} setLessonDraft={setLessonDraft} saveLesson={saveLesson} />}
      {cur === 'done' && <DoneStep s={s} steps={steps} setView={setView} patchEvent={patchEvent} setRecapDraft={setRecapDraft} setAlbumDraft={setAlbumDraft} />}
      {cur === 'none' && <p className="neu-af-sub">After the day: how many came, the thank-yous and gifts, a recap for guests, and one lesson for next time.</p>}
      {isPast ? <AfterGuestLines guestPhotoList={guestPhotoList} guestQuestionsWaiting={guestQuestionsWaiting} setSheet={setSheet} /> : null}
      <MoneyRow rows={moneyRows || []} headroom={headroom} />
    </section>
  );
}
