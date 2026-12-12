// ─── THE THANK-YOU RUN IN THE DEPTH LOOK (?neu=1; canvas AF3, owner 12/12/2026) ──────────────────────────────
// One note at a time, drawn as a deck: the next note on top, the others stacked behind it. Text and Email open the phone's
// own Messages and Mail (ContactLink, the one source; shown only when the contact is real), Copy copies the note, "Mark thanked"
// is a RECORD that sends nothing, and Skip is not thanked. ThanksSheet owns every fact and every write; this draws them.
import { useEffect, useRef, useState } from 'react';
import { Glyph } from './glyphs';
import ContactLink from './ContactLink.jsx';
import { announce } from './neuAnnounce.js';

const initials = (n) => String(n || '').trim().split(/\s+/).slice(0, 2).map((w) => w[0] || '').join('').toUpperCase();
const first = (n) => String(n || '').trim().split(/\s+/)[0] || '';
const led = <i className="neu-led" aria-hidden="true" />;

// "SENT IT?" (owner 12/12/2026). Tapping Text, Email or Copy for a guest ARMS a question; when the host comes back to the page
// after leaving it (visibility or focus), one quiet prompt asks. This cannot know whether the message was sent, so it never marks
// anything: only a tap on Yes records "thanked", and Not yet just closes it.
export default function NeuThanksRun({ yes, sent, skipped, queue, noteFor, onGroupNote, markThanked, markAll, skip, toast }) {
  const [armed, setArmed] = useState(null);
  const [ask, setAsk] = useState(null);
  const left = useRef(false);
  // FOCUS NEVER DROPS TO THE BODY (reviewer 12/12): the "Sent it?" question and its Yes and Not yet go when it is answered. Yes records
  // this guest and the next note comes up, so focus goes to that note (or to the run, when it was the last); Not yet leaves the same
  // guest, so focus goes to the Mark thanked key that stays.
  const land = useRef(null);
  const cardRef = useRef(null);
  const markRef = useRef(null);
  const runRef = useRef(null);
  useEffect(() => {
    const how = land.current;
    if (!how) return;
    land.current = null;
    const t = how === 'stay' ? markRef.current : (cardRef.current || runRef.current);
    requestAnimationFrame(() => { try { if (t && t.isConnected) t.focus({ preventScroll: true }); } catch { /* fine */ } });   // a frame later, so a held Enter never presses the key it lands on
  });
  // it appears without a word otherwise: say it, once, through the one live region
  useEffect(() => {
    const a = ask != null ? queue.find((x) => x.i === ask) : null;
    if (a) announce('Sent it? To ' + first(a.g.name) + '. This can’t tell if the message went out; Yes only records it here.');
  }, [ask]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (armed == null) return undefined;
    left.current = false;
    const gone = () => { left.current = true; };
    const back = () => { if (left.current && document.visibilityState !== 'hidden') { left.current = false; setAsk(armed); setArmed(null); } };
    const vis = () => (document.visibilityState === 'hidden' ? gone() : back());
    document.addEventListener('visibilitychange', vis); window.addEventListener('blur', gone); window.addEventListener('focus', back);
    return () => { document.removeEventListener('visibilitychange', vis); window.removeEventListener('blur', gone); window.removeEventListener('focus', back); };
  }, [armed]);
  const cur = queue[0] || null;
  const asked = ask != null ? queue.find((x) => x.i === ask) : null;
  const next = queue.slice(1, 4);
  return (
    <div className="neu-af neu-af-run" data-neu data-thanks-run ref={runRef} tabIndex={-1} data-neu-ax-focus>
      {yes.length > 0 ? (
        <div className="neu-af-runhead">
          <span><span className="neu-af-fine">Thanked so far</span><b className="neu-af-bigcount">{sent + ' of ' + yes.length}</b></span>
          <button type="button" className="neu-af-plain" data-thanks-group onClick={onGroupNote}>One note for everyone</button>
        </div>
      ) : <p className="neu-af-sub">No confirmed guests on this one yet.</p>}
      {cur ? (() => {
        const { g, i } = cur;
        const body = noteFor(g);
        return (
          <>
            <div className="neu-af-deck" aria-live="polite">
              {queue.length > 2 ? <i style={{ '--n': 2 }} /> : null}
              {queue.length > 1 ? <i style={{ '--n': 1 }} /> : null}
              <article className="neu-af-note" data-thanks-card ref={cardRef} tabIndex={-1} data-neu-ax-focus aria-label={'Note for ' + g.name}>
                <div className="neu-af-card-head">
                  <span className="neu-af-disc is-sm" aria-hidden="true">{initials(g.name)}</span>
                  <span>{g.name}</span>
                  {g.giftReceived ? <span className="neu-af-giftnote"><Glyph name="gift" size={12} />gift noted</span> : null}
                </div>
                <p className="neu-af-note-body">{body}</p>
              </article>
            </div>
            <div className="neu-af-trio">
              <ContactLink kind="text" value={String(g.phone || '').trim()} body={body} className="neu-af-key" onClick={() => setArmed(i)} />
              <ContactLink kind="email" value={g.email} subject="Thank you" body={body} className="neu-af-key" onClick={() => setArmed(i)} />
              <button type="button" className="neu-af-key" onClick={() => { try { navigator.clipboard.writeText(body); toast('Copied.'); setArmed(i); } catch { /* nothing */ } }}>Copy</button>
            </div>
            {asked ? (
              <div className="neu-af-ask" data-sent-it role="group" aria-label="Sent it?">
                <p><b>Sent it?</b><span>{'To ' + first(asked.g.name) + '. This can’t tell if it went out; Yes only records it here.'}</span></p>
                <div className="neu-af-pairrow">
                  <button type="button" className="neu-af-cta" data-sent-yes onClick={() => { land.current = 'next'; setAsk(null); markThanked(asked.g, asked.i); }}>{led}Yes</button>
                  <button type="button" className="neu-af-key" onClick={() => { land.current = 'stay'; setAsk(null); }}>Not yet</button>
                </div>
              </div>
            ) : null}
            <div className="neu-af-pairrow">
              {/* with the question up, Yes is the one lit key; this one steps back to a plain key until it is answered */}
              <button type="button" className={asked ? 'neu-af-key' : 'neu-af-cta'} data-thanks-mark ref={markRef} onClick={() => markThanked(g, i)}>{asked ? null : led}Mark thanked</button>
              <button type="button" className="neu-af-key" data-thanks-skip onClick={() => skip(i)}>Skip</button>
            </div>
            <p className="neu-af-fine">Marking thanked records it here; it sends nothing.</p>
            {queue.length > 1 ? <button type="button" className="neu-af-key" data-thanks-rest onClick={markAll}>Mark all {queue.length} thanked</button> : null}
            {next.length > 0 ? (
              <div className="neu-af-next" aria-label={'Up next: ' + next.map((x) => String(x.g.name || '').split(' ')[0]).join(', ')}>
                <span>Up next</span>
                {next.map((x) => <span key={x.i} className="neu-af-disc is-sm" aria-hidden="true">{initials(x.g.name)}</span>)}
              </div>
            ) : null}
          </>
        );
      })() : (yes.length > 0 ? (
        <div className="neu-af-done">
          <span className="neu-af-donemark" aria-hidden="true"><Glyph name="tick" tone="ok" size={30} /></span>
          <p>
            <b>{skipped ? sent + ' thanked.' : 'That’s everyone.'}</b>
            <span>{skipped ? skipped + (skipped === 1 ? ' is' : ' are') + ' skipped and still unthanked.' : 'Every yes has a thank-you.'}</span>
          </p>
        </div>
      ) : null)}
    </div>
  );
}
