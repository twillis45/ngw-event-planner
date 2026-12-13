// ─── THE CRAB ORDER, AS 72 SOCKETS (canvas CR1; ?neu=1) ──────────────────────
// What the order covers as one figure ("0 of 72"), one carved socket per crab the headcount needs (a covered crab
// is lit green), the sum in words, and, while there is no order, one plate: a starting point and one lit key that adds it.
// Everything is the crab plan's own: need, covered, the starting mix. The old sheet follows below it.
import './neu-crab.css';

export default function NeuCrabOrder({ title, need, covered, needCopy, rec, bushel, fine, onUse }) {
  if (!need) return null;
  const lit = Math.max(0, Math.min(covered || 0, need));
  const sockets = Math.min(need, 240);
  return (
    <section className="neu-crab" data-neu-crab aria-label="The crab order">
      <p className="neu-crab-kick">{title}</p>
      <div className="neu-crab-fig"><span className="neu-crab-k">The crab order · covered</span><span className="neu-crab-n" data-crab-figure>{lit} of {need}</span></div>
      <div className="neu-crab-sockets" data-crab-sockets role="img" aria-label={`${lit} of ${need} crabs covered`}>
        {Array.from({ length: sockets }, (_, i) => <span key={i} className={'neu-crab-s' + (i < lit ? ' is-lit' : '')} />)}
      </div>
      {needCopy && <p className="neu-crab-sum" data-crab-sum>{needCopy.replace(/ = about \d+ crabs$/, '') + ' = about ' + need + ' crabs'}</p>}
      {rec && (
        <div className="neu-crab-plate" data-crab-start>
          <span className="neu-crab-pk"><i className="neu-led" aria-hidden="true" />A starting point</span>
          <h2 className="neu-crab-pt">{rec.summary}</h2>
          {bushel && <p className="neu-crab-pn">{bushel}</p>}
          <button type="button" className="neu-crab-go" data-crab-add onClick={onUse}><i className="neu-led" aria-hidden="true" />Add {rec.summary}</button>
        </div>
      )}
      {fine && <p className="neu-crab-fine" data-crab-fine>{fine}</p>}
    </section>
  );
}
