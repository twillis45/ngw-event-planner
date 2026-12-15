// ─── ONE TAB TRAP FOR EVERY MODAL (a11y audit #12; dead-ends round 2, item 2, 12/15/2026) ────────
// aria-modal="true" promises containment: Tab cycles first <-> last inside the dialog and a Tab from outside it comes back in. The sheet
// (HostShellV2) used to carry this inline; the Guests kit (Who's going, Messages, Your invite) carried none, so on a phone Tab walked off
// the end of Messages into the page behind it. Both now call this one function.
// The stops: links, buttons, fields, a folded group's summary and anything with a tab index, drawn on screen, and not inside a closed <details>
// (Chrome still lays those out, but they are not tab stops).
const STOPS = 'a[href], button:not(:disabled), input:not(:disabled), select:not(:disabled), textarea:not(:disabled), summary, [tabindex]:not([tabindex="-1"])';

/** Keep the Tab key `e` inside `el`. Call it from a keydown handler; returns true when it moved focus itself. */
export function trapTab(el, e) {
  if (!el || e.key !== 'Tab') return false;
  const nodes = Array.from(el.querySelectorAll(STOPS))
    .filter((n) => n.offsetWidth > 0 || n.offsetHeight > 0 || n === document.activeElement)
    .filter((n) => { const d = n.closest('details:not([open])'); return !d || (n.tagName === 'SUMMARY' && n.parentElement === d); });
  if (!nodes.length) return false;
  const first = nodes[0], last = nodes[nodes.length - 1], a = document.activeElement;
  if (!el.contains(a)) { e.preventDefault(); first.focus(); return true; }
  if (!e.shiftKey && a === last) { e.preventDefault(); first.focus(); return true; }
  if (e.shiftKey && a === first) { e.preventDefault(); last.focus(); return true; }
  return false;
}
