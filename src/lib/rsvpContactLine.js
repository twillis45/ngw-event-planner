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

/** The "Ask your host" card's line on the invite. A claimed co-host and the
 *  event's studio read guest questions too (every host route in
 *  guest_messages authorizes with rsvp._assert_event_studio_read), so it
 *  follows the contact line's wording (owner, 12/3/2026, wording A). */
export function guestAskLine(hostFirst) {
  const name = String(hostFirst || '').trim();
  const who = name ? `Only ${name} and anyone hosting with them can see it.` : 'Only your hosts can see it.';
  return `A question about the day — parking, timing, what to bring. ${who}`;
}

/** The invite footer's "opened" disclosure. host_invite_opens authorizes the
 *  same way as guest questions, so co-hosts and the studio see opens too
 *  (owner, 12/4/2026: worded like the ask line). */
export function openedLine(hostFirst) {
  const name = String(hostFirst || '').trim();
  return `${name ? `${name} and anyone hosting with them` : 'Your hosts'} can see when you last opened this invite.`;
}
