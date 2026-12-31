// The reception's (or dinner's) place beside the venue: shown, changed and removed here; guest messages read it
// (doItForMe secondPlaceLine). Saves when she leaves the field, so Undo returns the whole earlier name.
export default function SecondPlaceRow({ event, save }) {
  const sp = event.secondPlace;
  if (!sp || !sp.name) return null;
  const word = String(sp.label || 'Reception');
  const commit = (e) => {
    const name = e.target.value.trim();
    if (name === sp.name) return;
    save({ patch: { secondPlace: name ? { label: word, name } : null }, msg: name ? `Saved: ${word.toLowerCase()} at ${name}.` : `Removed the ${word.toLowerCase()} place.` });
  };
  return (
    <div data-second-place>
      <label className="shelf-label" htmlFor="second-place" style={{ display: 'block', marginTop: 'var(--sp-3)' }}>{word} place</label>
      <input key={sp.name} id="second-place" className="field" type="text" defaultValue={sp.name} onBlur={commit}
        onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
        style={{ fontSize: 'var(--t-input)', padding: 'var(--field-compact)' }} />
    </div>
  );
}
