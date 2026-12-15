// ─── FEELING STUCK? (canvas HP1; ?neu=1) ─────────────────────────────────────
// One breath of reassurance, then the one move as a plate with one lit key, where the plan stands in a line, "How No
// Guesswork works" folded into a row, what is still to set up, and the way to ask. Same facts and doors as the old sheet.
import { Glyph } from './glyphs';
import { BRAND } from '@app/lib/brand';
import './neu-stuck.css';
import { headingMap } from './headingRows.js';

// THE PAGE'S SECTIONS, NAMED ONCE (owner 12/15/2026): the sidebar's right plate lists these same rows (plateSections.js).
export const STUCK_HEADINGS = [{ k: 'move', label: 'Next move' }, { k: 'how', label: 'How ' + BRAND.short + ' works' }, { k: 'still', label: 'Still to set up' }];
export const STUCK_LABEL = headingMap(STUCK_HEADINGS);
export default function NeuStuck({ lead, move, standing, howSub, how, foundations, askLabel, onAsk }) {
  return (
    <div className="neu-stuck" data-neu-stuck>
      <p className="neu-stuck-lead">{lead}</p>
      {move ? (
        <section className="neu-stuck-plate" data-stuck-move aria-label="Your next move">
          <span className="neu-stuck-k"><i className="neu-led" aria-hidden="true" />{move.kicker}</span>
          <h2 className="neu-stuck-h">{move.title}</h2>
          <button type="button" className="neu-stuck-go" data-stuck-go onClick={move.onGo}><i className="neu-led" aria-hidden="true" />{move.key}</button>
        </section>
      ) : <p className="neu-stuck-lead" data-stuck-none>Nothing is waiting on you right now.</p>}
      {standing && <p className="neu-stuck-line" data-stuck-standing>{standing}</p>}
      <details className="neu-stuck-how" data-stuck-how>
        <summary><span className="neu-stuck-howt"><span>{STUCK_LABEL.how}</span><small>{howSub}</small></span><Glyph name="chevron" size={12} className="chev" /></summary>
        <div className="neu-stuck-howb">{how.map((h, i) => <p key={i}>{h}</p>)}</div>
      </details>
      {foundations.length > 0 && (<>
        <p className="neu-stuck-line">{STUCK_LABEL.still}</p>
        {foundations.map((f, i) => (
          <button key={i} type="button" className="neu-stuck-row" onClick={f.onGo}><span>{f.label}</span><Glyph name="chevron" size={12} className="chev" /></button>
        ))}
      </>)}
      <button type="button" className="neu-stuck-ask" data-stuck-ask onClick={onAsk}>{askLabel}</button>
    </div>
  );
}
