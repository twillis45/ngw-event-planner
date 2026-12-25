// ─── SEND IS NEVER CUT OFF, HOWEVER LONG HER REPLY (found 12/25/2026) ────────
// The reply form under Yes/No/Maybe (.inv2-more) opens by growing max-height,
// and `.open` stopped at 1400px under overflow:clip. With needs and a plus-one
// open on a phone the form is longer than that, so "Send my reply" was cut off
// and no scroll could reach it: the guest could not send.
// For each invite paper family, both layouts, at 360/390/520, with every
// optional part open and large text: nothing that clips cuts Send or the line
// under it, the tap lands on Send, and the reply is posted.
// Made-up event; the reply POST is answered here, every other write is aborted.
import { test, expect } from '@playwright/test';
import { loadRootLib } from './rootLibKit.mjs';

const tone = await loadRootLib('inviteTone.js', { bundle: true });
const palette = tone.INVITE_PALETTES[0];
const paper = tone.INVITE_PAPERS[0];
const stock = tone.INVITE_STOCKS[0];
// One look per family the reply form can be dressed in; read from lib/inviteTone.
const LOOKS = [...new Set([
  '', 'elegant',
  ...tone.arrangementsFor(palette.key).map((a) => tone.formatInviteStyle(palette.key, a.index)),
  tone.formatPaper(paper.key, true, tone.paperFoils(paper.key)[0].metal), tone.formatPaper(paper.key, false),
  tone.formatPaper(stock.key, false),
  ...[tone.INVITE_DEEP, tone.INVITE_WINES, tone.INVITE_GOLD].map((f) => f[0].key),
])];
const LAYOUTS = ['classic', 'glance'];
const WIDTHS = [360, 390, 520];
const LARGE_TEXT = 1.5;
const CODE = 'never-cut-off-code-000001';
const event = (style, layout) => ({
  id: 'cust-never-cut-off', rsvpCode: CODE, name: 'Sam’s Crab Feast', type: 'Crab Feast', date: '2027-01-16',
  startTime: '17:00', startTimeSource: 'host', venue: 'Example Yard', venueAddress: '100 Example St', venueCity: 'Springfield', venueState: 'VA',
  hostName: 'Sam Example', inviteStyle: style, inviteLayout: layout, collectAddresses: true,
  lodgingOptions: [{ id: 'a', label: 'Lake House', sleeps: 8 }, { id: 'b', label: 'Town Inn', sleeps: 4 }],
  guestEstimate: 20, guestMode: 'count', guests: [], vendors: [], budget: [], timeline: [],
});

const openForm = async (page, { style = '', layout = 'classic', width, motion = 'no-preference' }) => {
  const posted = [];
  await page.setViewportSize({ width, height: 844 });
  await page.emulateMedia({ reducedMotion: motion });
  await page.route('**/*', (r) => (r.request().method() === 'GET' ? r.fallback() : r.abort()));
  await page.route('https://e2e-mock.invalid/**', (r) => {
    if (r.request().method() === 'GET') return r.fulfill({ status: 200, json: { ok: true } });
    if (!r.request().url().includes('/api/public/rsvp/')) return r.abort();
    posted.push(r.request().postDataJSON());
    return r.fulfill({ json: { ok: true, submitted_at: '2027-01-02T12:00:00Z' } });
  });
  await page.addInitScript((ev) => {
    localStorage.clear();
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([ev]));
    localStorage.setItem('ngw-hostv2-last-event', ev.id);
  }, event(style, layout));
  await page.goto('./?rsvp=' + CODE);
  await expect(page.locator('.inv2-replies [role="radio"]').first()).toBeVisible({ timeout: 20000 });
  return posted;
};

