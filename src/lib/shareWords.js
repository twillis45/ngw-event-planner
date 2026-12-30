import { isSolemnEvent } from './solemn';

/** What a share sheet carries with the invite link: { title, text }. One place
 *  for the host's share, the Guests page and a guest passing it on. */
export function shareWords(event, url, { own = false, past = false } = {}) {
  const name = String((event && event.name) || '').trim() || 'our event';
  // Mourning (lib/solemn): the day's own name and the invite's own ask, nothing else.
  if (isSolemnEvent(event)) return { title: name, text: past ? `${name}: ${url}` : `${name}. Please let us know if you’ll be joining us: ${url}` };
  if (past) return { title: `Looking back on ${name}`, text: `Looking back on ${name}: ${url}` };
  if (own) return { title: `I’m going to ${name}`, text: `I’m going to ${name} — come too! RSVP here: ${url}` };
  return { title: `You’re invited — ${name}`, text: `You’re invited to ${name}. RSVP here: ${url}` };
}
