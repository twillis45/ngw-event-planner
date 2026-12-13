// ─── A NEW ALLERGY REOPENS IT (canvas C24, ?neu=1) ──────────────────────────────
// The card the food page leads with when a reply adds a need after Dietary needs was noted.
// Words come from lib/dietReopen; this draws them: who, what, open again, noted needs beside the new one.
export default function NeuDietReopen({ copy }) {
  if (!copy) return null;
  return (
    <>
    <section className="neu-reopen" data-diet-reopen aria-label="New from a reply">
      <p className="nr-kicker">New from a reply</p>
      <h2 className="nr-title">{copy.title}</h2>
      <p className="nr-line">{copy.line}</p>
      <ul className="nr-chips">
        {copy.chips.map((c) => <li key={c.label} className="nr-chip" data-chip {...(c.allergy ? { "data-chip-allergy": "" } : {})} {...(c.isNew ? { 'data-chip-new': '' } : {})}>{c.label}{c.isNew ? ' · new' : ''}</li>)}
      </ul>
    </section>
    {copy.rows && copy.rows.length ? (
      <ul className="nr-rows" data-reopen-rows aria-label="What this touches">
        {copy.rows.map((r) => <li key={r.label} className="nr-row" data-reopen-row><span>{r.label}</span><span className="nr-v">{r.value}</span></li>)}
      </ul>
    ) : null}
    </>
  );
}
