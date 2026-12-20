// ─── THE HOST'S NAME HAS ONE READER (nye25 root H, 12/16/2026) ───────────────
// The one reader is hostNameFor (src/lib/hostNameFor.js) on the front end and
// host_name_for (backend/app/outward.py) on the server: an address is skipped
// and the next source answers. A page that reads `event.hostName ||
// event.hostNames` itself, or a payload that whitelists the raw `hostNames`,
// brings the address back ("Hosted by <address>"). Same shape as the
// single-source ratchets, but NOTHING is grandfathered: a guest-, helper-,
// family- or vendor-facing file reads the host line through the one function,
// or this fails naming the file and line. Never raise the count; fix the read.
// The rendered proof is theHostIsNeverNamedByAnAddressOnAGuestPage.test.mjs
// and backend/tests/test_the_public_payloads_never_carry_an_address.py.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const REPO = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '../..');
const DIRS = ['hostv2/src', 'src/lib'];
// The files a person who is not the host can open, or whose words go out to one.
// Named explicitly (the premise below fails if one is renamed) and swept by name
// so a new Guest*/Invite*/Helper*/Family*/Vendor*/Brief* file is covered at once.
const NAMED = [
  'hostv2/src/InviteV2.jsx', 'hostv2/src/HelperLinkV2.jsx', 'hostv2/src/FamilyViewV2.jsx', 'hostv2/src/VendorBriefV2.jsx',
  'hostv2/src/EventHashtag.jsx', 'hostv2/src/GuestUpdatesV2.jsx', 'hostv2/src/GuestAskV2.jsx', 'hostv2/src/inviteSockets.js',
  'src/lib/vendorBrief.js', 'src/lib/doItForMe.js', 'src/lib/helperJob.js', 'src/lib/eventHashtag.js', 'src/lib/inviteCard.js',
  'src/lib/inviteSend.js', 'src/lib/vendorDetailsMessage.js',
];
const SWEPT = /(Guest|Invite|Helper|Family|Vendor|Brief|Hashtag|Rsvp|Recap|Notice)/;
// The one file that reads it, and the host's own form, which WRITES what she typed.
const ALLOWED = new Set(['src/lib/hostNameFor.js', 'src/lib/inviteDesign.js']);
// A property read of the host line: x.hostName, x.hostNames, x['hostName'].
const RAW_READ = /\.host(?:Name|Names)\b|\[\s*['"]host(?:Name|Names)['"]\s*\]/;

const files = () => {
  const out = new Set(NAMED);
  for (const d of DIRS) {
    for (const f of fs.readdirSync(path.join(REPO, d))) {
      if (/\.(jsx?|mjs)$/.test(f) && SWEPT.test(f)) out.add(d + '/' + f);
    }
  }
  return [...out].filter((f) => !ALLOWED.has(f)).sort();
};
const code = (src) => src.split('\n').map((l, i) => [i + 1, l]).filter(([, l]) => !/^\s*(\/\/|\*|\/\*)/.test(l));

describe('the host line is read through hostNameFor, on every page a stranger opens', () => {
  it('(premise) the named files exist and the sweep reaches more than the named ones', () => {
    for (const f of NAMED) expect(fs.existsSync(path.join(REPO, f)), f).toBe(true);
    expect(files().length).toBeGreaterThan(NAMED.length);
  });
  it('(premise) the pattern catches the read it exists to stop', () => {
    expect(RAW_READ.test("const hostLine = String(event.hostName || event.hostNames || '').trim();")).toBe(true);
    expect(RAW_READ.test("const h = plan['hostNames'];")).toBe(true);
    expect(RAW_READ.test('const h = hostNameFor(event);')).toBe(false);
  });
  it('no guest-facing file reads .hostName or .hostNames itself', () => {
    const hits = [];
    for (const f of files()) {
      for (const [n, l] of code(fs.readFileSync(path.join(REPO, f), 'utf8'))) if (RAW_READ.test(l)) hits.push(f + ':' + n + '  ' + l.trim());
    }
    expect(hits, 'read it with hostNameFor(event, profile) from @app/lib/hostNameFor').toEqual([]);
  });
});
