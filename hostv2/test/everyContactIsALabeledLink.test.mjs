// ─── NO SURFACE BUILDS ITS OWN CALL, TEXT OR EMAIL LINK ───────────────────────
// Owner, 12/8/2026 (contact glyphs): every contact link is one component,
// ContactLink.jsx: a glyph and a word, shown only for a real value. This reads
// source, so a NEW surface cannot bring a bare `<a href="tel:…">Call</a>` back:
//
//   (a) a tel:, sms: or mailto: string anywhere in hostv2/src or the guests kit
//       outside ContactLink.jsx is a failure, unless it is listed here with why;
//   (b) an <a> whose href comes from a tel/sms/mailto builder or a link to a
//       messaging app is a failure, unless it is listed here with why.
// Both lists are EXACT: an entry that no longer matches fails too, so the lists
// can only shrink or be argued for in review.
import { describe, it, expect } from 'vitest';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { parse } from '@babel/parser';

const HERE = path.dirname(fileURLToPath(import.meta.url));
const REPO = path.resolve(HERE, '../..');
const ROOTS = [path.join(REPO, 'hostv2/src'), path.join(REPO, 'src/guestsKit')];
const rel = (f) => path.relative(REPO, f).split(path.sep).join('/');

const walk = (d) => fs.readdirSync(d, { withFileTypes: true }).flatMap((e) => {
  const p = path.join(d, e.name);
  if (e.isDirectory()) return e.name === '__tests__' ? [] : walk(p);
  return /\.jsx?$/.test(e.name) && !/\.test\./.test(e.name) ? [p] : [];
});
const walkAst = (n, fn) => {
  fn(n);
  for (const [k, v] of Object.entries(n)) {
    if (k === 'loc' || /Comments$/.test(k)) continue;
    for (const c of Array.isArray(v) ? v : [v]) if (c && typeof c.type === 'string') walkAst(c, fn);
  }
};

const SCHEME = /\b(tel|sms|mailto):/;
const BUILDER = /smsHref|SmsHref|MailHref|textItHref|mailtoHref|contactHref|wa\.me|\b(tel|sms|mailto):/;

const literals = [];
const anchors = [];
for (const f of ROOTS.flatMap(walk)) {
  const raw = fs.readFileSync(f, 'utf8');
  const file = rel(f);
  const ast = parse(raw, { sourceType: 'module', plugins: ['jsx'] }).program;
  walkAst(ast, (n) => {
    if (n.type === 'StringLiteral' && SCHEME.test(n.value)) literals.push({ file, line: n.loc.start.line, text: n.value });
    if (n.type === 'TemplateElement' && SCHEME.test(n.value.raw)) literals.push({ file, line: n.loc.start.line, text: n.value.raw });
    if (n.type === 'JSXOpeningElement' && n.name.type === 'JSXIdentifier' && n.name.name === 'a') {
      const h = n.attributes.find((a) => a.name && a.name.name === 'href');
      if (h && BUILDER.test(raw.slice(h.start, h.end))) anchors.push({ file, line: n.loc.start.line, href: raw.slice(h.start, h.end) });
    }
  });
}

// (a) The one place a scheme is written is the builder.
describe('a tel:, sms: or mailto: string is written in one file', () => {
  const home = literals.filter((l) => l.file === 'hostv2/src/ContactLink.jsx');
  const rest = literals.filter((l) => l.file !== 'hostv2/src/ContactLink.jsx');
  it('the builder writes them (premise: the scan finds what it should)', () => {
    expect(home.length).toBeGreaterThanOrEqual(2);
  });
  it('no other source writes one', () => {
    expect(rest.map((l) => `${l.file}:${l.line} ${JSON.stringify(l.text)}`)).toEqual([]);
  });
});

