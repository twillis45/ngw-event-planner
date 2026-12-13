// ─── THE CALM TOP OF NEXT STEP, IN THE DEPTH LOOK (?neu=1; owner 12/13/2026: it still wore the old look) ──────────────
// No canvas board draws this screen (searched NV1, YP1, QE, WM3, Quiet: none carries "Quiet until"), so it is built from the
// neighbors' tokens: the headline is the one loud thing (the date the quiet ends), the status line under it, one carved plate
// for where the plan stands (a bead per part, the count in words, the handled parts by name, when the count moves), and ONE
// lit key. Nothing here owns a fact or a word: HostShellV2 passes the same headline, the same statusNode (its sole author),
// the same count line and expiry it printed before. Behind the flag only.
const led = <i className="neu-led" aria-hidden="true" />;

export default function NeuCalmTop({ head, status, receipt, segments = [], line = null, names = null, expiry = null, onLook }) {
  const showPlate = !!(line || names || segments.length);
  return (
    <section className="neu-cm" data-neu-cm>
      <h2 className="neu-cm-head" data-neu-cm-head>{head}</h2>
      {status}
      {receipt}
      {showPlate && (
        <div className="neu-cm-plate" data-neu-cm-plate>
          {segments.length > 0 && (
            <div className="neu-cm-dots" role="img" aria-label={line || undefined}>
              {segments.map((s, i) => <span key={i} className={'neu-cm-dot ' + (s.handled ? 'is-done' : 'is-open')} aria-hidden="true" />)}
            </div>
          )}
          {line && <p className="neu-cm-line">{line}</p>}
          {names && <p className="neu-cm-names">{names}</p>}
        </div>
      )}
      <button type="button" className="neu-af-cta neu-cm-look" data-neu-cm-look onClick={onLook}>{led}See what’s below  ▸</button>
      {expiry && <p className="neu-cm-fine" data-neu-cm-fine>{expiry}</p>}
    </section>
  );
}
