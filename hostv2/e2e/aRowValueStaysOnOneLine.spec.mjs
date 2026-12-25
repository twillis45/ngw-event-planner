// A ROW'S RIGHT-HAND VALUE STAYS ON ONE LINE (owner phone shot, Android Chrome ~412 wide, light): on the Food page
// "The list" showed Supplies' count as "0 of" over "8" and "How it's sourced" showed "Grocery · one-stop" on two lines,
// because the shared kit row (.gk .row .val) let the value shrink so the long left description could keep its width.
// The value now keeps its own width and the description wraps instead. Measured: every value in a kit row paints on one
// line (one distinct line top across its text rects) at 360, 390 and 412, light and dark, and the page does not scroll sideways.
// AND the other way (Opus review 12/25, PH 4/10): a long value must YIELD, never paint over its label. A row's label text
// and value text are compared as TEXT RECTS, not boxes (aLongStepValueStaysInItsRow compares boxes and missed 20-27px of
// overpaint): on the real Food page (Thanksgiving "Cooking or potluck"), and on the shared kit recipe itself with the
// long-value shapes other pages draw (vendor "Confirmed · ABC123XYZ789", money "$1,250 of $1,400 est.", a long unbroken email).
import { readFileSync } from 'node:fs';
import { test, expect, settled, openSectionByName, quietDateIn, dateIn } from './fixtures.mjs';
import { thanksgivingSettled } from './thanksgivingSettled.mjs';

const PLAN = { id: 'row-val-one-line', name: 'Game night', type: 'Watch Party', createdAt: '2026-11-20', date: quietDateIn(30),
  guestMode: 'count', guestEstimate: 12, guestCountSource: 'host', guests: [], budget: [], timeline: [], vendors: [], totalBudget: 300, venueZip: '20707' };