// (b) Anchors that hand a message to the phone's own app without being a ContactLink.
// Each is a send-queue or share act whose label names the act (UX_07), not a contact
// link: it carries a drafted message, is lit as the step's one action, and its href is
// built by lib/inviteBatch or lib/guestUpdatesKit with the guest's own link. Not part of
// this wave; the owner has not ruled on glyphs for the send queues.
const ALLOWED_ANCHORS = [
  // [file, href source prefix, why]
  ['hostv2/src/HostShellV2.jsx', "href={'https://wa.me/", 'WhatsApp is a brand, not a UI glyph: it stays word-only (owner, 12/8/2026)'],
  ['hostv2/src/HostShellV2.jsx', "href={contactHref('text', g.phone, { body })}", 'the guest nudge: a lit CTA that names the act ("Text Dana the nudge") and records that she was nudged'],
  ['hostv2/src/HostShellV2.jsx', "href={contactHref('email', email, { subject: d.subject", 'the guest nudge by mail: a lit CTA that names the act ("Email Dana the nudge")'],
  ['hostv2/src/InviteToTheList.jsx', 'href={smsHref(current, textBody)}', 'invite queue, one guest at a time: a lit CTA with its own sent-tracking'],
  ['hostv2/src/InviteToTheList.jsx', 'href={smsHref(g, textBody)}', 'invite list row: carries the invite text and its own sent-tracking'],
  ['hostv2/src/NudgeTheList.jsx', 'href={smsHref(current, textBody)}', 'nudge queue, one guest at a time: a lit CTA with its own sent-tracking'],
  ['src/guestsKit/SendSheet.jsx', 'href={smsHref(g, textBody, own)}', 'the kit send sheet: carries the invite text with her own link'],
  ['src/guestsKit/TextQueue.jsx', 'href={smsHref(g, body, own)}', 'the kit text queue: carries the message with her own link'],
  ['src/guestsKit/UpdatesPage.jsx', 'href={textItHref(draft)}', 'the updates page "Text it yourself": a draft with no recipient'],
  ['src/guestsKit/UpdatesPage.jsx', 'href={textItHref(out)}', 'the updates page "Text it yourself": a draft with no recipient'],
];
describe('an anchor to a messaging app is a ContactLink, or is listed with its reason', () => {
  const key = (a) => a.file + ' ' + a.href;
  it('every such anchor is allowed', () => {
    const unlisted = anchors.filter((a) => !ALLOWED_ANCHORS.some(([f, p]) => f === a.file && a.href.startsWith(p)));
    expect(unlisted.map((a) => `${a.file}:${a.line} ${a.href.slice(0, 70)}`), 'draw it with <ContactLink> (glyph and word), or list it above with why').toEqual([]);
  });
  it('every allowed entry still exists (the list cannot go stale)', () => {
    const stale = ALLOWED_ANCHORS.filter(([f, p]) => !anchors.some((a) => a.file === f && a.href.startsWith(p)));
    expect(stale.map(([f, p]) => `${f} ${p}`)).toEqual([]);
    expect(new Set(anchors.map(key)).size).toBe(anchors.length);
  });
});

describe('the surfaces owner named draw ContactLink', () => {
  const src = (f) => fs.readFileSync(path.join(REPO, f), 'utf8');
  const uses = (f, n = 1) => (src(f).match(/<ContactLink\b/g) || []).length >= n;
  const sites = [
    ['hostv2/src/HostShellV2.jsx', 'the vendor row, the helper line, the draft sheet, support, the bureau, guest detail', 11],
    ['hostv2/src/ThanksSheet.jsx', 'the thank-you sheet', 2],
    ['hostv2/src/DayPage.jsx', 'the day page helper', 1],
    ['hostv2/src/VendorBriefV2.jsx', 'the vendor brief', 3],
    ['hostv2/src/InviteV2.jsx', 'the invite', 2],
    ['hostv2/src/LodgingCockpit.jsx', 'the lodging cockpit', 2],
    ['src/guestsKit/GuestsPage.jsx', 'the guest sheet', 3],
  ];
  for (const [f, what, n] of sites) it(`${what} (${f})`, () => expect(uses(f, n)).toBe(true));

  it('guest detail keeps its icon-only buttons, and says why', () => {
    const s = src('hostv2/src/HostShellV2.jsx');
    for (const k of ['call', 'text', 'email']) expect(s).toMatch(new RegExp('<ContactLink kind="' + k + '" value=\\{g\\.(phone|email)\\} name=\\{first\\} iconOnly />'));
    expect(s).toContain('ICON-ONLY ON PURPOSE');
    expect(s, 'the inline 24-grid icons are gone').not.toMatch(/ICON_(CALL|TEXT|MAIL)\b/);
  });
  it('WhatsApp stays word-only: no glyph, no ContactLink', () => {
    const s = src('hostv2/src/HostShellV2.jsx');
    const at = s.indexOf("href={'https://wa.me/?text='");
    const el = s.slice(s.lastIndexOf('<a ', at), s.indexOf('</a>', at));
    expect(el).toContain('Open WhatsApp');
    expect(el).not.toMatch(/<Glyph|<ContactLink|<svg/);
  });
  it('no phone-and-text call is built from a bare digits string any more', () => {
    for (const f of ['hostv2/src/HostShellV2.jsx', 'hostv2/src/DayPage.jsx', 'hostv2/src/ThanksSheet.jsx']) {
      expect(src(f), f).not.toMatch(/replace\(\/\[\^\+\\d\]\/g, ''\)/);
    }
  });
});
