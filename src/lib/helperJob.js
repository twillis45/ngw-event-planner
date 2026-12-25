// ─── SENDING A HELPER THEIR JOB — ONE MESSAGE, ONE SHEET (owner, 12/18/2026) ──
// "Draft helper messages" and "Send <name> their job" open the shell's one comms
// sheet on the message helperMessageFor writes:
//   · helperMessageFor: the one composer (doItForMe.draftHelperMessage) fed by
//     the one reader (helperResponsibility), the run-of-show's own rows for that
//     person, and their link when there is one; plus how to reach them (a phone
//     for Text, an email for the app's Email button), both from their guest row.
//   · helperLinkPatch: which helpers have a link (silent, deduped; a link exists
//     whether or not the host goes on to send).
//   · helperLinkNotice: a failed link in plain words, and that the draft goes without it.
//   · crewRows: one row per helper (lib/helperResponsibility), with their own
//     answer when they gave one, for the crew page.
// The handoff record (the ledger's `about`) is the sheet's recordSend.
import { deriveHelperResponsibilities } from './helperResponsibility';
import { draftHelperMessage, helperDayRows } from './doItForMe';
import { effectiveRos } from './playbooks';
import { helperAskTitle } from './messageTimeline';
import { greetingName } from './inviteBatch';

// The name a text calls them (inviteBatch.greetingName): "Aunt Rose", never "Aunt".
const firstOf = (name) => greetingName(name) || 'them';
const guestOf = (event, guestId) => (guestId ? ((event && event.guests) || []).find((g) => g && g.id === guestId) : null) || null;

/**
 * How to reach one helper, from their guest row (the one place contact lives):
 * { name, first, phone, email } — digits for a text, a valid address for the
 * app's Email button; '' for what is not there. null when nobody holds a job
 * under that id.
 */
export function helperReach(event, helperId) {
  const { helpers } = deriveHelperResponsibilities(event) || { helpers: [] };
  const h = (helpers || []).find((x) => x.id === helperId);
  if (!h) return null;
  const guest = guestOf(event, h.guestId);
  const email = String((guest && guest.email) || '').trim();
  return {
    name: h.name, first: firstOf(h.name),
    phone: String((guest && guest.phone) || '').replace(/[^+\d]/g, ''),
    email: /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) ? email : '',
  };
}

/**
 * The one message to one helper: { helperId, name, first, phone, email, title,
 * subject, body } or null when nobody holds a job under that id. `link` is
 * their ?helper= page, or '' when none was made.
 */
export function helperMessageFor({ event, profile, helperId, link }) {
  const reach = helperReach(event, helperId);
  if (!reach) return null;
  const { helpers, responsibilities } = deriveHelperResponsibilities(event);
  const h = helpers.find((x) => x.id === helperId);
  const mine = (responsibilities || []).filter((r) => r.helperId === helperId);
  let rows = [];
  try { rows = helperDayRows(effectiveRos(event), h); } catch { rows = []; }
  const d = draftHelperMessage(event, profile, h, { responsibilities: mine, dayRows: rows, link });
  return { helperId, ...reach, title: helperAskTitle(h.name), subject: d.subject, body: d.body };
}

/** The helper's own page, from the code the server minted. */
export const helperPageUrl = (appUrl, code) => appUrl + '?helper=' + encodeURIComponent(code);

export function helperLinkPatch(event, helperId) {
  const cur = Array.isArray(event && event.helperLinkIds) ? event.helperLinkIds : [];
  return helperId && !cur.includes(helperId) ? { helperLinkIds: [...cur, helperId] } : {};
}

/** Email is offered only when THIS draft's mint succeeded for the helper asked. A helper_id rides with the email, and an old backend ignores
 *  it (and would email the first guest with that name), so any other result, or no mint at all, offers no Email (review HP2 F3). */
export const helperEmailOffered = (mintResult) => !!(mintResult && mintResult.ok === true);

/** Why there is no link on this draft, in plain words, and that the message goes without it. `kind` is the mint's. */
export function helperLinkNotice(kind, first) {
  const why = kind === 'signed-out' ? `Sign in to make ${first}’s link.`
    : kind === 'not-found' ? `${first}’s job hasn’t saved to your plan yet. Give it a moment, then try again.`
      : kind === 'not-configured' ? 'Helper links aren’t switched on here.'
        : kind === 'no-address' ? `The public link address is missing, so ${first}’s link can’t be made.`
          : `Couldn’t make ${first}’s link just now.`;
  return `${why} This message goes without it.`;
}

// `answers` is the latest answer per helper through their link, keyed by
// helperId (hostv2's helperAnswerByKey; lib/whoIsConfirmed reads the same).
export function crewRows(event, answers) {
  const said = (answers && typeof answers === 'object') ? answers : {};
  const { responsibilities } = deriveHelperResponsibilities(event) || { responsibilities: [] };
  const linked = Array.isArray(event && event.helperLinkIds) ? event.helperLinkIds : [];
  const byId = new Map();
  for (const r of responsibilities || []) {
    if (!byId.has(r.helperId)) {
      const g = guestOf(event, r.guestId);
      byId.set(r.helperId, {
        helperId: r.helperId, name: r.helperName, first: firstOf(r.helperName), jobs: [],
        linkSent: linked.includes(r.helperId),
        answer: (said[String(r.helperId)] && said[String(r.helperId)].state) || null,
        phone: !!String((g && g.phone) || '').replace(/[^+\d]/g, ''), email: !!String((g && g.email) || '').trim(),
      });
    }
    byId.get(r.helperId).jobs.push(r.label);
  }
  return [...byId.values()];
}

// The helper's page is hostv2's (?helper=). This names hostv2 beside the page
// the host is on; from hostv2 it is a no-op.
export const helperPageBase = (appUrl) => new URL('../hostv2/', appUrl).href;
