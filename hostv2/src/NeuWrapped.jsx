// ─── NEXT STEP, ONCE THE PLAN IS DONE, IN THE DEPTH LOOK (?neu=1; owner 12/12/2026: "needs redesign") ───────────────
// It was an editorial page: a green label, 38px display type, a paragraph, hairline-divided rows, a lone outlined key, a green foot —
// about 560px to say four facts, and it lit "Save what worked" while its own sentence said something was still owed.
// Now: one status line, the title, the owed thing as ONE tappable row that goes straight to it, two carved readouts side by side, and
// the one lit key is whatever needs the host now (settle up, or what's due; "Save what worked" only when nothing is owed).
// Nothing here owns a fact: HostShellV2 passes the same figures and honest copy the old page printed (lib/afterOwed, lib/budgetCopy).
import { Glyph } from './glyphs';

const led = <i className="neu-led" aria-hidden="true" />;

export default function NeuWrapped({ title, owed, guests, spend, onOwed, onSave }) {
  const owedLit = owed.count > 0;
  return (
    <section className="neu-wr" data-wrapped>
      <p className="neu-wr-kick"><i className="neu-light is-done" aria-hidden="true" />Behind you</p>
      <h2 className="neu-wr-title">{title}</h2>
      {owedLit ? (
        <button type="button" className="neu-wr-owed" data-wrapped-owed onClick={onOwed}>
          <i className="neu-light is-needs" aria-hidden="true" />
          <span className="neu-wr-owed-t"><b>Still owed</b>{owed.text}{owed.count > 1 ? ' · +' + (owed.count - 1) + ' more' : ''}</span>
          <Glyph name="chevron" size={12} />
        </button>
      ) : null}
      <div className="neu-wr-pair">
        <div className="neu-wr-read" data-wrapped-guests>
          <span className="neu-wr-label">Guests</span>
          <b className="neu-wr-value">{guests.value}</b>
          <span className="neu-wr-sub">{guests.sub}</span>
        </div>
        <div className="neu-wr-read" data-wrapped-spend>
          <span className="neu-wr-label"><i className={'neu-light ' + (spend.state === 'inside' ? 'is-done' : spend.state === 'over' ? 'is-needs' : 'is-open')} aria-hidden="true" />Final spend</span>
          <b className="neu-wr-value">{spend.value}</b>
          <span className="neu-wr-sub">{spend.sub}</span>
        </div>
      </div>
      {owedLit ? (
        <>
          <button type="button" className="neu-af-cta" data-wrapped-lit onClick={onOwed}>{led}{owed.act}</button>
          <button type="button" className="neu-af-key" data-wrapped-save onClick={onSave}>Save what worked</button>
        </>
      ) : <button type="button" className="neu-af-cta" data-wrapped-lit data-wrapped-save onClick={onSave}>{led}Save what worked</button>}
      <p className="neu-af-fine">So your next one starts ahead.</p>
    </section>
  );
}
