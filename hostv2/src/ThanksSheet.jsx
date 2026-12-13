// ─── THE THANK-YOU RUN (sheet 'thanks') ────────────────────────────────────────
// Moved out of HostShellV2.jsx unchanged (Wave 3, frozen spec 12/1/2026, §1d and
// §4c: it stays a sheet). One guest at a time, each note naming the gift; "Mark
// thanked" is a record and sends nothing; Skip is not thanked.
import { thankYouGiftLine, withGiftLine } from '@app/lib/giftLog';
import { draftThankYou } from '@app/lib/doItForMe';
import ContactLink from './ContactLink.jsx';
import { neuOn } from './neuMode.js';
import NeuThanksRun from './NeuThanksRun.jsx';

export default function ThanksSheet({ event, profile, SheetHero, openDraft, writeGuest, writeGuests, toast }) {
  const yes = (event.guests || []).map((g, i) => ({ g, i })).filter(x => x.g && x.g.rsvp === 'Yes');
  // `sent` counts ONLY real thank-yous. `queue` also drops the skipped,
  // so the run does not re-offer someone the host deliberately passed —
  // two different questions that used to share one field.
  const sent = yes.filter(x => x.g.thankYouSent).length;
  const skipped = yes.filter(x => !x.g.thankYouSent && x.g.thankYouSkipped).length;
  const queue = yes.filter(x => !x.g.thankYouSent && !x.g.thankYouSkipped);
  const cur = queue[0] || null;
  const pct = yes.length ? Math.round((sent / yes.length) * 100) : 0;
  const noteFor = (g) => {
    const first = String(g.name || '').trim().split(/\s+/)[0] || 'friend';
    let base = { body: '' };
    try { base = draftThankYou(event, profile); } catch { /* draft optional */ }
    const gift = thankYouGiftLine(g);   // names the gift when the log says what it was (11/21/2026)
    return withGiftLine(first + ' — ' + String(base.body || 'Thank you for celebrating with us.').replace(/^\s*(hi|hey|hello)[^,\n]*,?\s*/i, ''), gift);
  };
  // The two writes of the run, one place for both renders (the old sheet and the depth look's deck): their words are the record.
  const markThanked = (g, i) => writeGuest(i, { thankYouSent: true }, queue.length > 1 ? g.name.split(' ')[0] + ' thanked — next up.' : (skipped ? 'That was the last in the queue — ' + skipped + ' skipped and still unthanked.' : 'That was the last one — every yes is thanked.'));
  const skip = (i) => writeGuest(i, { thankYouSkipped: true }, 'Skipped — left unthanked, and the count says so.');
  // The depth look (?neu=1): the run as a deck (NeuThanksRun). Same facts, same writes.
  if (neuOn(typeof window !== 'undefined' ? window.location.search : '')) {
    return <NeuThanksRun yes={yes} sent={sent} skipped={skipped} queue={queue} noteFor={noteFor} toast={toast}
      onGroupNote={() => openDraft('The thank-you', draftThankYou(event, profile))} markThanked={markThanked} skip={skip}
      markAll={() => writeGuests(queue.map((x) => x.i), { thankYouSent: true }, 'Marked ' + queue.length + ' thanked.')} />;
  }
  return (
    <>
      {/* Hero copy (host request 2026-07-11): the thanked count is
          the star — the old count line and the all-done line are
          PROMOTED here. Same rsvp==='Yes' / thankYouSent reads. */}
      {yes.length > 0 && (
        <SheetHero
          eyebrow="Thanked so far"
          star={`${sent} of ${yes.length}`}
          tone={sent >= yes.length ? 'ok' : undefined}
          sub={sent >= yes.length
            ? 'That’s everyone — every yes has a thank-you.'
            // THE RUN CAN END WITHOUT BEING COMPLETE. When the queue
            // is empty but some were skipped, the old copy said
            // "That's everyone" because skipping wrote thankYouSent.
            // Name the remainder instead of absorbing it.
            : !queue.length && skipped
              ? `${sent} thanked · ${skipped} skipped — ${skipped === 1 ? 'that one is' : 'those are'} still unthanked if you want to come back to ${skipped === 1 ? 'it' : 'them'}.`
              : 'One at a time — each note already knows who came and what they brought.'}
        />
      )}
      <div className="bar" aria-hidden style={{ marginBottom: 'var(--sp-3)' }}><i style={{ '--fill': pct / 100, background: 'var(--ok)' }} /></div>
      {!yes.length && <p className="grounding">No confirmed guests on this one yet.</p>}
      {/* ONE NOTE FOR EVERYONE (owner E1, 11/24/2026): the group thank-you
          lives inside the run now, not as a second door on After. */}
      <div className="actions-row" style={{ marginTop: 0, marginBottom: 'var(--sp-3)' }}>
        <button className="mini" data-thanks-group onClick={() => openDraft('The thank-you', draftThankYou(event, profile))}>One note for everyone</button>
      </div>
      {cur && (() => {
        const { g, i } = cur;
        const body = noteFor(g);
        const phone = String(g.phone || '').trim();
        return (
          <div className="brow" style={{ padding: '14px var(--sp-4)' }}>
            <div className="f-name">{g.name}</div>
            {/* UX_02 amber budget: a noted gift is identification, not urgency — steel. */}
            {g.giftReceived && <p className="grounding" style={{ margin: '2px 0 0', color: 'var(--steel-soft)' }}>gift noted</p>}
            <p className="grounding" style={{ margin: 'var(--sp-2) 0 0', whiteSpace: 'pre-wrap' }}>{body}</p>
            <div className="actions-row" style={{ marginTop: 10 }}>
              {/* Opens the phone's own Messages or Mail with the note in it; nothing is sent from here. */}
              <ContactLink kind="text" value={phone} body={body} />
              <ContactLink kind="email" value={g.email} subject="Thank you" body={body} />
              <button className="mini" onClick={() => { try { navigator.clipboard.writeText(body); toast('Copied.'); } catch { /* nothing */ } }}>Copy</button>
              <button className="cta" onClick={() => markThanked(g, i)}>Mark thanked</button>
              {/* SKIP IS NOT THANKED (audit finding, 2026-09-18). This wrote
                  `thankYouSent: true` — byte-identical to "Mark thanked" one
                  line up — so a host who skipped four guests to thank in
                  person and two she'd decided not to thank was told "12 of
                  12 · That's everyone — every yes has a thank-you." Six
                  people had not been thanked and the app had erased the
                  difference. `thankYouSkipped` keeps the queue moving without
                  claiming the note was sent; the count below reads only
                  `thankYouSent`, so the tally is now true. */}
              <button className="mini" onClick={() => skip(i)}>Skip</button>
            </div>
          </div>
        );
      })()}
      {queue.length > 1 && <p className="grounding">Up next: {queue.slice(1, 4).map(x => String(x.g.name || '').split(' ')[0]).join(', ')}{queue.length > 4 ? '…' : ''}</p>}
    </>
  );
}
