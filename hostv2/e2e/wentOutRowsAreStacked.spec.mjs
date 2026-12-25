// ─── "EVERYTHING THAT WENT OUT": EACH ROW IS A CLEAN STACK (owner 12/18/2026: "Demo Guest copy is cramped here") ───
// The list used to run "what · how · when" as ONE small line beside the status, so it wrapped awkwardly and crowded
// "Delivered". Now line 1 is the person (or what went out), line 2 what it was (the message title, one line, an
// ellipsis and the full text in a title when long), line 3 how and when, smaller; the status sits top right on one
// line and never touches the text. Measured here at 390, 820 and 1440, dark and light: the detail is on separate
// lines (what above how/when), the status does not wrap, does not overlap, no sideways scroll, the smallest text
// 12px, and the secondary ink's contrast on the row's own background. Made-up plan (@example.com); every API is
// mocked and nothing is sent. Shots: review-artifacts/went-out-rows/{WENT_PHASE|after}-{w}-{theme}.png
import fs from 'node:fs';
import path from 'node:path';
import { test, expect, settled, dateIn, openSectionByName } from './fixtures.mjs';

const API = 'https://e2e-mock.invalid';
const ID = 'gk-went-rows';
const OUT = path.join(process.cwd(), 'review-artifacts', 'went-out-rows');
const PHASE = process.env.WENT_PHASE || 'after';
const SUBJECT = 'You’re invited — New Year’s Eve Party';
const LONG = 'You’re invited — a very long subject line that keeps going and going past the width of the row, to prove it truncates';
const EV = {
  id: ID, name: 'New Year’s Eve Party', type: 'Party', createdAt: '2026-10-01',
  date: dateIn(14), startTime: '21:00', startTimeSource: 'host', venue: 'Home', venueCity: 'Austin', venueState: 'TX',
  guestMode: 'list', guestEstimate: 10, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only', rsvpDeadline: dateIn(7),
  invitesSentAt: '2026-12-16T14:09:00.000Z', vendors: [], budget: [], timeline: [],
  guests: [{ id: 'g0', name: 'Demo Guest', email: 'demo.guest@example.com', rsvp: 'Pending', invitedAt: '2026-12-16T14:09:00.000Z', invitedVia: 'email' }],
};
const SENT = {
  emails: [
    { id: 'm1', created_at: '2026-12-16T14:09:00.000Z', delivery: { intent: 'invite', subject: SUBJECT, recipient_email: 'demo.guest@example.com', status: 'email-delivered' } },
    { id: 'm2', created_at: '2026-12-16T15:30:00.000Z', delivery: { intent: 'invite', subject: LONG, recipient_email: 'demo.guest@example.com', status: 'email-delivered' } },
    { id: 'c1', created_at: '2026-12-15T12:00:00.000Z', delivery: { intent: 'cohost_invite', status: 'accepted', recipient_email: 'pending@example.com', subject: 'You’re invited to co-host' } },
  ],
  cohosts: [{ email: 'pending@example.com', invited_at: '2026-12-15T12:00:00.000Z', joined_at: null }],
};

