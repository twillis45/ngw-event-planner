// ─── THE APPS SHIP A CONTENT SECURITY POLICY (SEC-4 recheck O2, 12/2/2026) ───
// GitHub Pages cannot set response headers, so hostv2 and hostv4 carried no CSP
// at all while the sign-in token sits in localStorage. The policy now ships as
// a <meta http-equiv> in each built index.html, built from the same REACT_APP_*
// values the bundle bakes (cspPolicy.mjs). A meta CSP cannot carry
// frame-ancestors; clickjacking stays for a header in front of Pages
// (docs/security/EXTERNAL_TEST_KIT.md).
//
// This reads each app's own index.html through the app's own transform, the
// same one `vite build` runs, so a policy dropped from either app fails here.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createHash } from 'node:crypto';
import { cspHtmlTransform, staticCssOf } from '../cspPolicy.mjs';

const here = path.dirname(fileURLToPath(import.meta.url));
const PROD = {
  REACT_APP_API_BASE_URL: 'https://ngw-events-api.onrender.com',
  REACT_APP_SUPABASE_URL: 'https://ewoggzxarpcwesqxsdoz.supabase.co',
  REACT_APP_SENTRY_DSN: 'https://abc123@o123.ingest.us.sentry.io/456',
};

const policyOf = (html) => {
  const m = html.match(/<meta http-equiv="Content-Security-Policy" content="([^"]+)"/);
  if (!m) return null;
  return Object.fromEntries(m[1].split(';').map((d) => d.trim()).filter(Boolean)
    .map((d) => { const [k, ...v] = d.split(/\s+/); return [k, v]; }));
};

for (const app of ['hostv2', 'hostv4']) {
  describe(`${app}: the built index.html carries a Content-Security-Policy`, () => {
    const src = readFileSync(path.resolve(here, '../..', app, 'index.html'), 'utf8')
      .replaceAll('%SITE_BASE%', '../');
    const html = cspHtmlTransform(src, PROD);
    const p = policyOf(html);

    it('has the meta, ahead of every style, stylesheet and script', () => {
      expect(p, 'no CSP meta').not.toBeNull();
      const at = html.indexOf('http-equiv="Content-Security-Policy"');
      for (const re of [/<style/, /<link[^>]+rel="stylesheet"/, /<script/]) {
        const m = html.match(re);
        if (m) expect(at, `CSP must come before ${re}`).toBeLessThan(m.index);
      }
    });

    it('never allows eval, a bare wildcard, or a scheme-wide script source', () => {
      const all = Object.values(p).flat();
      expect(all).not.toContain("'unsafe-eval'");
      expect(all).not.toContain('*');
      for (const k of ['script-src', 'connect-src', 'frame-src', 'default-src']) {
        expect(p[k], k).toBeDefined();
        expect(p[k].filter((s) => s === 'https:' || s === 'http:' || s.includes('*')), k).toEqual([]);
      }
      expect(p['script-src']).not.toContain("'unsafe-inline'");
    });

    it('script-src is this site plus the two loaders the code uses', () => {
      expect([...p['script-src']].sort()).toEqual(["'self'", 'https://challenges.cloudflare.com', 'https://maps.googleapis.com'].sort());
    });

    it('connect-src names the API, Supabase and Sentry from the build values', () => {
      for (const h of ["'self'", PROD.REACT_APP_API_BASE_URL, PROD.REACT_APP_SUPABASE_URL, 'https://o123.ingest.us.sentry.io']) {
        expect(p['connect-src'], h).toContain(h);
      }
    });

    // The Guests kit frames the guest's own page (?invite-preview=) from this
    // site, so 'self' must be framable; the only outside frame is Turnstile.
    it('frames only this site and Turnstile; no plugins; base and forms stay home', () => {
      expect([...p['frame-src']].sort()).toEqual(["'self'", 'https://challenges.cloudflare.com'].sort());
      expect(p['object-src']).toEqual(["'none'"]);
      expect(p['base-uri']).toEqual(["'self'"]);
      expect(p['form-action']).toEqual(["'self'"]);
    });
  });
}

it('a build with no API configured falls back to PostHog direct, never to a wildcard', () => {
  const p = policyOf(cspHtmlTransform('<html><head><meta charset="utf-8" /></head></html>', {}));
  expect(p['connect-src']).toContain('https://us.i.posthog.com');
  expect(Object.values(p).flat()).not.toContain('*');
});

// LodgingCockpit renders <style>{CSS}</style>. Without its hash in style-src the
// browser drops the whole stylesheet and the lodging surface renders unstyled.
it('allows LodgingCockpit\'s own <style> by the hash of the text React renders', () => {
  const src = readFileSync(path.resolve(here, '../src/LodgingCockpit.jsx'), 'utf8');
  const m = src.match(/const CSS = `([\s\S]*?)`;/);
  expect(m, 'LodgingCockpit still defines const CSS').not.toBeNull();
  const rendered = new Function('return `' + m[1] + '`')(); // the runtime value
  const hash = "'sha256-" + createHash('sha256').update(rendered, 'utf8').digest('base64') + "'";
  const p = policyOf(cspHtmlTransform('<html><head><meta charset="utf-8" /></head></html>', PROD));
  expect(p['style-src']).toContain(hash);
  expect(p['style-src']).not.toContain("'unsafe-inline'");
});

it('refuses to hash a component CSS constant that is no longer static', () => {
  expect(() => staticCssOf('const CSS = `a{color:${c}}`;', 'CSS')).toThrow(/plain static string/);
  expect(() => staticCssOf('const CSS = `a{content:"\\2014"}`;', 'CSS')).toThrow(/plain static string/);
  expect(() => staticCssOf('const STYLES = `a{}`;', 'CSS')).toThrow(/no longer defines/);
});
