// WHY THE REPLY LINK ISN'T READY, AND WHAT TO DO ABOUT IT: one chooser for
// every place that says it (the kit's send sheets, the Share the link line,
// hostv2's own draft sheet). Owner's iPad, 12/8/2026: a signed-in host was told
// "Sign in to send it" with a Sign in button that did nothing, on a sample plan.
// The words and the action are chosen together here, so a button is never
// offered that cannot change the answer (UX_07: a button does what it says).
//
//   { head, why, tail, action, label }
//   action: 'sign-in' (opens the host's sign-in) | 'open-app' (a link out, no
//           host to sign in with) | 'try-again' (check again; signed in, it
//           first asks the account to take this plan's waiting save) | 'none'
//
// `host` is the kit host context ({ openSignIn, sample, ... }); `signedIn` is
// the account's own answer (sendKit readAcct), never guessed from the host.

// The kit's own words (no host to sign in with): it can only point to the
// current app. Inside hostv2 the kit uses the host words (audit F-13).
export const LINK_WHY = {
  unpublished: 'Your plan isn’t saved to your account yet. Open it once in the current app, signed in, and it saves.',
  'not-configured': 'Replies aren’t switched on for this app.',
  unavailable: 'We couldn’t reach your reply page. Check your connection and try again.',
};

export const SAMPLE_WHY = 'This is a sample plan, only here to look around, so nothing can be sent from it.';
export const SIGNED_IN_UNPUBLISHED = 'We couldn’t confirm this plan is saved online yet, so its reply link doesn’t work yet. Try again in a moment.';

export function linkNotReady({ reason, signedIn = false, host = null, where = 'kit' } = {}) {
  const head = 'Your reply link isn’t ready.';
  // A SAMPLE is never published, by design: signing in cannot change that, so
  // there is no button at all (owner, 12/8/2026).
  if (host && host.sample) return { head: 'This is a sample plan.', why: SAMPLE_WHY, tail: '', action: 'none', label: '' };
  if (reason !== 'unpublished') {
    return { head, why: LINK_WHY[reason] || LINK_WHY.unavailable, tail: 'Nothing can go out without it.', action: 'try-again', label: 'Try again' };
  }
  // SIGNED IN + unpublished: sign-in is already done, so it is never offered.
  // What is missing is the plan's copy in the account (or its reply code); the
  // one real thing to do is ask again, which first retries this plan's save.
  if (signedIn) return { head, why: SIGNED_IN_UNPUBLISHED, tail: 'Nothing can go out without it.', action: 'try-again', label: 'Try again' };
  if (host && host.openSignIn) {
    // Two surfaces, two existing sentences (hostv2's own sheet says "save this plan").
    const why = where === 'shell' ? 'Sign in to save this plan, then try again.' : 'Sign in to send it. Your plan comes with you.';
    return { head, why, tail: 'Nothing can go out without it.', action: 'sign-in', label: where === 'shell' ? 'Sign in to save' : 'Sign in' };
  }
  // hostv2's own sheet is never "the current app": with no sign-in to open it can only ask again.
  if (where === 'shell') return { head, why: LINK_WHY.unavailable, tail: 'Nothing can go out without it.', action: 'try-again', label: 'Try again' };
  return { head, why: LINK_WHY.unpublished, tail: 'Nothing can go out without it.', action: 'open-app', label: 'Open it in the current app' };
}
