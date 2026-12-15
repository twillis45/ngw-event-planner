// ─── THE OCCASION NOTE (owner Q3A, 12/14/2026) ────────────────────────────────────────────────────────────────────
// The host types what the trip is for ("our anniversary", "a honeymoon", "Mom's 70th birthday"); this writes the line
// she can paste to the front desk. Typed only, nothing sent, and said plainly: a hotel may or may not be able to.
export const REQUEST_CAVEAT = 'A request, not guaranteed. The front desk decides.';
export const OCCASION_CHOICES = ['our anniversary', 'our honeymoon', 'a birthday'];

export function occasionRequestText(note) {
  const what = String(note == null ? '' : note).trim().replace(/[.!\s]+$/, '');
  if (!what) return '';
  return `We’re celebrating ${what}: if possible, a late check-out or a quiet room. Thank you.`;
}
