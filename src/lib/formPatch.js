// ONE FIELD, ONE WRITER (walkthrough #347, plan P0-1): a form saves what the
// host CHANGED, and nothing else. A form that writes every box it shows
// overwrites an answer another surface saved since it opened with its own
// stale empty copy; the card on Start to finish and the "What matters most"
// form both write the same heart fields, and that is how an answered moment
// was wiped. So a form keeps only her edits (a box she has not touched shows
// the event's own words, live), and its save is the edits that differ from
// what is stored. A box she emptied on purpose is an edit and does clear.
const clean = (v) => String(v == null ? '' : v).trim();

/** The patch a form save writes: her edits (trimmed) that differ from what is stored. */
export function changedFields(stored, edits, keys) {
  const out = {};
  const ev = stored || {};
  const want = keys || Object.keys(edits || {});
  for (const k of want) {
    if (!edits || !Object.prototype.hasOwnProperty.call(edits, k)) continue;
    const next = clean(edits[k]);
    if (next !== clean(ev[k])) out[k] = next;
  }
  return out;
}

// A WRITE KEEPS WHAT IT DOES NOT CARRY (launch item 6, 12/26/2026: a re-imported
// list cleared tables, kids, gifts and thank-yous). The same rule for a record
// that arrives from outside the form (a file row, a picked listing): a value it
// leaves blank says nothing, so the stored one stays.
export const isBlankValue = (v) => v == null || v === '' || v === '\u2014' || v === 0 || v === false || (Array.isArray(v) && !v.length);

/** `kept` with every value `incoming` actually carries; a field new to `kept` is added as it comes. */
export function keepCarried(kept, incoming) {
  const out = { ...(kept || {}) };
  for (const [k, v] of Object.entries(incoming || {})) if (!isBlankValue(v) || !(k in out)) out[k] = v;
  return out;
}
