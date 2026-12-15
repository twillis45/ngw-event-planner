// ─── THE UPDATES AND QUESTIONS PAGE'S SECTIONS, ONE LIST (owner 12/15/2026: "the right panel, do we have the right filling with the sections listed") ───
// The Messages door opens this page (Updates and questions, the Guests kit). Its headings are named here, once, and the page
// (UpdatesPage.jsx) draws its headings from these labels while the sidebar's right plate (hostv2/src/plateSections.js) lists the same
// rows for the same inputs, so the plate and the page cannot drift. Pure: no fetch, no state.
import { getLastSyncTime } from '../lib/api/syncState';

export const UPDATES_LABEL = {
  post: 'Post an update',
  questions: 'Questions',
  opens: 'Who opened the invite',
  wentOut: 'Everything that went out',
  details: 'Send the day’s details',
  photos: 'Photos from guests',
};
/** The one line under "Send the day's details" on the page (its own words, so the plate says the same). */
export const UPDATES_DETAILS_SUB = 'Parking, what to wear, what to bring';

/** The day has come (the plan's date is today or past): photos from guests only open then. */
export const dayHasCome = (ev) => {
  const d = String(ev.date || '').slice(0, 10); if (!d) return false;
  const n = new Date();
  return d <= n.getFullYear() + '-' + String(n.getMonth() + 1).padStart(2, '0') + '-' + String(n.getDate()).padStart(2, '0');
};

/** Whether the page shows its photos row: the shell handed the kit its photo panel, the day has come, and the plan has synced. */
export const photosRowOn = (ev, hostHasPhotos) => !!hostHasPhotos && dayHasCome(ev) && !!getLastSyncTime(ev.id);

/**
 * The sections the page draws, in order, for this plan. A plan never saved to an account has no updates or questions to read, so its
 * page is the sign-in note and "Everything that went out" alone. ("Who opened the invite" needs the server's answer, so it is not listed here:
 * a row for a section that may not draw is the plate's one way to be wrong.)
 * @returns {Array<{ k: string, label: string, sub?: string }>}
 */
export function updatesSections(ev, { hostHasPhotos = false } = {}) {
  const synced = !!getLastSyncTime(ev.id);
  if (!synced) return [{ k: 'wentOut', label: UPDATES_LABEL.wentOut }];
  return [
    { k: 'post', label: UPDATES_LABEL.post },
    { k: 'questions', label: UPDATES_LABEL.questions },
    { k: 'wentOut', label: UPDATES_LABEL.wentOut },
    { k: 'details', label: UPDATES_LABEL.details, sub: UPDATES_DETAILS_SUB },
    ...(photosRowOn(ev, hostHasPhotos) ? [{ k: 'photos', label: UPDATES_LABEL.photos }] : []),
  ];
}
