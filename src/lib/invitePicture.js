// ─── THE INVITATION PICTURE, SAID IN WORDS (owner report, 12/8/2026) ─────────
// The invite email leads with a picture of the host's chosen invite style
// (hostv2 inviteCardSend draws it and uploads it). When it could not be made,
// the email used to go out as the plain card and nobody said so: she found out
// from her own inbox. Now the send sheet says it before anything goes out, and
// why, in one place: this module is every screen's words for it. PURE.
//
// The reason is read from what failed: the upload's status (commApi
// uploadInviteCard throws "invite card → 503"), a lost connection, or the
// drawing itself. Never a code, never "something went wrong" when a cause is known.

export const PICTURE_WORDS = {
  head: 'The invitation picture couldn’t be made.',
  plain: 'You can try again, or send with the plain card, which has the same day, place and reply buttons but not your invite’s look.',
  making: 'Making your invitation picture…',
  retry: 'Try the picture again',
  sendPlain: 'Send with the plain card',
};

/** Why the picture failed, as one sentence a host can act on. `err` is whatever was thrown. */
export function pictureFailureLine(err) {
  const m = String((err && err.message) || err || '');
  if (/→ 503/.test(m)) return 'Pictures can’t be stored right now.';
  if (/→ 401|→ 403/.test(m)) return 'Your sign-in needs renewing.';
  if (/→ 409|→ 404/.test(m)) return 'This plan isn’t saved to your account yet.';
  if (/→ 413/.test(m)) return 'The picture came out too large to send.';
  if (/→ 502|→ 5\d\d/.test(m)) return 'It couldn’t be saved on our side.';
  if (/Comm API not configured/i.test(m)) return 'Sending isn’t set up on this device.';
  if (err && err.drawFailed) return 'This device couldn’t draw it.';
  if (/failed to fetch|networkerror|load failed|network|offline|no connection/i.test(m) || (err && err.name === 'TypeError')) return 'There’s no connection.';
  return 'It stopped for a reason we couldn’t read.';
}
