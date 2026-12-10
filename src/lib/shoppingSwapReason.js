// A swap's reason, as a host reads it. The authored alternatives are strings like
// "Frozen wings (Costco bag) - cheaper, bake at home", and normalizeAlternative leaves the
// parenthesis half-open in the note ("Costco bag) - cheaper, ..."). This closes it into
// one clause and starts the sentence with a capital. PURE; '' when there is no reason.
export function swapReason(note) {
  let s = String(note == null ? '' : note).trim();
  if (!s) return '';
  s = s.replace(/^([^()]*)\)\s*[—–-]\s*/, '$1, ').replace(/^([^()]*)\)\s*$/, '$1').trim();
  return s.charAt(0).toUpperCase() + s.slice(1);
}
