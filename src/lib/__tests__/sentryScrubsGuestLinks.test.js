// ─── SENTRY NEVER GETS A GUEST'S LINK (review finding, 12/25/2026) ───────────
// ?rsvp=CODE&g=TOKEN opens a guest's own invite and returns her phone and
// email, so the link is a credential. Every hook Sentry sends through (errors,
// transactions, spans, breadcrumbs) runs the one scrub in lib/sentry.js.
jest.mock('@sentry/react', () => ({
  init: jest.fn(),
  browserTracingIntegration: jest.fn(() => 'tracing'),
  captureException: jest.fn(),
}));

const fs = require('fs');
const path = require('path');

const CODE = 'INVITECODE123';
const TOKEN = 'guestTokenAAAAAAAAAAAAAAAA';
const PAGE = `https://app.example.test/?rsvp=${CODE}&g=${TOKEN}&reply=Yes`;
const API = `https://api.example.test/api/public/invite/${CODE}`;

function options() {
  const env = { ...process.env };
  process.env.REACT_APP_SENTRY_DSN = 'https://k@o0.ingest.sentry.io/1'; // init is mocked: nothing is sent
  process.env.NODE_ENV = 'production';
  let Sentry;
  jest.isolateModules(() => {
    Sentry = require('@sentry/react');
    require('../sentry').initSentry();
  });
  process.env = env;
  return Sentry.init.mock.calls[Sentry.init.mock.calls.length - 1][0];
}

const clean = (out) => {
  const s = JSON.stringify(out);
  expect(s).not.toContain(TOKEN);
  expect(s).not.toContain(CODE);
  return s;
};

const crumbs = () => [
  { category: 'navigation', data: { from: `/?rsvp=${CODE}&g=${TOKEN}`, to: `/?g=${TOKEN}#rsvp=${CODE}` } },
  { category: 'fetch', data: { url: API, method: 'GET' } },
  { category: 'console', message: `failed on ${PAGE}`, data: { arguments: [PAGE, { href: PAGE }] } },
];

const spans = () => [
  { description: `GET ${API}`, data: { url: API, 'http.url': `${API}?g=${TOKEN}`, 'http.query': `?g=${TOKEN}`, referrer: PAGE } },
];

describe('every Sentry hook strips the guest link', () => {
  it('beforeSend: request url, query string, referrer, message, breadcrumbs', () => {
    const out = options().beforeSend({
      message: PAGE,
      request: { url: PAGE, query_string: `rsvp=${CODE}&g=${TOKEN}`, headers: { Referer: PAGE } },
      exception: { values: [{ type: 'Error', value: `boom at ${PAGE}` }] },
      extra: { where: PAGE },
      breadcrumbs: crumbs(),
    });
    const s = clean(out);
    expect(s).toContain('https://app.example.test/?rsvp=');
    expect(s).toContain('reply=Yes');
  });

  it('beforeSendTransaction: transaction name, trace data, request and spans', () => {
    clean(options().beforeSendTransaction({
      type: 'transaction',
      transaction: `/?rsvp=${CODE}&g=${TOKEN}`,
      request: { url: PAGE, headers: { Referer: PAGE } },
      contexts: { trace: { data: { url: PAGE } } },
      spans: spans(),
      breadcrumbs: crumbs(),
    }));
  });

  it('beforeSendSpan: a span sent on its own', () => {
    clean(options().beforeSendSpan(spans()[0]));
  });

  it('beforeBreadcrumb: a copy is cleaned, the logged object is left alone', () => {
    const hook = options().beforeBreadcrumb;
    crumbs().forEach((c) => clean(hook(c)));
    const logged = { href: PAGE };
    logged.self = logged;
    hook({ category: 'console', data: { arguments: [logged] } });
    expect(logged.href).toBe(PAGE);
  });

  it('leaves look-alike names alone', () => {
    const url = 'https://app.example.test/?img=1&rsvps=2&flag=3';
    expect(options().beforeSend({ request: { url } }).request.url).toBe(url);
  });
});

describe('one Sentry door', () => {
  it('only lib/sentry.js imports the Sentry SDK, in either shell', () => {
    const root = path.resolve(__dirname, '../../..');
    const walk = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory()
      ? (d.name === '__tests__' || d.name === 'node_modules' ? [] : walk(path.join(dir, d.name)))
      : [path.join(dir, d.name)]));
    const users = ['src', 'hostv2/src'].flatMap((d) => walk(path.join(root, d)))
      .filter((f) => /\.(m?js|jsx|tsx?)$/.test(f) && /['"]@sentry\//.test(fs.readFileSync(f, 'utf8')))
      .map((f) => path.relative(root, f));
    expect(users).toEqual(['src/lib/sentry.js']);
  });
});