const boot = async (page, w, theme) => {
  await page.setViewportSize({ width: w, height: 844 });
  await page.addInitScript((e) => {
    if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, PLAN);
  await page.goto('?elegant=1&parts=new&shell=new&theme=' + theme);
  await settled(page);
  await openSectionByName(page, /The spread|Food/, { settle: 700 });
};

// distinct line tops of a value's text: 1 = one line
const lineCount = (loc) => loc.evaluate((el) => {
  const r = document.createRange(); r.selectNodeContents(el);
  return new Set([...r.getClientRects()].filter((q) => q.width > 0).map((q) => Math.round(q.top / 4))).size;
});

for (const theme of ['light', 'dark']) {
  for (const w of [360, 390, 412]) {
    test(`kit row values are one line at ${w}, ${theme}`, async ({ page }) => {
      await boot(page, w, theme);
      const vals = page.locator('[data-parts-kit="food"] .row .val');
      const n = await vals.count();
      expect(n).toBeGreaterThan(3); // sourcing + the list's groups
      const texts = [];
      for (let i = 0; i < n; i++) {
        const v = vals.nth(i);
        texts.push((await v.innerText()).trim());
        expect(await lineCount(v), `value "${texts[i]}" wraps at ${w}`).toBe(1);
      }
      expect(texts.some((t) => /^0 of \d+$/.test(t)) && texts.some((t) => /one-stop/.test(t))).toBe(true);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
    });
  }
}

// Text-ink rects of a row's label (.nm, small included) and value (.val) must not intersect, and neither may leave the row.
const inkOverlaps = (page, scope) => page.locator(scope).evaluateAll((rows) => rows.flatMap((r) => {
  const inkOf = (el) => { const g = document.createRange(); g.selectNodeContents(el); return [...g.getClientRects()].filter((q) => q.width > 0 && q.height > 0); };
  const nm = r.querySelector('.nm'), val = r.querySelector('.val');
  if (!nm || !val) return [];
  const rb = r.getBoundingClientRect(), a = inkOf(nm), b = inkOf(val), out = [];
  for (const x of a) for (const y of b) {
    const w = Math.min(x.right, y.right) - Math.max(x.left, y.left), h = Math.min(x.bottom, y.bottom) - Math.max(x.top, y.top);
    if (w > 0.5 && h > 0.5) out.push(Math.round(w) + 'px');
  }
  for (const q of [...a, ...b]) if (q.right > rb.right + 0.5 || q.left < rb.left - 0.5) out.push('outside the row');
  return out.length ? [nm.textContent.trim().slice(0, 40) + ' | ' + val.textContent.trim().slice(0, 40) + ': ' + [...new Set(out)].join(', ')] : [];
}));

const ALL_SET = thanksgivingSettled(['drinks', 'diets_table']);
const THANKS = { id: 'e2e-ink-overlap', name: 'Our Thanksgiving', type: 'Thanksgiving Hosting', date: dateIn(20), startTime: '16:00', startTimeSource: 'host',
  venue: 'Home', venueKind: 'home', venueAddress: '12 Oak St, Austin, TX 78701', venueCity: 'Austin, TX',
  guestMode: 'list', guestEstimate: 12, guestCountSource: 'host', totalBudget: 60000, dietaryNoted: true, allergiesNoted: true, dietCounts: { Shellfish: 0 },
  guests: [
    ...Array.from({ length: 10 }, (_, i) => ({ id: 'g' + i, name: 'Guest ' + (i + 1), rsvp: 'Yes', email: 'guest' + (i + 1) + '@example.com' })),
    { id: 'g10', name: 'Robin Ellis', rsvp: 'Yes', email: 'robin@example.com', allergens: ['Shellfish'] },
    { id: 'g11', name: 'Casey Morgan', rsvp: 'Yes', email: 'casey@example.com', needs: 'Celiac' },
  ],
  budget: [], vendors: [], timeline: [], createdAt: new Date().toISOString(), foodChoices: ALL_SET };

for (const theme of ['light', 'dark']) {
  for (const w of [360, 390, 412]) {
    test(`Food's step values never paint over their label at ${w}, ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: 844 });
      await page.route('**/*', (route) => (route.request().method() === 'GET' ? route.fallback() : route.abort()));
      await page.addInitScript((e) => {
        if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1');
        localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
        localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
      }, THANKS);
      await page.goto('?elegant=1&theme=' + theme);
      await settled(page);
      await page.locator('[data-shell-tabs]').getByRole('button', { name: 'Your plan', exact: true }).click();
      await page.locator('[data-your-plan] [data-yp-section="food"]').click();
      const food = page.locator('[data-parts-kit]:not([data-under])');
      const fold = food.locator('[data-path-fold] button');
      if (await fold.count()) await fold.click();
      await expect(food.locator('[data-path] .step', { hasText: 'Cooking or potluck' })).toBeVisible();
      expect(await inkOverlaps(page, '[data-parts-kit]:not([data-under]) .row')).toEqual([]);
    });
  }
}

// The recipe itself, with the long-value shapes other pages draw (vendors, money, a long unbroken email), the REAL kit.css.
const KIT = readFileSync(new URL('../../src/guestsKit/kit.css', import.meta.url), 'utf8');
const SHAPES = [
  ['Photographer', 'Confirmed · ABC123XYZ789'], ['Photographer', 'ABC123XYZ789ABC123XYZ789ABC123'], ['Photographer', 'Confirmed · ABC123XYZ789 · Hilton Garden Inn'], ['Entertainment', 'Deposit paid · $1,250 of $1,400 est. · due Friday'], ['Entertainment', '$1,250 of $1,400 est.'], ['Photographer', '$1,250 of $1,400 est.'],
  ['Cooking or potluck', 'Host cooks the turkey and core dishes'], ['Supplies', '0 of 8', 'Decor, cleanup and rentals · about $27–$84'],
  ['How it’s sourced', 'Grocery · one-stop', 'Our pick · Fastest · grab it on your regular run'],
  ['Primary contact', 'someone.with.a.very.long.address@example-company.com'],
];
for (const theme of ['light', 'dark']) {
  for (const w of [360, 390, 412]) {
    test(`the kit row recipe: value yields, label is never overdrawn, short values stay one line at ${w}, ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: 844 });
      await page.emulateMedia({ colorScheme: theme });
      await page.setContent('<!doctype html><meta name="viewport" content="width=device-width"><body style="margin:0;padding:16px;font-family:Inter,sans-serif"><div class="gk"><div class="grp">' + SHAPES.map(([n, v, sub]) =>
        '<div class="row" data-shape><span class="nm">' + n + (sub ? '<small>' + sub + '</small>' : '') + '</span><span class="val">' + v + '</span><i style="width:12px;flex:none"></i></div>').join('') + '</div></div></body>');
      await page.addStyleTag({ content: KIT });
      expect(await inkOverlaps(page, '[data-shape]')).toEqual([]);
      for (const [n, v] of SHAPES.filter((x) => /^(0 of \d+|Grocery · one-stop)$/.test(x[1]))) {
        expect(await lineCount(page.locator('[data-shape] .val', { hasText: v })), `${n}: ${v}`).toBe(1);
      }
    });
  }
}

// ROUND 2 (Opus review of PH v2, 6/10): the same recipe on the Updates page, the REAL rows. (1) "Everything that went out":
// a long subject line (nowrap) must not set the label's width and push the status off the card; (2) a guest question holding
// a URL must not crush "Waiting" into stacked letters. Per row: the status is inside the row, clear of the label's box, and
// one line; no sideways scroll.
const API = 'https://e2e-mock.invalid';
const UID = 'gk-row-yield';
const LONG_SUBJECT = 'You’re invited — a very long subject line that keeps going and going past the width of the row, to prove it truncates';
const URLQ = 'Is this the right spot? https://maps.example.com/place/12345-pine-street-commons-springfield-virginia-parking-and-street-entrance';
const UEV = { id: UID, name: 'New Year’s Eve Party', type: 'Party', createdAt: '2026-10-01', date: dateIn(14), startTime: '21:00', startTimeSource: 'host', venue: 'Home',
  venueCity: 'Austin', venueState: 'TX', guestMode: 'list', guestEstimate: 10, guestCountSource: 'host', plusOnePolicy: 'plus_one_ok', kidsPolicy: 'adults_only',
  rsvpDeadline: dateIn(7), invitesSentAt: '2026-12-16T14:09:00.000Z', vendors: [], budget: [], timeline: [],
  guests: [{ id: 'g0', name: 'Demo Guest', email: 'demo.guest@example.com', rsvp: 'Pending', invitedAt: '2026-12-16T14:09:00.000Z', invitedVia: 'email' }] };
