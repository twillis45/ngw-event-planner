// ─── THE CONTENT SECURITY POLICY, AS A META TAG (SEC-4 recheck O2, 12/2/2026) ──
// GitHub Pages cannot set response headers, so the policy ships in each built
// index.html (hostv2 and hostv4 both import this). It is built from the same
// REACT_APP_* values the bundle bakes, so a new API, Supabase project, Sentry
// DSN or PostHog host updates the policy in the same build that starts calling
// it, instead of the two drifting apart.
//
// Every source below is one the code really loads (derived 12/2/2026):
//   · the API (REACT_APP_API_BASE_URL), which also relays PostHog (/api/relay);
//   · Supabase (REACT_APP_SUPABASE_URL): REST, auth, storage. No realtime;
//   · Sentry ingest, the host of REACT_APP_SENTRY_DSN, when one is baked;
//   · PostHog direct (us.i.posthog.com) only when no API or POSTHOG_HOST is set;
//   · Cloudflare Turnstile (src/components/SignInCheck.jsx): script + frame;
//   · this site in a frame: the Guests kit's invite preview (?invite-preview=);
//   · Google Maps Places (src/lib/maps.js, HostShellV2): script + calls;
//   · OpenWeather (src/lib/weather.js) and OpenStreetMap's geocoder (address
//     suggestions), called from the browser;
//   · Google Fonts (index.html): stylesheet + font files.
// img-src allows https: on purpose: a lodging card shows the listing's own
// share image (og:image) from whatever site the host pasted. Scripts, calls
// and frames are named hosts only, never a scheme or a wildcard.
//
// NOT HERE, AND WHY: frame-ancestors (anti-clickjacking) is ignored in a meta
// tag; it needs a response header (a CDN in front of Pages; see
// docs/security/EXTERNAL_TEST_KIT.md). Inline <style> blocks in index.html are
// allowed by their SHA-256 hash, computed from the final HTML at build time.
// The one component that renders its own <style> (LodgingCockpit's static CSS
// constant) is allowed the same way, by the hash of that exact text; the build
// fails if the constant ever stops being a plain static string.
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const TURNSTILE = 'https://challenges.cloudflare.com';
const MAPS = 'https://maps.googleapis.com';
const MAPS_STATIC = 'https://maps.gstatic.com';
const OPENWEATHER = 'https://api.openweathermap.org';
const OSM_GEOCODER = 'https://nominatim.openstreetmap.org';
const POSTHOG_DIRECT = 'https://us.i.posthog.com';
const FONTS_CSS = 'https://fonts.googleapis.com';
const FONTS_FILES = 'https://fonts.gstatic.com';

const originOf = (u) => {
  try { const x = new URL(String(u || '')); return /^https?:$/.test(x.protocol) ? x.origin : null; } catch { return null; }
};
const sentryOrigin = (dsn) => {
  try { const x = new URL(String(dsn || '')); return x.protocol === 'https:' ? `https://${x.host}` : null; } catch { return null; }
};
const uniq = (xs) => [...new Set(xs.filter(Boolean))];
const sha256 = (text) => 'sha256-' + createHash('sha256').update(text, 'utf8').digest('base64');

// Components that render a <style>{CONST}</style>, and the constant's name.
const COMPONENT_STYLES = [['./src/LodgingCockpit.jsx', 'CSS']];

/** The exact text of a component's static CSS constant (what React renders). */
export function staticCssOf(source, name, where = 'source') {
  const head = `const ${name} = \``;
  const at = source.indexOf(head);
  if (at < 0) throw new Error(`CSP: ${where} no longer defines ${head}...\``);
  const end = source.indexOf('`', at + head.length);
  const text = source.slice(at + head.length, end);
  // ${...} or a backslash escape would make the rendered text differ from the
  // source text, and the hash would silently stop matching.
  if (text.includes('${') || text.includes('\\')) {
    throw new Error(`CSP: ${where} ${name} must stay a plain static string (no \${} or escapes) to be hashed`);
  }
  return text;
}

/** SHA-256 hashes of the components' own <style> text, as CSP sources. */
export function componentStyleHashes() {
  return COMPONENT_STYLES.map(([rel, name]) => {
    const file = fileURLToPath(new URL(rel, import.meta.url));
    return sha256(staticCssOf(readFileSync(file, 'utf8'), name, rel));
  });
}

/** The policy for a build, from its REACT_APP_* values. */
export function buildCsp(env = {}, { styleHashes = [] } = {}) {
  const api = originOf(env.REACT_APP_API_BASE_URL);
  const supabase = originOf(env.REACT_APP_SUPABASE_URL);
  const posthog = env.REACT_APP_POSTHOG_HOST ? originOf(env.REACT_APP_POSTHOG_HOST) : (api ? null : POSTHOG_DIRECT);
  const directives = [
    ['default-src', ["'self'"]],
    ['script-src', ["'self'", TURNSTILE, MAPS]],
    ['connect-src', uniq(["'self'", api, supabase, sentryOrigin(env.REACT_APP_SENTRY_DSN), posthog,
      OPENWEATHER, OSM_GEOCODER, MAPS, TURNSTILE])],
    // 'self': the Guests kit previews the guest page in a same-origin <iframe>
    // (src/guestsKit/InvitePreview.jsx, ?invite-preview=).
    ['frame-src', ["'self'", TURNSTILE]],
    ['img-src', uniq(["'self'", 'data:', 'blob:', 'https:', supabase])],
    ['style-src', uniq(["'self'", ...styleHashes.map((h) => `'${h}'`), FONTS_CSS])],
    ['font-src', ["'self'", 'data:', FONTS_FILES]],
    ['media-src', ["'self'", 'blob:', 'data:']],
    ['worker-src', ["'self'"]],
    ['manifest-src', ["'self'"]],
    ['object-src', ["'none'"]],
    ['base-uri', ["'self'"]],
    ['form-action', ["'self'"]],
  ];
  // Google Maps draws its own images and styles from maps.gstatic.com.
  directives.find(([k]) => k === 'style-src')[1].push(MAPS_STATIC);
  return directives.map(([k, v]) => `${k} ${v.join(' ')}`).join('; ');
}

/** SHA-256 hashes of every inline <style> block, as CSP sources. */
export function inlineStyleHashes(html) {
  return [...html.matchAll(/<style(?:\s[^>]*)?>([\s\S]*?)<\/style>/g)]
    .map((m) => sha256(m[1]));
}

/** index.html with the policy as the first thing after <meta charset>. */
export function cspHtmlTransform(html, env = {}) {
  const csp = buildCsp(env, { styleHashes: [...inlineStyleHashes(html), ...componentStyleHashes()] });
  const tag = `<meta http-equiv="Content-Security-Policy" content="${csp}" />`;
  const charset = html.match(/<meta charset="[^"]*"\s*\/?>/i);
  if (charset) return html.replace(charset[0], `${charset[0]}\n    ${tag}`);
  return html.replace(/<head[^>]*>/i, (h) => `${h}\n    ${tag}`);
}

/** The Vite plugin: build only (the dev server's HMR runs inline code). */
export const cspPlugin = (env, command) => ({
  name: 'ngw-csp',
  apply: () => command === 'build',
  transformIndexHtml: { order: 'post', handler: (html) => cspHtmlTransform(html, env) },
});
