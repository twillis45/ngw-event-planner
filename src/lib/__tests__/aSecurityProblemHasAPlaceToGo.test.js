/** @jest-environment node */
// A SECURITY PROBLEM HAS A PLACE TO GO (owner, 12/2/2026). A researcher finds
// the contact two ways: /.well-known/security.txt (RFC 9116) at the site root,
// and a "Reporting a security problem" page that sits with the legal pages,
// built from docs/legal/SECURITY_POLICY_DRAFT.md by the same publish script and
// linked wherever Terms and Privacy are.
const fs = require('fs');
const path = require('path');
const { POLICIES, publishPolicies, buildSecurityTxt } = require('../../../scripts/policy-publish-core.js');
const { BRAND } = require('../brand');
const { publishedPolicies } = require('../policyLinks');

const ROOT = path.resolve(__dirname, '../../..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const SITE = 'https://events.noguessworksystems.com';
// info@ for now (owner, 12/2/2026: the mail host cannot add security@). The
// address lives ONLY on the page source's **Contact:** line; security.txt is
// generated from it, so a switch to security@ is a one-line change there.
const CONTACT = 'info@noguessworksystems.com';
const PAGE_URL = `${SITE}/hostv2/legal/security.html`;

describe('security.txt (RFC 9116)', () => {
  // public/ is copied verbatim to the site root by the release build; the
  // dot-directory survives because the site deploys with actions/deploy-pages
  // (no Jekyll) and public/.nojekyll is already served at the root.
  const file = 'public/.well-known/security.txt';

  test('is at /.well-known/security.txt in the root build\'s public folder', () => {
    expect(fs.existsSync(path.join(ROOT, file))).toBe(true);
  });

  const fields = () => {
    const out = {};
    for (const line of read(file).split(/\r?\n/)) {
      const m = /^([A-Za-z-]+):\s*(.+)$/.exec(line);
      if (m) (out[m[1].toLowerCase()] = out[m[1].toLowerCase()] || []).push(m[2].trim());
    }
    return out;
  };

  test('names the contact, the policy page, the canonical address and English', () => {
    const f = fields();
    expect(f.contact).toEqual([`mailto:${CONTACT}`]);
    expect(f.policy).toEqual([PAGE_URL]);
    expect(f.canonical).toEqual([`${SITE}/.well-known/security.txt`]);
    expect(f['preferred-languages']).toEqual(['en']);
  });

  test('is generated from the page source, so the contact lives in one place', () => {
    const result = publishPolicies(POLICIES.map((p) => ({ ...p, source: read(p.file) })));
    const page = result.pages.find((p) => p.slug === 'security');
    expect(read(file)).toBe(buildSecurityTxt(page));
    const src = read('docs/legal/SECURITY_POLICY_DRAFT.md');
    expect(src.split(/[\s<>(),;]+/).filter((w) => /@noguessworksystems\.com/.test(w))).toEqual([CONTACT]);
  });

  test('expires once, in the future, and no more than a year out (RFC 9116 §2.5.5)', () => {
    const f = fields();
    expect(f.expires).toHaveLength(1);
    expect(f.expires[0]).toMatch(/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}(\.\d+)?Z$/);
    const at = Date.parse(f.expires[0]);
    expect(at).toBeGreaterThan(Date.now());
    expect(at - Date.now()).toBeLessThanOrEqual(366 * 24 * 3600 * 1000);
  });

  test('the release workflow checks the built site carries it, so a build that drops it fails', () => {
    const wf = read('.github/workflows/pages-from-source.yml');
    expect(wf).toMatch(/build\/\.well-known\/security\.txt/);
    expect(wf).toMatch(/build\/hostv2\/legal\/security\.html/);
  });
});

describe('the "Reporting a security problem" page', () => {
  test('is built by the same publish script as the other legal pages', () => {
    expect(POLICIES.map((p) => p.slug)).toContain('security');
    const result = publishPolicies(POLICIES.map((p) => ({ ...p, source: read(p.file) })));
    expect(result.ok).toBe(true);
    const page = result.pages.find((p) => p.slug === 'security');
    expect(read('hostv2/public/legal/security.html')).toBe(page.html);
  });

  const text = () => read('hostv2/public/legal/security.html').replace(/<[^>]+>/g, ' ').replace(/&rsquo;|&#39;|’/g, "'").replace(/\s+/g, ' ');

  test('says how to report, what to include, and what is in scope', () => {
    const t = text();
    expect(t).toMatch(/Reporting a security problem/);
    expect(t).toContain(CONTACT);
    expect(t).toMatch(/steps to reproduce/i);
    expect(t).toMatch(/events\.noguessworksystems\.com/);
    expect(t).toMatch(/\bAPI\b/);
  });

  test('lists what is not allowed', () => {
    const t = text();
    for (const rule of [/load|denial of service/i, /social engineering/i, /other people's data/i, /real emails or text messages/i, /live payments?/i]) {
      expect(t).toMatch(rule);
    }
  });

  test('promises an acknowledgement in 3 business days, no bounty, and the good-faith line as ruled', () => {
    const t = text();
    expect(t).toMatch(/within 3 business days/i);
    expect(t).toMatch(/no bug bounty/i);
    expect(t).toMatch(/won't take legal action against good-faith research that follows these rules/i);
  });

  test('is linked wherever Terms and Privacy are', () => {
    expect(BRAND.policies.security).toBe('legal/security.html');
    const app = 'https://events.noguessworksystems.com/hostv2/';
    expect(publishedPolicies(BRAND.policies, app).map((p) => [p.label, p.url])).toContainEqual(['Security', `${app}legal/security.html`]);
  });
});
