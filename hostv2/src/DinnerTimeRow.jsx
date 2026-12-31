import { useState } from 'react';
import { clock12, clock24 } from '@app/lib/clock';

// The trip dinner's time, set in Your days. Saves when she leaves the field, so Undo returns the whole earlier
// time, not the last part typed.
export default function DinnerTimeRow({ event, patchEvent }) {
  const saved = (event.celebration && event.celebration.time) || '';
  const [draft, setDraft] = useState(clock24(saved));
  const commit = () => {
    if (draft === clock24(saved)) return;
    patchEvent({ celebration: { ...(event.celebration || {}), time: draft } }, draft ? `The dinner is at ${clock12(draft)}.` : 'Dinner time cleared.');
  };
  return (
    <div>
      <label className="shelf-label" htmlFor="dinner-time" style={{ display: 'block', marginTop: 'var(--sp-3)' }}>What time is the dinner?</label>
      <input id="dinner-time" data-dinner-time className="field" type="time" value={clock24(draft)} onChange={(e) => setDraft(e.target.value)} onBlur={commit}
        onKeyDown={(e) => { if (e.key === 'Enter') e.currentTarget.blur(); }}
        style={{ fontSize: 'var(--t-input)', padding: 'var(--field-compact)' }} />
    </div>
  );
}
