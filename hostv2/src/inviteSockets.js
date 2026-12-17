// ─── THE CARD'S SOCKETS (the depth look's invite editor, canvas IV1) ──────────
// What the card still lacks, drawn on it as dashed sockets so she finds out on
// the card, not at Send: "Replies by +", "+ How guests reach you", "+ Hosted by".
// A fact a guest needs (the day, the hour, the place) sits there too, in the
// needs-you light, and holds Send (lib/inviteGaps, the one check hostv2 runs
// before any invite leaves). PURE: it reads the plan and says nothing new.
//   k      which part opens when it is tapped (the editor maps it: day, place, replyby, contact, who)
//   need   a fact guests need: the amber light
//   lit    the one optional socket worth doing next (Replies by): the blue light
import { inviteGaps } from '@app/lib/inviteGaps';
import { hostNameFor } from '@app/lib/hostNameFor';

export function inviteSockets(event) {
  const ev = event || {};
  const out = [];
  let gaps = [];
  try { gaps = inviteGaps(ev); } catch { gaps = []; }
  if (gaps.includes('date') || gaps.includes('time')) out.push({ k: 'day', label: gaps.includes('date') ? '+ The day and time' : '+ The time guests arrive', need: true });
  if (gaps.includes('place')) out.push({ k: 'place', label: '+ Where it is', need: true });
  if (!String(ev.rsvpDeadline || '').trim()) out.push({ k: 'replyby', label: 'Replies by +', lit: true });
  if (!String(ev.hostContact || '').trim()) out.push({ k: 'contact', label: '+ How guests reach you' });
  // The page prints Hosted by from the one host reader (InviteV2 hostLine): an address prints nothing.
  if (!hostNameFor(ev)) out.push({ k: 'who', label: '+ Hosted by' });
  return out;
}
