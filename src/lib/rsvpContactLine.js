// ─── WHO SEES A GUEST'S PHONE OR EMAIL (owner, 12/3/2026, wording A) ────────
// The reply page's "How to reach you — optional" line. "Only your host sees it"
// was wrong when there are co-hosts: they see the guest list too. `hostFirst`
// is the host's first name, as the invite page already reads it.
export function rsvpContactLine(hostFirst) {
  const name = String(hostFirst || '').trim();
  return name
    ? `Optional. ${name} will use this to send you updates and day-of details. Only ${name} and anyone hosting with them can see it.`
    : 'Optional. Your host will use this to send you updates and day-of details. Only your hosts can see it.';
}

/** The note under "Send my reply": where a reply goes and who sees it. Only
 *  the who-sees-it clause follows the host's name (coordinator, 12/3/2026). */
export function rsvpReplyNote(hostFirst) {
  const name = String(hostFirst || '').trim();
  const who = name ? `Only ${name} and anyone hosting with them see it` : 'Only your hosts see it';
  return `Your reply goes straight to your host’s plan — nothing to install, no account. ${who}; the guest list stays private.`;
}
