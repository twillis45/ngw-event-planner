// ─── WHO THE INVITATION IS FROM, ONCE (owner, 11/21/2026) ────────────────────
//
// Two stores answered it: `event.hostName` (the invite's "Hosted by", the
// guest notices, the vendor brief) and the profile name (Settings' "Your
// name", which signs her notes). "Who is the invitation from?" sat blank while
// the profile had her name, and the helper ask preferred the profile over the
// event — the opposite order to every other reader.
//
// The event's own line wins (she may write "Todd & Sarah" for one party);
// the profile name fills it when the event has none. PURE.
//
// `event.host` is the sample seeds' spelling of the same line (Renna's reads
// "Renna Quill"); nothing else wrote or read it, so the host went unknown.
const clean = (v) => String(v == null ? '' : v).trim();
// AN ADDRESS IS NOT A NAME (nye25 root H, 12/16/2026; #134, #142, #143). The
// host's account address stood in for her name on the vendor text ("it's
// <address>"), the guest page ("Hosted by <address>") and the vendor page
// ("Send to <address>"). A source that is only an email address is skipped; the
// next source answers, and with none, '' (never the address, never a guess).
// The server's copy is outward.host_name_for (same rule, one fixture).
const IS_ADDRESS = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const nameOnly = (v) => { const s = clean(v); return IS_ADDRESS.test(s) ? '' : s; };
// A host line kept as a list ("hostNames": [a, b]) is held to the same rule one
// entry at a time: addresses dropped, the names joined as the host line reads.
const namesOnly = (v) => (Array.isArray(v) ? v.map(nameOnly).filter(Boolean).join(' & ') : nameOnly(v));
export function hostNameFor(event, profile) {
  return namesOnly(event && event.hostName) || namesOnly(event && event.hostNames) || namesOnly(event && event.host)
    || nameOnly(profile && profile.name);
}

// ─── THE MONOGRAM (owner, 12/6/2026: "Add monogram ring"; the approved
// "Invite Foil Renders" round 3 draws its host Nessa's "V"). The first letter
// or digit of the host line (hostNameFor), else of the event's name, past any
// quote mark; '' when there is none. One helper for every paper. PURE.
export function monogramFor(event) {
  const m = (hostNameFor(event) || clean(event && event.name)).match(/[\p{L}\p{N}]/u);
  return m ? m[0].toLocaleUpperCase() : '';
}

// THE HOST'S SWITCH (owner, 12/6/2026: hosts need a way to turn it off). The
// monogram shows unless she turned it off (inviteMonogram 'off') or turned the
// artwork off (inviteCrest 'off', "purely typographic"). The one place both
// the invite and Design this page read it. PURE.
export function inviteMonogramOn(event) {
  return !!event && event.inviteMonogram !== 'off' && event.inviteCrest !== 'off';
}

// ─── IS THIS NAME THE HOST? (Renna audit P1-6, 11/22/2026) ───────────────────
// Steps owned by "Renna" were filed as a helper's job ("Send Renna their job",
// "Helpers 1 of 9") because the helper readers knew the host only as
// "host / you / me". A typed owner is the host when it is one of those words,
// or one of the people on the host line — full name or first name ("Todd &
// Sarah" names two). PURE.
const SELF_WORDS = /^(host|you|yours|me|myself|self|i)$/i;
const norm = (v) => clean(v).toLowerCase().replace(/[\u2018\u2019]/g, "'").replace(/\s+/g, ' ');
export function isHostName(name, event, profile) {
  const n = norm(name);
  if (!n) return false;
  if (SELF_WORDS.test(n)) return true;
  const people = norm(hostNameFor(event, profile)).split(/\s*(?:&|\+|\/|,|\band\b)\s*/).filter(Boolean);
  return people.some((p) => p === n || p.split(' ')[0] === n);
}

// ─── THE HOST IS THE GUEST OF HONOR (Renna audit P1-11, 11/22/2026) ──────────
// Renna plans her own 50th: the sample's host and honoree are one person, and
// the plan asked her whether her party was a surprise to her. True when the
// event's host name (hostNameFor, or a sample's `host` field) names the
// honoree: the same full name, or a lone first name that is the honoree's
// first name. Unknown on either side is false — never assumed.
const nameWords = (v) => clean(v).toLowerCase().replace(/[^a-z\s'-]/g, ' ').split(/\s+/).filter(Boolean);
export function hostIsHonoree(event, profile) {
  const host = nameWords(hostNameFor(event, profile) || (event && typeof event.host === 'string' ? event.host : ''));
  const hon = nameWords(event && event.honoree);
  if (!host.length || !hon.length) return false;
  if (host.join(' ') === hon.join(' ')) return true;
  return (host.length === 1 || hon.length === 1) && host[0] === hon[0];
}
