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
/** Every guest who has not declined, one option EACH (two guests can share a name), for the helper form. Same-named guests are told
 *  apart by the guest's own `group` when each has a different one, else by list order: "Sam Ortiz", "Sam Ortiz (2)". */
export function guestOptions(guests) {
  const list = [];
  for (const g of Array.isArray(guests) ? guests : []) {
    const n = String((g && g.name) || '').trim();
    if (!n || !g.id || g.rsvp === 'No') continue;
    list.push({ id: g.id, name: n, group: String(g.group || '').trim() });
  }
  const by = {};
  for (const o of list) (by[o.name.toLowerCase()] = by[o.name.toLowerCase()] || []).push(o);
  for (const same of Object.values(by)) {
    const groups = same.map((o) => o.group.toLowerCase());
    const byGroup = same.length > 1 && groups.every(Boolean) && new Set(groups).size === same.length;
    same.forEach((o, i) => { o.label = same.length === 1 ? o.name : byGroup ? o.name + ' · ' + o.group : i === 0 ? o.name : o.name + ' (' + (i + 1) + ')'; });
  }
  return list;
}

export default function BringerPicker({ guests, extra, value, onChange, onCommit, onCancel, id, label, autoFocus = false, placeholder = 'A name, as you were told it', style,
  className, fieldStyle, noneLabel = 'Not named yet', otherLabel = 'Someone not on the list…', pickLabel = 'Pick from the guest list', textLabel, groups, hints, byId = false, guestId, onGuestId, helpingIds }) {
  // byId (the helper form): each guest is their own option, valued by id, and `onGuestId` reports which guest was picked (null for a
  // name that is not a guest). Bringing leaves it off and is unchanged.
  const grouped = bringerGroups(guests, extra);
  const gopts = byId ? guestOptions(guests) : [];
  const names = byId ? [...gopts.map((o) => o.name), ...grouped.extra] : [...grouped.guests, ...grouped.extra];
  const v = String(value || '');
  const pickedG = byId && guestId ? gopts.find((o) => o.id === guestId) : null;
  const onList = byId ? (!!pickedG || grouped.extra.some((n) => n.toLowerCase() === v.trim().toLowerCase())) : names.some((n) => n.toLowerCase() === v.trim().toLowerCase());
  const [typing, setTyping] = useState(() => !!v.trim() && !onList);
  const toOther = useRef(false);   // switching to typing is not a tap-away
  // THE PICKER TAKES THE SHAPE OF THE FIELD IT STANDS IN FOR (12/28/2026: at 820 the split's name field fell back to the 320px cap and
  // sat beside a dead column): `className` and `fieldStyle` dress the box itself, the drop down and the typed field alike.
  const box = className ? 'field ' + className : 'field';
  if (!names.length || typing) {
    return (
      <span style={{ display: 'inline-flex', gap: 'var(--sp-2)', alignItems: 'center', flexWrap: 'wrap', ...style }}>
        <input className={box} style={{ flex: '1 1 auto', minWidth: 0, ...fieldStyle }} id={id} aria-label={textLabel || label} autoFocus={autoFocus || toOther.current} data-bringer-text
          placeholder={placeholder} value={v}
          onChange={(e) => { setTyping(true); onChange(e.target.value); }}   // a typed name stays typed, even once the list learns it
          onBlur={() => onCommit && onCommit(v)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') { e.preventDefault(); onCommit && onCommit(v); }
            if (e.key === 'Escape' && onCancel) onCancel();
          }} />
        {names.some((n) => n.toLowerCase() !== v.trim().toLowerCase()) && (
          <button type="button" className="mini" onMouseDown={(e) => e.preventDefault()}
            onClick={() => { setTyping(false); onChange(''); if (onGuestId) onGuestId(null); }}>{pickLabel}</button>
        )}
      </span>
    );
  }
  const opt = (n) => { const h = hints && hints[n.toLowerCase()]; return <option key={n} value={n}>{h ? n + ' · ' + h : n}</option>; };
  const gopt = (o) => { const h = hints && (hints['g:' + o.id]); return <option key={o.id} value={'g:' + o.id}>{h ? o.label + ' · ' + h : o.label}</option>; };
  const current = byId ? (pickedG ? 'g:' + pickedG.id : (onList ? grouped.extra.find((n) => n.toLowerCase() === v.trim().toLowerCase()) : ''))
    : (onList ? names.find((n) => n.toLowerCase() === v.trim().toLowerCase()) : '');
  return (
    <select className={box} id={id} aria-label={label} autoFocus={autoFocus} data-bringer-pick style={{ ...style, ...fieldStyle }}
      value={current}
      onChange={(e) => {
        const next = e.target.value;
        if (next === OTHER) { toOther.current = true; setTyping(true); onChange(''); if (onGuestId) onGuestId(null); return; }
        if (byId && next.startsWith('g:')) { const o = gopts.find((x) => 'g:' + x.id === next); onChange(o ? o.name : ''); if (onGuestId) onGuestId(o ? o.id : null); if (onCommit) onCommit(o ? o.name : '', o ? o.id : null); return; }
        if (onGuestId) onGuestId(null);
        onChange(next);
        if (onCommit) onCommit(next);
      }}
      onBlur={() => { if (!toOther.current && onCommit) onCommit(current); }}
      onKeyDown={(e) => { if (e.key === 'Escape' && onCancel) onCancel(); }}>
      <option value="">{noneLabel}</option>
      {groups && helpingIds
        // "Who's got it" (owner approved 12/28): the people already helping come first, guests among them, then the other guests.
        ? [[groups.extra, [...gopts.filter((o) => helpingIds.includes(String(o.id))).map(gopt), ...grouped.extra.map(opt)]], [groups.guests, gopts.filter((o) => !helpingIds.includes(String(o.id))).map(gopt)]]
          .filter(([, l]) => l.length).map(([head, l]) => <optgroup key={head} label={head}>{l}</optgroup>)
        : groups
          ? [[groups.guests, byId ? gopts : grouped.guests, byId ? gopt : opt], [groups.extra, grouped.extra, opt]].filter(([, l]) => l.length).map(([head, l, f]) => (
            <optgroup key={head} label={head}>{l.map(f)}</optgroup>))
          : names.map(opt)}
      <option value={OTHER}>{otherLabel}</option>
    </select>
  );
}
