// ─── A MONEY DEADLINE ROW HAD NO REASON ON IT ───────────────────────────────
//
// `money-dates` shipped without `dueInDays`. That field is what feeds
// actionReason's TIME branch, so the row rendered as a bare title — no reason
// cell at all — on a surface whose entire subject is how near a deadline is.
//
// WHAT I FIRST GOT WRONG, recorded because the correction is the useful part.
// I attributed the missing reason to the raiser authoring `because:` where its
// 18 siblings author `why:` (real, and fixed — CommandCenter.jsx:2258 maps
// `consequence: r.why`, so that field was genuinely dead). But that is NOT what
// the host was missing here. The exposure line could never have rendered in this
// cell: actionReason's ladder puts `time` (3) above `consequence` (5), and the
// 84-character exposure line fails the 40-char `fit()` even at a clause
// boundary. The row was bare because nothing fed `time` — no `dueInDays`.
//
// So this file proves the claim that is actually true and actually host-visible:
// the row now carries a reason, and it is the nearness one.
//
// WHY THE EXPAND. The ranked rows below the hero live behind "The rest of your
// plan"; a body-text assertion without it passes on a page that never showed the
// row. Learned by writing this test the wrong way first.
import { test, expect, dateIn } from './fixtures.mjs';
import { loadRootLib } from './rootLibKit.mjs';

const EV = 'test-day-before-vendors';

const isoIn = (days) => {
  const d = new Date(); d.setHours(12, 0, 0, 0); d.setDate(d.getDate() + days);
  return dateIn(Math.round((d - new Date()) / 864e5));
};

// The sample ticks its pantry run with nothing marked bought, so it reads open (lib/taskEngine stepIsDone, 12/25/2026), ranks as
// late work and takes the third "Then, in order" place on the wide shell. Mark the plan's lines bought, as her tick would have.
const pb = await loadRootLib('playbooks/index.js', { bundle: true });
const BOUGHT = Object.fromEntries(pb.playbookFoodPlan({ id: EV, type: 'Dinner Party', date: isoIn(1), guestEstimate: pb.playbookTypicalGuests('Dinner Party') })
  .list.map((i) => [i.id, true]));

// A refund window 4 days out — inside the raiser's 14-day window.
// The sample leaves "Ask about food allergies" open now (J5, owner/wave3/WORDING.md, approved 12/31/2026), and it would take the same
// place. Here the allergies are answered, so the sample's own ticks (the first half of its steps) all stand.
const STEPS = pb.playbookChecklist({ id: EV, type: 'Dinner Party', date: isoIn(1), guestEstimate: pb.playbookTypicalGuests('Dinner Party') });
const TICKED = STEPS.map((r, i) => ({ id: r.id, week: r.week || '', leadDays: r.leadDays, task: r.task, done: i < Math.ceil(STEPS.length / 2), owner: '', category: r.category || '' }));
const MONEY_PATCH = { foodGot: BOUGHT, allergiesNoted: true, timeline: TICKED, frontedAmount: 1800, moneyDates: { refundDeadline: isoIn(4) } };

const boot = async (page, patch) => {
  await page.addInitScript(([id, p]) => {
    localStorage.setItem('ngw-hostv2-last-event', id);
    if (p) localStorage.setItem('ngw-hostv2-patch-' + id, JSON.stringify(p));
    else localStorage.removeItem('ngw-hostv2-patch-' + id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1');
    localStorage.setItem('ngw-v2-welcomed', '1');
  }, [EV, patch || null]);
  await page.goto('?elegant=1');
  // NOT `settled(page)`: on a patched boot it resolved against an empty body
  // (measured — 0 chars via settled, 2789 via a fixed wait). That is a latent
  // flake source in the helper, noted rather than worked around silently.
  // Wait for the board's own fold rather than a fixed 3.5 s.
  await page.getByText(/The rest of your plan/i).first().waitFor({ timeout: 20000 }).catch(() => {});
  for (const rx of [/the rest of your list/i, /The rest of your plan/i]) {
    const el = page.getByText(rx).first();
    // Clicked in the page: on WebKit's phone view a sticky bar covers this row,
    // so a pointer click timed out silently and the fold stayed shut (the full
    // WebKit run, 11/20 — the page snapshot shows the fold still closed).
    if (await el.count()) { await el.evaluate((n) => n.click()).catch(() => {}); await page.waitForTimeout(800); }
  }
};

/** The money-deadline row's reason cell, or null when the row renders bare. */
const reasonCell = (page) => page.evaluate(() => {
  const hit = [...document.querySelectorAll('button.ef-row')]
    .find((b) => /Refund window closes/.test(b.textContent || ''));
  if (!hit) return { row: false };
  const why = hit.querySelector('.ef-why');
  return { row: true, why: why ? why.textContent.trim() : null, type: why ? why.dataset.reason : null };
});

test.describe('a money deadline on the host screen', () => {
  test('PREMISE — the deadline row is really on the screen', async ({ page }) => {
    // Without this the reason assertion passes on a page with no such row —
    // which is exactly how the first version of this test fooled me.
    await boot(page, MONEY_PATCH);
    expect((await reasonCell(page)).row).toBe(true);
  });

  test('THE ROW CARRIES A REASON — it did not before dueInDays', async ({ page }) => {
    await boot(page, MONEY_PATCH);
    const cell = await reasonCell(page);
    // The day, in the time-status module's words (owner, 11/24/2026: "by
    // <weekday>"). Was /due in 4 days/.
    expect(cell.why).toMatch(/^by (Mon|Tue|Wed|Thu|Fri|Sat|Sun)$/);
    expect(cell.type).toBe('time');
  });

  test('and no deadline is invented when the host entered none', async ({ page }) => {
    // The control. A gate that only seeds the money state would pass just as
    // happily if this row rendered unconditionally.
    await boot(page, null);
    expect((await reasonCell(page)).row).toBe(false);
  });
});
