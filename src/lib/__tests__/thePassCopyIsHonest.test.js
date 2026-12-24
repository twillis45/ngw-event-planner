// ─── THE PASS SHEET'S COPY IS TRUE (One-Event Pass readiness audit, 12/13/2026) ─
// Items P4, P6 and P9 of docs/audits/2026-12-13_ONE_EVENT_PASS_READINESS_AUDIT.md.
// The rendered halves (P5, P7, P8, P10) live in hostv2/e2e/thePassCopyIsHonest.spec.mjs.
import fs from 'fs';
import path from 'path';
import { passSheetCopy, passReceipt } from '../passGate';
import { PASS_PRICE_CENTS } from '../passPrice';
import { REFUND_WINDOW_DAYS } from '../refundRule';
import { fetchEventPass } from '../stripeApi';
import { serverPassDetails, refreshEventPass, resetPassEntitlements } from '../passEntitlement';

jest.mock('../stripeApi', () => ({ fetchEventPass: jest.fn() }));

const ROOT = path.join(__dirname, '..', '..', '..');
const read = (p) => fs.readFileSync(path.join(ROOT, p), 'utf8');
const serverCents = () => Number(read('backend/app/routers/stripe_payments.py').match(/^PASS_AMOUNT_CENTS\s*=\s*([\d_]+)/m)[1].replace(/_/g, ''));
const ev = { id: 'cust-abc123', type: 'Birthday', date: '2026-10-01' };

beforeEach(() => { resetPassEntitlements(); fetchEventPass.mockReset(); });

// ── P6: "$39 today. No tax added." ──────────────────────────────────────────
describe('P6: the line under the buy button', () => {
  test('it says what is due today and that no tax is added, with the server price', () => {
    expect(passSheetCopy(ev, serverCents()).dueToday).toBe('$' + serverCents() / 100 + ' today. No tax added.');
    expect(passSheetCopy(ev).dueToday).toBe('$39 today. No tax added.');
  });

  test('it follows the price: a different price changes the line, an unknown price names none', () => {
    expect(passSheetCopy(ev, 4900).dueToday).toBe('$49 today. No tax added.');
    expect(passSheetCopy(ev, null).dueToday).toBe('No tax added.');
  });

  test('it fails if the price constant moves without the line: the shipped line is the server price', () => {
    // The copy and the constant the server charges cannot drift apart. If
    // PASS_AMOUNT_CENTS or PASS_PRICE_CENTS changes, the Terms line ("No sales
    // tax is added to the $39") and this one are owed a read before this passes.
    expect(PASS_PRICE_CENTS).toBe(serverCents());
    expect(passSheetCopy(ev, PASS_PRICE_CENTS).dueToday).toBe('$39 today. No tax added.');
  });

  test('the sheet renders it, under the buy button and not above it', () => {
    const src = read('hostv2/src/HostShellV2.jsx');
    const at = src.indexOf("sheet.kind === 'pass' && (() => {");
    const sheet = src.slice(at, src.indexOf("{sheet.kind === 'help' && (() => {", at));
    expect(sheet).toContain('data-due-today');
    expect(sheet.indexOf('data-due-today')).toBeGreaterThan(sheet.indexOf('onClick={buyPass}'));
    expect(sheet).toContain('sheetCopy.dueToday');
  });
});

// ── P4: the held state names the purchase ───────────────────────────────────
// The receipt names the day in the host's own calendar (passGate.usDate is
// local), so the expected day is built from the same instant's LOCAL parts, by
// hand, not from a date typed as if every host lived in UTC. A purchase at
// 15:00Z is December 2 in Kiritimati (UTC+14); a literal "December 1" is only
// true in some zones, and the TZ matrix in checks.yml runs the other ends.
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const localDay = (ms) => { const d = new Date(ms); return MONTHS[d.getMonth()] + ' ' + d.getDate() + ', ' + d.getFullYear(); };
const DAY = 86400000;

describe('P4: a held pass shows when it was bought and for how much', () => {
  test('the entitlement keeps purchased_at and amount_cents from the server answer', async () => {
    fetchEventPass.mockResolvedValue({ event_id: 'cust-abc123', held: true, amount_cents: 3900, purchased_at: '2026-12-01T15:00:00+00:00' });
    await refreshEventPass('cust-abc123');
    expect(serverPassDetails('cust-abc123')).toEqual({ purchasedAt: '2026-12-01T15:00:00+00:00', amountCents: 3900 });
  });

  test('no purchased_at, or a no from the server, leaves no details', async () => {
    fetchEventPass.mockResolvedValue({ event_id: 'a', held: true });
    await refreshEventPass('a');
    expect(serverPassDetails('a')).toBe(null);
    fetchEventPass.mockResolvedValue({ event_id: 'b', held: false });
    await refreshEventPass('b');
    expect(serverPassDetails('b')).toBe(null);
  });

  test('the receipt says the date and the amount, and when the refund window ends', () => {
    const now = Date.parse('2026-12-05T12:00:00Z');
    const bought = Date.parse('2026-12-01T15:00:00+00:00');
    const r = passReceipt({ purchasedAt: '2026-12-01T15:00:00+00:00', amountCents: 3900 }, now);
    expect(r.bought).toBe('Bought ' + localDay(bought) + ' for $39.');
    expect(r.refund).toBe('Refund window ends ' + localDay(bought + REFUND_WINDOW_DAYS * DAY) + '.');
  });

  test('after the window, it says so and does not offer a date in the future', () => {
    const bought = Date.parse('2026-11-01T15:00:00+00:00');
    const r = passReceipt({ purchasedAt: '2026-11-01T15:00:00+00:00', amountCents: 3900 }, Date.parse('2026-12-14T12:00:00Z'));
    expect(r.refund).toBe('The ' + REFUND_WINDOW_DAYS + '-day refund window ended ' + localDay(bought + REFUND_WINDOW_DAYS * DAY) + '.');
  });

  test('no details, no receipt: the caller falls back to the plain held line', () => {
    expect(passReceipt(null)).toBe(null);
    expect(passReceipt({ purchasedAt: 'not a date', amountCents: 3900 })).toBe(null);
    expect(passReceipt({ purchasedAt: '2026-12-01T15:00:00+00:00', amountCents: null }).bought).toBe('Bought ' + localDay(Date.parse('2026-12-01T15:00:00+00:00')) + '.');
  });
});

// ── P9: the cancel address names the event ──────────────────────────────────
describe('P9: the cancel address carries the event id', () => {
  test('cancel_url is the app, ?pass_cancel=1 and the event', () => {
    const src = read('src/lib/stripeApi.js');
    expect(src).toMatch(/cancel_url:\s*`\$\{appUrl\}\?pass_cancel=1&event_id=\$\{encodeURIComponent\(eventId\)\}`/);
  });
});