const SENT = { emails: [
  { id: 'm1', created_at: '2026-12-16T14:09:00.000Z', delivery: { intent: 'invite', subject: 'You’re invited — New Year’s Eve Party', recipient_email: 'demo.guest@example.com', status: 'email-delivered' } },
  { id: 'm2', created_at: '2026-12-16T15:30:00.000Z', delivery: { intent: 'invite', subject: LONG_SUBJECT, recipient_email: 'demo.guest@example.com', status: 'email-delivered' } } ], cohosts: [] };

for (const theme of ['light', 'dark']) {
  for (const w of [360, 390, 412]) {
    test(`Updates: long subject and a URL in a question keep their status in the row at ${w}, ${theme}`, async ({ page }) => {
      await page.setViewportSize({ width: w, height: 844 });
      await page.emulateMedia({ colorScheme: theme });
      await page.route(`${API}/**`, (r) => {
        const p = new URL(r.request().url()).pathname;
        if (p.endsWith('/communication/sent')) return r.fulfill({ status: 200, json: SENT });
        if (p.endsWith('/guest-threads')) return r.fulfill({ status: 200, json: [{ id: 'T1', guest_name: 'Lena Cho', unanswered: true, blocked: false, last_guest_at: '2026-11-26T20:00:00Z', last_host_at: null, created_at: '2026-11-26T20:00:00Z', last_author: 'guest', last_body: URLQ, message_count: 1, email_notices: false }] });
        if (p.endsWith('/announcements')) return r.fulfill({ status: 200, json: { ok: true, announcements: [], email_guests: 0, limits: { today: 0, total: 0, per_day: 3, per_event: 20 } } });
        if (p.endsWith('/invite-opens')) return r.fulfill({ status: 200, json: { guests: [], days: [] } });
        return r.fulfill({ status: 200, json: [] });
      });
      await page.addInitScript(([e, id, th]) => {
        localStorage.setItem('ngw-theme', th);
        if (sessionStorage.getItem('seeded')) return; sessionStorage.setItem('seeded', '1'); sessionStorage.setItem('ngw-neu-calm-seen', '1');
        localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e])); localStorage.setItem('ngw-hostv2-last-event', e.id);
        localStorage.setItem('ngw-hostv2-sync-stamps', JSON.stringify({ [id]: new Date().toISOString() }));
        localStorage.setItem('ngw-profile', JSON.stringify({ name: 'Vida Ramos' }));
        localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString()); localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
      }, [UEV, UID, theme]);
      await page.goto('?elegant=1&neu=1&theme=' + theme + '&parts=new');
      await settled(page);
      const go = page.locator('[data-neu-calm-go]'); if (await go.count()) await go.first().click();
      await openSectionByName(page, 'Guests', { settle: 700 });
      const went = page.locator('[data-went-out]');
      if (!(await went.first().isVisible().catch(() => false))) await page.locator('[data-guests-kit] [data-step="updates"]').first().click();
      await expect(went.first()).toBeVisible();
      await went.getByRole('button', { name: 'Everyone' }).click();
      await expect(went.locator('[data-went]')).toHaveCount(2);
      await expect(page.locator('[data-questions] [data-thread]')).toHaveCount(1);
      const bad = await page.locator('[data-went] , [data-questions] .row').evaluateAll((rows) => rows.flatMap((r) => {
        const nm = r.querySelector('.nm'), val = r.querySelector('.val'); if (!nm || !val) return [];
        const rb = r.getBoundingClientRect(), nb = nm.getBoundingClientRect(), vb = val.getBoundingClientRect(), out = [];
        if (vb.right > rb.right + 0.5) out.push('status ' + Math.round(vb.right - rb.right) + 'px past the row');
        if (Math.min(nb.right, vb.right) - Math.max(nb.left, vb.left) > 0.5) out.push('status box over the label box');
        const g = document.createRange(); g.selectNodeContents(val);
        if (new Set([...g.getClientRects()].filter((q) => q.width > 0).map((q) => Math.round(q.top / 4))).size > 1) out.push('status wraps');
        return out.length ? [val.textContent.trim() + ': ' + out.join(', ')] : [];
      }));
      expect(bad).toEqual([]);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
      expect(await inkOverlaps(page, '[data-questions] .row')).toEqual([]);
    });
  }
}
