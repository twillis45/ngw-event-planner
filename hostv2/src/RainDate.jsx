// ─── THE RAIN DATE, ON HER SIDE (audit batch 4; words approved 1/1/2027) ─────
// The block on Date & time, and its two sheets. The app's own buttons and field;
// nothing here writes (HostShellV2 does, through patchEvent).
import { useState } from 'react';
import { rainDateOf, rainRow, rainDateError, keepWords, hasFood } from '@app/lib/rainDate';

const stack = { display: 'flex', flexDirection: 'column', alignItems: 'stretch', gap: 'var(--sp-2)', marginTop: 'var(--sp-3)', width: '100%' };

export function RainDateBlock({ event, onAdd, onMove, onRemove }) {
  const day = rainDateOf(event);
  return (
    <div data-rain-date style={stack}>
      {day ? (
        <>
          <p className="of" style={{ margin: 0 }}>{rainRow(day)}</p>
          <p className="fine" style={{ margin: 0 }}>Nothing moves unless you say so.</p>
          <button type="button" className="mini" onClick={onMove}>Move to the rain date</button>
          <button type="button" className="mini" onClick={onRemove}>Remove the rain date</button>
        </>
      ) : (
        <>
          <button type="button" className="mini" onClick={onAdd}>Add a rain date</button>
          <p className="fine" style={{ margin: 0 }}>Optional. Your invite and vendor details will name it.</p>
        </>
      )}
    </div>
  );
}

export function RainDateSheet({ event, onSave }) {
  const [day, setDay] = useState(rainDateOf(event));
  const why = rainDateError(event, day);
  return (
    <div data-rain-sheet>
      <input className="field" type="date" aria-label="What’s the rain date?" value={day} style={{ minHeight: 'var(--tap-min)' }}
        onChange={(e) => {
          const v = e.target.value; setDay(v);
          // A year still being typed (0002) is not an answer yet.
          if (v >= '2000' && !rainDateError(event, v)) onSave(v);
        }} />
      {why && day >= '2000' && <p className="grounding warn-note" role="alert">{why}</p>}
    </div>
  );
}

export function MoveRainSheet({ event, onMove, onKeep }) {
  return (
    <div data-rain-move>
      <p className="v-meta">Steps you haven’t finished move too. Finished ones stay done.</p>
      {hasFood(event) && <p className="v-meta">Check what you’ve already bought or cooked. It may not keep until the new day.</p>}
      <div style={stack}>
        <button type="button" className="cta" onClick={onMove}>Move it</button>
        <button type="button" className="mini" onClick={onKeep}>{keepWords(event)}</button>
      </div>
    </div>
  );
}

