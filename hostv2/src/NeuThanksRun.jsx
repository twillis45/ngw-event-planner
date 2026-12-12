// ─── THE THANK-YOU RUN IN THE DEPTH LOOK (?neu=1; canvas AF3, owner 12/12/2026) ──────────────────────────────
// One note at a time, drawn as a deck: the next note on top, the others stacked behind it. Text and Email open the phone's
// own Messages and Mail (ContactLink, the one source; shown only when the contact is real), Copy copies the note, "Mark thanked"
// is a RECORD that sends nothing, and Skip is not thanked. ThanksSheet owns every fact and every write; this draws them.
import { Glyph } from './glyphs';
import ContactLink from './ContactLink.jsx';

const initials = (n) => String(n || '').trim().split(/\s+/).slice(0, 2).map((w) => w[0] || '').join('').toUpperCase();
const led = <i className="neu-led" aria-hidden="true" />;

export default function NeuThanksRun({ yes, sent, skipped, queue, noteFor, onGroupNote, markThanked, markAll, skip, toast }) {
  const cur = queue[0] || null;
  const next = queue.slice(1, 4);
  return (
    <div className="neu-af neu-af-run" data-neu data-thanks-run>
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
              <article className="neu-af-note" data-thanks-card>
                <div className="neu-af-card-head">
                  <span className="neu-af-disc is-sm" aria-hidden="true">{initials(g.name)}</span>
                  <span>{g.name}</span>
                  {g.giftReceived ? <span className="neu-af-giftnote"><Glyph name="gift" size={12} />gift noted</span> : null}
                </div>
                <p className="neu-af-note-body">{body}</p>
              </article>
            </div>
            <div className="neu-af-trio">
              <ContactLink kind="text" value={String(g.phone || '').trim()} body={body} className="neu-af-key" />
              <ContactLink kind="email" value={g.email} subject="Thank you" body={body} className="neu-af-key" />
              <button type="button" className="neu-af-key" onClick={() => { try { navigator.clipboard.writeText(body); toast('Copied.'); } catch { /* nothing */ } }}>Copy</button>
            </div>
            <div className="neu-af-pairrow">
              <button type="button" className="neu-af-cta" data-thanks-mark onClick={() => markThanked(g, i)}>{led}Mark thanked</button>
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
