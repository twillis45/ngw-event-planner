// ─── ONE SPLITTER FOR A TYPED LIST (owner's iPad, 12/26/2026) ─────────────────
// "Two kids' meals (ages 6, 9)" is one thing: a separator inside brackets separates nothing. Every reader of a guest's
// words or a typed needs list splits here. A bracket with no partner protects nothing, so a stray "(" cannot swallow
// the rest of the list (the allergy after it).
const OPEN = '([{（';
const SHUT = ')]}）';
/** `text` cut at `sep` wherever it falls outside brackets; each part trimmed, empty parts dropped. */
export function splitList(text, sep = /,/) {
  const s = String(text == null ? '' : text);
  const open = [];
  const masked = s.split('');
  for (let i = 0; i < s.length; i += 1) {
    if (OPEN.includes(s[i])) open.push(i);
    else if (SHUT.includes(s[i]) && open.length) masked.fill('_', open.pop(), i + 1);
  }
  const parts = [];
  let from = 0;
  for (const m of masked.join('').matchAll(new RegExp(sep.source, sep.flags.replace('g', '') + 'g'))) {
    parts.push(s.slice(from, m.index));
    from = m.index + m[0].length;
  }
  parts.push(s.slice(from));
  return parts.map((x) => x.trim()).filter(Boolean);
}
