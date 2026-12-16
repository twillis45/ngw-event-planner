// ─── A REFUSED REPLY IS SAID, NOT HELD (invite audit I2, 12/15/2026) ─────────
// InviteV2 treated every failed send as "no connection": a server that REFUSED the
// reply (422 a rule, 404 the invite is gone) read "Saved on this device — not delivered.
// We'll retry when the connection returns", and the outbox then retried the refusal five
// times. A refusal is a different state: the guest is told, and nothing is held.
// Only a refusal a second try cannot fix counts: 429 (slow down) and 5xx stay "try later".
const API = 'https://refused-reply-mock.invalid';
const CODE = 'abcdefghij1234567890xy';
const reply = (status, body = {}) => ({ ok: status >= 200 && status < 300, status, json: async () => body });

describe('a refused reply', () => {
  let mod;
  beforeEach(() => { process.env.REACT_APP_API_BASE_URL = API; jest.isolateModules(() => { mod = require('../api/rsvp'); }); });
  afterEach(() => { delete process.env.REACT_APP_API_BASE_URL; delete global.fetch; });

  test('is told apart from a dropped line, by the status the client already throws', async () => {
    for (const [status, refused] of [[400, true], [404, true], [410, true], [413, true], [422, true], [429, false], [500, false], [503, false]]) {
      global.fetch = jest.fn(async () => reply(status, { detail: 'no' }));
      const err = await mod.submitRsvp(CODE, { rsvp: 'Yes' }).catch((e) => e);
      expect(err.status).toBe(status);
      expect(mod.isRefusedReply(err)).toBe(refused);
    }
    expect(mod.isRefusedReply(new TypeError('Failed to fetch'))).toBe(false);   // offline: held, as before
    expect(mod.isRefusedReply(null)).toBe(false);
  });

  test('says what happened in plain words, and names the gone invite apart', () => {
    expect(mod.refusedReplyLine({ status: 404 })).toMatch(/isn.t live anymore/i);
    expect(mod.refusedReplyLine({ status: 422 })).toMatch(/wasn.t accepted/i);
    expect(mod.refusedReplyLine({ status: 422 })).not.toMatch(/retry|connection/i);
  });

  test('the outbox drops a refused reply instead of retrying it five times', async () => {
    localStorage.setItem('ngw-rsvp-queue-ev1', JSON.stringify([{ name: 'Rosa Lane', rsvp: 'Yes', idempotencyKey: 'k1', submittedAt: Date.now() }]));
    global.fetch = jest.fn(async () => reply(422, { detail: 'no' }));
    const out = await mod.flushRsvpOutbox('ev1', CODE);
    expect(out).toEqual({ flushed: 0, remaining: 0 });
    expect(localStorage.getItem('ngw-rsvp-queue-ev1')).toBeNull();
  });
});
