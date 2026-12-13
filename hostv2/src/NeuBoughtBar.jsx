// ─── THE BOUGHT BAR (canvas W9, ?neu=1, phone) ──────────────────────────────────
// How far the shop has got, drawn as a green fill in a carved track with the count under it. Counts only: the
// money lives in the list and the footer, not repeated here.
export default function NeuBoughtBar({ bought, total }) {
  if (!(total > 0)) return null;
  const pct = Math.max(0, Math.min(100, Math.round((bought / total) * 100)));
  return (
    <div className="nbb" data-bought-bar>
      <div className="nbb-track" role="progressbar" aria-label="Bought so far" aria-valuemin={0} aria-valuemax={total} aria-valuenow={bought}><i className="nbb-fill" style={{ width: pct + '%' }} /></div>
      <p className="nbb-cap"><span>{bought} of {total} bought</span><span>{total - bought} left</span></p>
    </div>
  );
}
