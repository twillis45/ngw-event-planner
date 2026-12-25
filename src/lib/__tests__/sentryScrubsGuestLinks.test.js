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
