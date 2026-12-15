// ─── ONE PATTERN FOR A DISABLED CONTROL: IT SAYS WHY (dead-ends audit F5, 12/14/2026) ────────
// A button that is disabled with nothing on screen to explain it is a dead end ("Read this link" with an empty field above).
// Every such control spreads `whyOff(id, off, reason)` onto its button and draws `<WhyOff id off>reason</WhyOff>` beside it:
//   • while it is off, the button carries the reason as its title and points aria-describedby at the visible line;
//   • the line is drawn only while it is off, in the muted caption style; `quiet` keeps it for assistive tech only (a dial key
//     whose reason is plain from the screen, where a printed line would be clutter).
// Nothing here decides when a control is off: the caller's own `disabled` condition is passed in as `off`.
export const whyOff = (id, off, reason) => (off ? { disabled: true, title: reason, 'aria-describedby': id } : { disabled: false });
export function WhyOff({ id, off, quiet = false, children }) {
  if (!off) return null;
  return <span id={id} className={quiet ? 'why-off sr-only' : 'why-off'} data-why-off role="note">{children}</span>;
}