const boot = async (page, w, h, theme) => {
  await page.setViewportSize({ width: w, height: h });
  await page.emulateMedia({ colorScheme: theme });
  await page.route(`${API}/**`, (r) => {
    const url = new URL(r.request().url());
    if (url.pathname.endsWith('/communication/sent')) return r.fulfill({ status: 200, json: SENT });
    if (url.pathname.endsWith('/announcements')) return r.fulfill({ status: 200, json: { ok: true, announcements: [], email_guests: 0, limits: { today: 0, total: 0, per_day: 3, per_event: 20 } } });
    if (url.pathname.endsWith('/invite-opens')) return r.fulfill({ status: 200, json: { guests: [], days: [] } });
    return r.fulfill({ status: 200, json: [] });
  });
  await page.addInitScript(([e, id, th]) => {
    localStorage.setItem('ngw-theme', th);
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-hostv2-sync-stamps', JSON.stringify({ [id]: new Date().toISOString() }));
    localStorage.setItem('ngw-profile', JSON.stringify({ name: 'Vida Ramos' }));
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, [EV, ID, theme]);
  await page.goto('?elegant=1&neu=1&theme=' + theme + '&parts=new');
  await settled(page);
  const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
  await openSectionByName(page, 'Guests', { settle: 700 });
  await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
  // The Updates page is a step on a phone; at tablet and desktop widths its plate is already beside the guests.
  const went = page.locator('[data-went-out]');
  if (!(await went.first().isVisible().catch(() => false))) await page.locator('[data-guests-kit] [data-step="updates"]').first().click();
  await expect(went.first()).toBeVisible();
  await went.getByRole('button', { name: 'Everyone' }).click();
  await expect(went.locator('[data-went]')).toHaveCount(3);
  return went.first();
};

// Per row: where each text line sits, the font sizes, and the status's box against the text boxes.
const measure = (went) => went.evaluate((root) => {
  const rows = [...root.querySelectorAll('[data-went]')].map((row) => {
    const r = row.getBoundingClientRect();
    const nm = row.querySelector('.nm'); const val = row.querySelector('.val');
    const vr = val.getBoundingClientRect();
    const lh = (el) => parseFloat(getComputedStyle(el).lineHeight) || parseFloat(getComputedStyle(el).fontSize) * 1.3;
    const lines = (el) => Math.round(el.getBoundingClientRect().height / lh(el));
    const parts = [...nm.children].map((c) => { const b = c.getBoundingClientRect(); return { cls: c.getAttribute('data-went-line') || 'detail', top: b.top, bottom: b.bottom, right: b.right, left: b.left, lines: lines(c), fs: parseFloat(getComputedStyle(c).fontSize), color: getComputedStyle(c).color }; });
    const nr = nm.getBoundingClientRect();
    const rg0 = document.createRange(); rg0.selectNodeContents(nm.firstChild && nm.firstChild.nodeType === 3 ? nm.firstChild : nm);
    const textRight = Math.max(...parts.map((p) => p.right), rg0.getBoundingClientRect().right, nr.left);
    // the person's own line is the bare text node of .nm: measure its box with a Range
    const rg = document.createRange(); rg.selectNodeContents(nm.firstChild && nm.firstChild.nodeType === 3 ? nm.firstChild : nm); const nb = rg.getBoundingClientRect();
    return {
      key: row.getAttribute('data-went'), h: r.height, rowRight: r.right, rowLeft: r.left,
      who: { top: nb.top, bottom: nb.bottom, right: nb.right, fs: parseFloat(getComputedStyle(nm).fontSize) },
      parts, val: { text: val.textContent, top: vr.top, bottom: vr.bottom, left: vr.left, right: vr.right, lines: lines(val), fs: parseFloat(getComputedStyle(val).fontSize), color: getComputedStyle(val).color },
      textRight, nmRight: nr.right,
      bg: getComputedStyle(row).backgroundColor,
    };
  });
  return { rows, scrollW: document.documentElement.scrollWidth, innerW: innerWidth };
});

// computed colors come back as rgb(r, g, b) or, for a color-mix token, color(srgb 0.78 0.79 0.80) (channels 0 to 1)
const rgb = (s) => { const n = (s.match(/[\d.]+/g) || []).map(Number).slice(0, 3); return /^color\(srgb/.test(s) ? n.map((v) => v * 255) : n; };
const lum = ([r, g, b]) => { const f = (v) => { v /= 255; return v <= 0.03928 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b); };
const ratio = (a, b) => { const x = lum(a), y = lum(b); return (Math.max(x, y) + 0.05) / (Math.min(x, y) + 0.05); };
// The first opaque background up the chain: the colour the text really sits on.
const bgOf = (went) => went.evaluate((root) => { for (let n = root.querySelector('[data-went]'); n; n = n.parentElement) { const c = getComputedStyle(n).backgroundColor; const m = c.match(/[\d.]+/g).map(Number); if (m.length === 3 || m[3] > 0.99) return c; } return 'rgb(255,255,255)'; });

for (const [w, h] of [[360, 780], [390, 844], [412, 915], [820, 1180], [1440, 900]]) {
  for (const theme of ['dark', 'light']) {
    test(`Everything that went out · each row is a stack, the status beside it · ${w} ${theme}`, async ({ page }, info) => {
      const went = await boot(page, w, h, theme);
      await went.scrollIntoViewIfNeeded();
      const m = await measure(went);
      const bg = rgb(await bgOf(went));
      const demo = m.rows.find((r) => r.key === 'email-m1');
      info.annotations.push({ type: 'measured', description: JSON.stringify({ w, theme, rowH: m.rows.map((r) => Math.round(r.h)), demo: { detailLines: demo.parts.map((p) => p.cls + ':' + p.lines), valLines: demo.val.lines } }) });
      await went.screenshot({ path: path.join(OUT, `${PHASE}-${w}-${theme}.png`) });

      expect(m.scrollW, 'no sideways scroll').toBeLessThanOrEqual(m.innerW);
      for (const r of m.rows) {
        // the status is on one line and clear of every text box
        if (r.key.startsWith('email-')) expect(r.val.lines, `${r.key} status lines`).toBe(1);
        expect(r.val.left, `${r.key}: status clear of the text`).toBeGreaterThanOrEqual(r.textRight - 0.5);
        expect(r.val.right, `${r.key}: status inside the row`).toBeLessThanOrEqual(r.rowRight + 0.5);
        for (const p of r.parts) expect(p.right, `${r.key}: ${p.cls} inside the row`).toBeLessThanOrEqual(r.rowRight + 0.5);
        // the smallest text is 12px
        for (const fs of [r.who.fs, r.val.fs, ...r.parts.map((p) => p.fs)]) expect(fs, `${r.key}: text size`).toBeGreaterThanOrEqual(12);
      }
      // line 1 the person, line 2 what it was, line 3 how and when: three separate lines, each one line, in that order
      const what = demo.parts.find((p) => p.cls === 'what'); const how = demo.parts.find((p) => p.cls === 'how');
      if (process.env.WENT_JSON) fs.writeFileSync(path.join(OUT, `${PHASE}-${w}-${theme}.json`), JSON.stringify({ rowHeights: Object.fromEntries(m.rows.map((r) => [r.key, Math.round(r.h)])), demo: { lines: demo.parts.map((p) => [p.cls, p.lines]), statusLines: demo.val.lines, statusTopMinusPersonTop: Math.round(demo.val.top - demo.who.top), statusLeftMinusTextRight: Math.round(demo.val.left - demo.textRight) }, scrollW: m.scrollW, innerW: m.innerW, bg: bg, ink: { what: what.color, how: how.color, status: demo.val.color }, contrast: { what: +ratio(rgb(what.color), bg).toFixed(2), how: +ratio(rgb(how.color), bg).toFixed(2), status: +ratio(rgb(demo.val.color), bg).toFixed(2) } }, null, 1));
      expect(what, 'the what is its own line').toBeTruthy(); expect(how, 'the how and when is its own line').toBeTruthy();
      expect(what.top).toBeGreaterThanOrEqual(demo.who.bottom - 1);
      expect(how.top).toBeGreaterThanOrEqual(what.bottom - 1);
      expect(what.lines).toBe(1); expect(how.lines).toBe(1);
      expect(how.fs).toBeLessThanOrEqual(what.fs);
      // the status is top-aligned with the person's line, not floating mid-row
      expect(Math.abs(demo.val.top - demo.who.top)).toBeLessThanOrEqual(8);
      // a long subject keeps to one line and its full text is in the title
      const long = m.rows.find((r) => r.key === 'email-m2');
      expect(long.parts.find((p) => p.cls === 'what').lines).toBe(1);
      await expect(went.locator('[data-went="email-m2"] [data-went-line="what"]')).toHaveAttribute('title', LONG);
      // contrast of the secondary ink and the status on the row's own background (WCAG AA 4.5)
      expect(ratio(rgb(how.color), bg), 'how/when ink contrast').toBeGreaterThanOrEqual(4.5);
      expect(ratio(rgb(what.color), bg), 'what ink contrast').toBeGreaterThanOrEqual(4.5);
      expect(ratio(rgb(demo.val.color), bg), 'status ink contrast').toBeGreaterThanOrEqual(4.5);
    });
  }
}
