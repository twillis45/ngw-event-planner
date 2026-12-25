// The harness the helper message specs share: the rsvpsync bundle (a fake Supabase session and an API base, so a
// signed-in host's Email button renders), a made-up plan with three helpers who can be reached three ways, and every
// request answered here. NOTHING real is sent: the mint, the email and the Messages read are mocked at fake hosts.
// All names and addresses are synthetic (@example.test).
import { previewUrl } from '../deployBase.mjs';
import { dateIn, settled } from './fixtures.mjs';

export const BASE = previewUrl(Number(process.env.PW_RSVPSYNC_PORT || 5277));
export const PROJECT = 'https://rsvpsync.supabase.co';
export const API = 'https://rsvpsync-mock.invalid';
const STUDIO = '11111111-2222-3333-4444-555555555555';
const T_LOADED = '2026-11-21T12:00:00.000000+00:00';
export const EVENT_ID = 'one-helper-msg';

export const fakeSession = () => ({
  access_token: 'fake.access.token', refresh_token: 'fake-refresh', token_type: 'bearer',
  expires_in: 999999, expires_at: Math.floor(Date.now() / 1000) + 999999,
  user: { id: '99999999-8888-7777-6666-555555555555', email: 'host@example.invalid', aud: 'authenticated', role: 'authenticated' },
});

// Jordan: a phone AND an email. Sam: only a phone. Taylor: neither (a helper off the list's contact book).
export const PLAN = {
  id: EVENT_ID, name: 'Friendsgiving at Pine Street', type: 'friendsgiving', createdAt: '2026-11-01T10:00:00.000Z',
  guestMode: 'list', venue: 'Pine Street Commons', venueAddress: '12 Pine Street', venueCity: 'Springfield', venueState: 'IL',
  startTime: '16:00', startTimeSource: 'host', hostName: 'Casey Morgan',
  guestEstimate: 6, guestCountSource: 'host', budget: [], vendors: [],
  guests: [
    { id: 'g-jordan', name: 'Jordan Avery', phone: '(555) 010-0101', email: 'jordan.helper@example.test', rsvp: 'Yes' },
    { id: 'g-sam', name: 'Sam Ortiz', phone: '(555) 010-0102', rsvp: 'Yes' },
    { id: 'g-taylor', name: 'Taylor Brooks', rsvp: 'Yes' },
  ],
  timeline: [
    { id: 't-chairs', task: 'Bring folding chairs', owner: 'Jordan Avery', week: 'Week of' },
    { id: 't-ice', task: 'Pick up the ice', owner: 'Sam Ortiz', week: 'Week of' },
    { id: 't-cups', task: 'Set out the cups', owner: 'Taylor Brooks', week: 'Week of' },
  ],
  ros: [{ id: 'r-doors', time: '15:00', segment: 'Unlock the hall', owner: 'Jordan Avery' }],
};
export const codeFor = (name) => 'code' + String(name).toLowerCase().replace(/[^a-z]/g, '') + '0123456789';

/**
 * Boot the plan signed in. `mint`: 'ok' | 'mismatch' (the server answers for another helper) | status number; `email`: the helper-email route's answer ({status,json}) or a
 * function; `sent`: the Messages read. Returns { calls } — every mint and email request body,
 */
export async function boot(page, { plan = PLAN, mint = 'ok', email = { status: 200, json: { ok: true, status: 'accepted', message_id: '1' } }, sent = { emails: [], cohosts: null }, query = '', signedIn = true, ledger, neu = false } = {}) {
  const calls = { mint: [], email: [] };
  const ev = { ...plan, ...(ledger ? { sendLedger: ledger } : {}) };
  await page.route(`${PROJECT}/**`, async (route) => {
    const req = route.request(); const url = req.url();
    const json = (body) => route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify(body) });
    if (url.includes('/rest/v1/studio_members')) return json([{ studio_id: STUDIO, role: 'owner' }]);
    if (url.includes('/rest/v1/events')) {
      if (req.method() !== 'GET') return json([{ id: ev.id, updated_at: T_LOADED }]);
      return json(signedIn ? [{ id: ev.id, data: ev, updated_at: T_LOADED }] : []);
    }
    return json(url.includes('/auth/v1/') ? {} : []);
  });
  await page.route(`${API}/**`, (r) => r.fulfill({ status: 200, contentType: 'application/json', body: '[]' }));
  await page.route(`${API}/api/events/${EVENT_ID}/helper-confirmations`, (r) => r.fulfill({ status: 200, json: [] }));
  await page.route(`${API}/api/events/${EVENT_ID}/communication/sent`, (r) => r.fulfill({ status: 200, json: sent }));
  await page.route(`${API}/api/events/${EVENT_ID}/helper-links`, (route) => {
    const b = route.request().postDataJSON(); calls.mint.push(b);
    if (mint === 'mismatch') return route.fulfill({ status: 200, json: { ok: true, code: codeFor(b.helper_name), helper_key: 'g-someone-else' } });   // an old backend: it ignores helper_id
    if (mint !== 'ok') return route.fulfill({ status: mint, json: { detail: 'no' } });
    return route.fulfill({ status: 200, json: { ok: true, code: codeFor(b.helper_name), helper_key: b.helper_id || 'x' } });
  });
  await page.route(`${API}/api/events/${EVENT_ID}/helper-links/email`, async (route) => {
    calls.email.push(route.request().postDataJSON());
    return route.fulfill(typeof email === 'function' ? await email(calls.email.length) : email);
  });
  await page.addInitScript(([sess, e, stamp, iso, id, neuCalm]) => {
    // The share sheet is not in headless Chromium; an sms: link would leave the page.
    Object.defineProperty(navigator, 'share', { configurable: true, value: undefined });
    window.__smsOpened = [];
    window.addEventListener('click', (x) => {
      const a = x.target && x.target.closest && x.target.closest('a[href^="sms:"]');
      if (a) { x.preventDefault(); window.__smsOpened.push(a.getAttribute('href')); }
    }, true);
    if (sessionStorage.getItem('seeded')) return;
    sessionStorage.setItem('seeded', '1');
    if (neuCalm) sessionStorage.setItem('ngw-neu-calm-seen', '1');   // the depth look's first screen is not the thing under test
    if (sess) localStorage.setItem('sb-rsvpsync-auth-token', JSON.stringify(sess));
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([{ ...e, date: iso, ...(sess ? { _cloudUpdatedAt: stamp } : {}) }]));
    // The plan is in the account, so the send gate lets the email through.
    localStorage.setItem('ngw-hostv2-sync-stamps', JSON.stringify({ [id]: new Date().toISOString() }));
    localStorage.setItem('ngw-hostv2-last-event', id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-profile', JSON.stringify({ name: 'Casey Morgan' }));
  }, [signedIn ? fakeSession() : null, ev, T_LOADED, dateIn(20), EVENT_ID, neu]);
  await page.goto(BASE + '?elegant=1' + (neu ? '&parts=new&shell=new&neu=1' : '') + query);
  await settled(page);
  return calls;
}

/** The plan's own stored send ledger, as the shell saved it. */
export const storedLedger = (page) => page.evaluate((id) => {
  const evs = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events') || '[]');
  const e = evs.find((x) => x && x.id === id);
  return (e && e.sendLedger) || {};
}, EVENT_ID);
