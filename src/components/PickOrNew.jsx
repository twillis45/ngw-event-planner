import { useState } from 'react';
import { mergePickOptions, newPickValue } from '../lib/pickOrNew';

// A select with a "New …" door: pick one of the options, or open one text box
// for something new. Replaces text-over-<datalist>, which a phone shows no list
// for (owner, 12/8/2026). The one component both the host shell (hostv2/src) and
// the guests kit (src/guestsKit) import; neither may carry its own copy.
//   · it commits the moment a choice is made (these fields save on change);
//   · a stored value that is not in `options` still shows (appended);
//   · the new-value box commits on Enter or blur; Escape cancels it.
const NEW = '__new__';

export default function PickOrNew({ options, value, onPick, label, newLabel = 'New…', noneLabel, className = 'field', style }) {
  const v = String(value == null ? '' : value).trim();
  const [adding, setAdding] = useState(false);
  if (adding) {
    // "New group…" names the box "New group": the ellipsis is the door, not the name.
    const name = String(newLabel).replace(/…$|\.\.\.$/, '').trim();
    return (
      <input className={className} style={style} aria-label={name} placeholder={'Name the ' + name.replace(/^New\s+/i, '')} autoFocus autoComplete="off"
        onBlur={(e) => { const t = newPickValue(e.target.value); setAdding(false); if (t) onPick(t); }}
        onKeyDown={(e) => {
          if (e.key === 'Enter') e.currentTarget.blur();
          if (e.key === 'Escape') { e.currentTarget.value = ''; e.currentTarget.blur(); }
        }} />
    );
  }
  const opts = mergePickOptions([], options, v);
  return (
    <select className={className} style={style} aria-label={label} value={v}
      onChange={(e) => (e.target.value === NEW ? setAdding(true) : onPick(e.target.value))}>
      {noneLabel ? <option value="">{noneLabel}</option> : null}
      {opts.map((x) => <option key={x} value={x}>{x}</option>)}
      <option value={NEW}>{newLabel}</option>
    </select>
  );
}
