import { neuOn } from './neuMode.js';

// A PART FINISHES, AND HANDS OVER (behind ?neu=1; partDone.js, canvas WM1): what
// finishing means in words, who is bringing what (Food), and the engine's next
// step, with one lit key back to it. Shared by Food, Venue and Money.
export const neuIsOn = () => { try { return neuOn(window.location.search); } catch { return false; } };
export default function DoneCard({ copy, part, onBack }) {
  return (
    <div className="gk-card neu-handoff" data-part-handoff={part} role="status">
      <span className="neu-handoff-dot" aria-hidden="true" />
      <h2 className="neu-handoff-t">{copy.title}</h2>
      <p className="fine">{copy.line}</p>
      {copy.bringers.shown.length > 0 && (
        <ul className="neu-handoff-people" data-bringers>
          {copy.bringers.shown.map((b) => <li key={b.who + b.what}><b>{b.who}</b> · {b.what}</li>)}
          {copy.bringers.more > 0 && <li className="fine">and {copy.bringers.more} {copy.bringers.moreWord || 'more'}</li>}
        </ul>
      )}
      {copy.next && <p className="neu-handoff-next" data-next><span className="fine">Next in your plan</span> {copy.next.title}{copy.next.reason ? <span className="fine"> · {copy.next.reason}</span> : null}</p>}
      {onBack && <button type="button" className="neu-handoff-go" onClick={onBack}>Back to your next step</button>}
    </div>
  );
}