// ─── EVERY CAPABILITY LINK, NOT ONLY THE GUEST'S (12/25/2026) ────────────────
// A vendor, helper, family, portal or intake link opens a page with no sign-in,
// and sign-in returns carry tokens. LINK_SECRETS in lib/sentry.js is the one list.
const SECRET = 'capabilityBBBBBBBBBBBBBBBB';
const ROOT = path.resolve(__dirname, '../../..');
const files = (dir) => fs.readdirSync(dir, { withFileTypes: true }).flatMap((d) => (d.isDirectory()
  ? (d.name === '__tests__' || d.name === 'node_modules' ? [] : files(path.join(dir, d.name)))
  : [path.join(dir, d.name)]));

describe('every capability link is stripped', () => {
  const NAMES = ['rsvp', 'g', 'vendor', 'helper', 'family', 'portal', 'intake', 'session_id',
    'docusign_access_token', 'docusign_refresh_token', 'access_token', 'refresh_token', 'token_hash', 'code'];

  it.each(NAMES)('%s, in a query or a hash, through every hook', (name) => {
    const o = options();
    ['?', '#', '?a=1&'].forEach((lead) => {
      const url = `https://app.example.test/${lead}${name}=${SECRET}`;
      [o.beforeSend({ request: { url } }), o.beforeSendTransaction({ transaction: url }),
        o.beforeSendSpan({ data: { url } }), o.beforeBreadcrumb({ data: { to: url } })]
        .forEach((out) => expect(JSON.stringify(out)).not.toContain(SECRET));
    });
  });

  it('every /api/public route the server declares loses its code or token', () => {
    const dir = path.join(ROOT, 'backend/app/routers');
    const routes = fs.readdirSync(dir).filter((f) => f.endsWith('.py'))
      .flatMap((f) => [...fs.readFileSync(path.join(dir, f), 'utf8')
        .matchAll(/@router\.\w+\(\s*"(\/api\/public\/[^"]*)"/g)].map((m) => m[1]))
      .filter((r) => /\{\w*(code|token)\}/.test(r));
    expect(routes.length).toBeGreaterThan(0);
    const leaked = routes.filter((r) => options().beforeSend({
      request: { url: `https://api.example.test${r.replace(/\{\w*(code|token)\}/, SECRET)}` },
    }).request.url.includes(SECRET));
    expect(leaked).toEqual([]);
  });

  // A NEW PARAMETER CANNOT BE MISSED: every name either shell reads off an
  // address is a secret (LINK_SECRETS) or is named here as not one.
  const NOT_SECRET = ['admin', 'answer', 'atab', 'auser', 'authdebug', 'debug', 'demo', 'devrole',
    'docusign_account_name', 'docusign_connected', 'docusign_expires_in', 'edit', 'elegant', 'email',
    'embed', 'enginePreview', 'event', 'event_id', 'fee_id', 'focus', 'from', 'guests',
    'invite-preview', 'kind', 'micdebug', 'mode', 'name', 'neu', 'observatory', 'observe', 'open',
    'palette', 'parts', 'pass_cancel', 'pass_paid', 'people', 'peoplefixture', 'q', 'qaSeed', 'reply',
    'shell', 'sim', 'slice', 'splashfull', 'splashhold', 'state', 'stripe_paid', 'tfs', 'theme', 'tid',
    'voice', 'welcome'];

  const paramsRead = (src) => {
    const holders = [...src.matchAll(/(\w+)\s*=\s*new URLSearchParams\(/g)].map((m) => `\\b${m[1]}`);
    const receivers = ['searchParams', 'URLSearchParams\\((?:[^()]|\\([^()]*\\))*\\)\\)?', ...holders];
    const read = new RegExp(`(?:${receivers.join('|')})\\.(?:get|has)\\(\\s*['"]([\\w-]+)['"]`, 'g');
    return [...src.matchAll(read)].map((m) => m[1]);
  };

  it('every link parameter the app reads is classified', () => {
    const { LINK_SECRETS } = require('../sentry');
    const read = ['src', 'hostv2/src'].flatMap((d) => files(path.join(ROOT, d)))
      .filter((f) => /\.(m?js|jsx|tsx?)$/.test(f))
      .flatMap((f) => paramsRead(fs.readFileSync(f, 'utf8')));
    // The reader still sees the routing: each page link is found.
    expect(read).toEqual(expect.arrayContaining(['rsvp', 'g', 'vendor', 'helper', 'family', 'portal', 'intake']));
    expect([...new Set(read)].filter((n) => !LINK_SECRETS.includes(n) && !NOT_SECRET.includes(n))).toEqual([]);
  });

  it('PostHog drops every one of them too', () => {
    const { LINK_SECRETS } = require('../sentry');
    const { cleanUrl } = require('../analytics');
    LINK_SECRETS.forEach((name) => ['?', '#'].forEach((lead) => {
      expect(cleanUrl(`https://app.example.test/x${lead}${name}=${SECRET}`, 'app.example.test')).not.toContain(SECRET);
    }));
  });
});
