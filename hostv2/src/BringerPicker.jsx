// BringerPicker — "who's bringing it", picked from the guest list (owner,
// 11/18/2026: "For who's bringing it. Make those drop downs from guest list").
//
// A dropdown of the guests who haven't declined, plus "Someone not on the
// list…", which opens a text field — a dish can come from the church
// kitchen, a neighbor or "the family", and the list is never the only truth.
// With no guest names yet it is the plain text field it always was. A name
// already saved that isn't on the list opens in the text field, unchanged.
import { useRef, useState } from 'react';

export const OTHER = '__other__';

/** Guest names a host can pick from: named, not declined, each once — then
 *  the helpers who are not guests (owner, 11/21/2026: "place to assign
 *  helpers"), from the helper engine's own list. */
export function bringerGroups(guests, extra) {
  const seen = new Set(); const out = []; const more = [];
  for (const g of Array.isArray(guests) ? guests : []) {
    const n = String((g && g.name) || '').trim();
    if (!n || (g && g.rsvp === 'No')) continue;
    const k = n.toLowerCase();
    if (seen.has(k)) continue;
    seen.add(k); out.push(n);
  }
  for (const x of Array.isArray(extra) ? extra : []) {
    const n = String(x || '').trim();
    const k = n.toLowerCase();
    if (!n || seen.has(k)) continue;
    seen.add(k); more.push(n);
  }
  return { guests: out, extra: more };
}
export function bringerNames(guests, extra) {
  const g = bringerGroups(guests, extra);
  return [...g.guests, ...g.extra];
}

// The same picker serves the helper form (owner, 12/18/2026: "when adding helper should be a drop down of the guests and added
// helpers"). Its words and shape are props, and every default is what the Bringing editor has always said:
//   noneLabel / otherLabel / pickLabel  the first option, the last option, the way back from typing
//   textLabel     the typed field's accessible name (the drop down's is `label`)
//   groups        { guests, extra } headings, so the two lists read as two (omitted: one flat list)
//   hints         { 'lowercased name': 'Pick up the ice' } shown beside a name that already has a job
export default function BringerPicker({ guests, extra, value, onChange, onCommit, onCancel, id, label, autoFocus = false, placeholder = 'A name, as you were told it', style,
  noneLabel = 'Not named yet', otherLabel = 'Someone not on the list…', pickLabel = 'Pick from the guest list', textLabel, groups, hints }) {
  const grouped = bringerGroups(guests, extra);
  const names = [...grouped.guests, ...grouped.extra];
  const v = String(value || '');
  const onList = names.some((n) => n.toLowerCase() === v.trim().toLowerCase());
  const [typing, setTyping] = useState(() => !!v.trim() && !onList);
  const toOther = useRef(false);   // switching to typing is not a tap-away
  if (!names.length || typing) {
    return (
      <span style={{ display: 'inline-flex', gap: 'var(--sp-2)', alignItems: 'center', flexWrap: 'wrap', ...style }}>
        <input className="field" style={{ flex: '1 1 auto', minWidth: 0 }} id={id} aria-label={textLabel || label} autoFocus={autoFocus || typing} data-bringer-text
          placeholder={placeholder} value={v}
          onChange={(e) => onChange(e.target.value)}
          onBlur={() => onCommit && onCommit(v)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') { e.preventDefault(); onCommit && onCommit(v); }
            if (e.key === 'Escape' && onCancel) onCancel();
          }} />
        {names.length > 0 && (
          <button type="button" className="mini" onMouseDown={(e) => e.preventDefault()}
            onClick={() => { setTyping(false); onChange(''); }}>{pickLabel}</button>
        )}
      </span>
    );
  }
  const opt = (n) => { const h = hints && hints[n.toLowerCase()]; return <option key={n} value={n}>{h ? n + ' · ' + h : n}</option>; };
  const current = onList ? names.find((n) => n.toLowerCase() === v.trim().toLowerCase()) : '';
  return (
    <select className="field" id={id} aria-label={label} autoFocus={autoFocus} data-bringer-pick style={style}
      value={current}
      onChange={(e) => {
        const next = e.target.value;
        if (next === OTHER) { toOther.current = true; setTyping(true); onChange(''); return; }
        onChange(next);
        if (onCommit) onCommit(next);
      }}
      onBlur={() => { if (!toOther.current && onCommit) onCommit(current); }}
      onKeyDown={(e) => { if (e.key === 'Escape' && onCancel) onCancel(); }}>
      <option value="">{noneLabel}</option>
      {groups
        ? [[groups.guests, grouped.guests], [groups.extra, grouped.extra]].filter(([, l]) => l.length).map(([head, l]) => (
          <optgroup key={head} label={head}>{l.map(opt)}</optgroup>))
        : names.map(opt)}
      <option value={OTHER}>{otherLabel}</option>
    </select>
  );
}