const openEveryPart = async (page) => {
  await page.getByRole('radio', { name: /Yes, I.m in/i }).click();
  await page.getByRole('button', { name: 'Add dietary or access needs' }).click();
  await page.getByRole('button', { name: 'Add a plus-one' }).click();
  await page.getByRole('button', { name: 'More kids' }).click();
  await page.getByLabel('Your name').fill('Rosa Lane');
  await page.getByLabel('Plus-one name').fill('Lee Lane');
  await page.getByLabel('Plus-one needs').fill('No dairy');
  await page.getByLabel('Other needs').fill('A chair with arms');
  await page.getByLabel('Your phone — optional').fill('7035550100');
  await page.getByLabel('Your email — optional').fill('rosa@example.com');
  await page.getByLabel('Mailing address').fill('200 Example Ave');
  await page.getByLabel('Note to host').fill('Can’t wait!');
};

// Every font size read first, then scaled once (so nested text does not compound).
const largeText = (page) => page.evaluate((k) => {
  [...document.querySelectorAll('.inv2-sheet *')].map((el) => [el, parseFloat(getComputedStyle(el).fontSize)])
    .forEach(([el, px]) => el.style.setProperty('font-size', px * k + 'px', 'important'));
}, LARGE_TEXT);

// What cuts Send (or the line under it): every ancestor that clips, after the
// page is scrolled to it. A clipping box that was script-scrolled to show it
// counts too: a finger cannot do that.
const cutBy = (page) => page.evaluate(() => {
  const send = [...document.querySelectorAll('.inv2-more button')].find((b) => /Send my reply/.test(b.textContent));
  const foot = send.closest('.actions-row').nextElementSibling;
  const out = [];
  for (const target of [send, foot]) {
    target.scrollIntoView({ block: 'center' });
    const t = target.getBoundingClientRect();
    for (let a = target.parentElement; a && a !== document.documentElement && a !== document.body; a = a.parentElement) {
      const cs = getComputedStyle(a);
      if (!/hidden|clip/.test(cs.overflowY)) continue;
      const b = a.getBoundingClientRect();
      if (t.top < b.top - 1 || t.bottom > b.bottom + 1 || a.scrollTop > 0) out.push(`${target.tagName} cut by ${a.className}`);
    }
    const hit = document.elementFromPoint(t.left + t.width / 2, t.top + t.height / 2);
    if (!target.contains(hit)) out.push(`${target.tagName} covered by ${hit ? hit.className : 'nothing (off screen)'}`);
  }
  return out;
});

for (const width of WIDTHS) {
  for (const layout of LAYOUTS) {
    for (const style of LOOKS) {
      test(`${style || 'today’s cream'}, ${layout}, at ${width}: a full reply with large text can be sent`, async ({ page }) => {
        const posted = await openForm(page, { style, layout, width });
        await openEveryPart(page);
        await largeText(page);
        await expect.poll(() => cutBy(page), { timeout: 4000 }).toEqual([]);
        await page.getByRole('button', { name: 'Send my reply' }).click();
        await expect.poll(() => posted.length).toBe(1);
      });
    }
  }
}

// Heights of the form, frame by frame, from the tap on Yes.
const heights = (page) => page.evaluate(async () => {
  const more = document.querySelector('.inv2-more');
  document.querySelector('.inv2-replies [role="radio"]').click();
  const out = [];
  const end = performance.now() + 700;
  while (performance.now() < end) { await new Promise((r) => requestAnimationFrame(r)); out.push(Math.round(more.getBoundingClientRect().height)); }
  return { out, full: more.scrollHeight };
});

test('the form still grows open', async ({ page }) => {
  await openForm(page, { width: 390 });
  const { out } = await heights(page);
  const last = out[out.length - 1];
  expect(out.filter((h) => h > 0 && h < last).length, 'in-between heights: ' + out.join(', ')).toBeGreaterThan(2);
});

test('with reduced motion the form is whole at once', async ({ page }) => {
  await openForm(page, { width: 390, motion: 'reduce' });
  const { out, full } = await heights(page);
  expect(new Set(out).size, 'heights: ' + out.join(', ')).toBe(1);
  expect(out[0]).toBeGreaterThanOrEqual(full - 1);
});
