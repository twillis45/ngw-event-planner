// ─── A LATE STEP LEADS AS ITSELF (owner OK "Ok all", 12/3/2026) ──────────────
// Guests audit F-14, F-15, F-16, F-25; renders: artifact FmmT5RHB5jkhUPdRrKqKi5.
// The owner's Football Watch Party phone showed a late step said late three
// times under two headlines: "Catch up on this step." / "Mostly on course — …
// Worth a look today." / "3 days past its window" / Resolve "Group text invite;
// assign snacks/drinks if potluck". / "Overdue by 3 days." Now the step leads in
// its own words, late once, with no second headline; the potluck half is its own
// step; and a call the plan runs on says "our pick", with "Go with Super Bowl".
// The invite's routing ("Open the invite") is unchanged.
//
// Self-pinned: drives a 390 phone and a 1194 iPad itself. Made-up names only.
// THE HERO'S BUTTONS SIT IN THE SHELL'S ACTION SLOT (#417 flip, 12/4/2026): the
// new shell (the default) draws the hero's lit button in [data-shell-cta], not
// inside .hero, so the buttons are found with heroButtons and the words the
// hero must not say are read from the hero and its action slot together.
import { test, expect, settled, dateIn, heroButtons } from './fixtures.mjs';

const FC = {
  major_event: 'Super Bowl', tourney_span: 'Just this game/match', reg_sport: 'Football (NFL)', menu: 'Wings + chips/dip',
  ppv_cost: 'Host covers it', potluck: 'Host feeds, guests bring drinks', alcohol: 'Beer + soda + water',
  screen: 'Living-room TV', sourcing: 'We’ll cook it', cook_method: 'Oven or stovetop indoors',
};
const base = (extra) => ({
  id: 'football-wp', name: 'Football Watch Party', type: 'Watch Party', date: dateIn(4), createdAt: dateIn(-30),
  startTime: '18:00', startTimeSource: 'host', venue: 'Our place', venueAddress: '42 Elm Ct, Springfield, VA 22150',
  venueCity: 'Springfield, VA', venueKind: 'home', guestMode: 'list', guestCount: 20,
  guests: [{ id: 'g1', name: 'Avery Lane', rsvp: '' }, { id: 'g2', name: 'Riley Stone', rsvp: '' }],
  totalBudget: 600, passRequired: false, passReasons: [], budget: [], vendors: [], ...extra,
});
// The step as an event created before the split saved it: the old joined words.
const OLD_INVITE = { id: 'pbt-football-wp-t_invite', task: 'Group text invite; assign snacks/drinks if potluck', week: '1 Week Out', leadDays: -7, done: false, owner: '', category: 'planning', provenance: { source: 'Watch Party playbook', taskId: 't_invite' } };

const SIZES = [
  { label: 'phone 390', use: { viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, deviceScaleFactor: 2 } },
  { label: 'iPad 1194', use: { viewport: { width: 1194, height: 834 }, hasTouch: true } },
];
const boot = async (page, ev) => {
  await page.addInitScript((e) => {
    if (localStorage.getItem('ngw-hostv2-custom-events')) return;
    localStorage.setItem('ngw-hostv2-custom-events', JSON.stringify([e]));
    localStorage.setItem('ngw-hostv2-last-event', e.id);
    localStorage.setItem('ngw-v2-splash-seen', new Date().toISOString());
    localStorage.setItem('ngw-welcomed', '1'); localStorage.setItem('ngw-v2-welcomed', '1');
  }, ev);
  await page.goto('?elegant=1');
  await settled(page);
};

// The hero's words and its action slot's, read as one.
const heroText = async (page) => (await page.locator('.hero').first().innerText()) + '\n'
  + (await page.locator('[data-shell-cta]').allInnerTexts()).join('\n');

for (const size of SIZES) {
  test.describe(size.label, () => {
    test.use(size.use);

    test('a late step leads in its own words, late once, with one headline', async ({ page }, testInfo) => {
      await boot(page, base({ foodChoices: FC, timeline: [OLD_INVITE] }));
      const hero = page.locator('.hero').first();
      // The saved old words are refreshed from the playbook, and the step leads.
      await expect(hero).toContainText('Send the invite.');
      await expect(hero).toContainText('3 days late');
      await expect(heroButtons(page).filter({ hasText: /^Open the invite$/ }).first()).toBeVisible();
      const text = await heroText(page);
      for (const gone of [/Catch up on this step/, /Resolve\s+“?"?Send/, /Overdue by/, /past its window/, /Mostly on course/, /Worth a look today/, /if potluck/, /Group text invite/]) {
        expect(text, `the hero no longer says ${gone}`).not.toMatch(gone);
      }
      // One headline: no status line under a late step.
      await expect(page.locator('[data-hero-status]')).toHaveCount(0);
      // Her saved checklist: the old joined step now reads as the invite alone, and
      // the potluck half is its own step (guests bring the drinks by default).
      await expect.poll(() => page.evaluate(() => {
        const ev = JSON.parse(localStorage.getItem('ngw-hostv2-custom-events'))[0];
        const tasks = (ev.timeline || []).map((r) => r.task);
        return { invite: (ev.timeline || []).find((r) => r.id === 'pbt-football-wp-t_invite')?.task, drinks: tasks.includes('Ask who’s bringing the drinks'), joined: tasks.some((t) => /if potluck/.test(t)) };
      })).toEqual({ invite: 'Send the invite', drinks: true, joined: false });
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.screenshot({ path: testInfo.outputPath(`late-step-${size.use.viewport.width}.png`) });
    });

    test('a call the plan runs on says "our pick" and keeps a name’s capitals', async ({ page }, testInfo) => {
      const { major_event: _skip, ...rest } = FC;   // the game is still the plan’s pick
      // Spending over the budget, as on the owner’s phone: the line under the
      // hero is the assurance alone, not "Spending is past your number, but…".
      // Super Bowl is our pick only on its own Sunday (batch 2 item 13, 12/29/2026), so the party is on it, six days out.
      await page.clock.setFixedTime(new Date('2027-02-08T12:00:00'));
      await boot(page, base({ date: '2027-02-14', createdAt: '2027-01-09', foodChoices: rest, timeline: [], totalBudget: 150 }));
      const hero = page.locator('.hero').first();
      await expect(hero).toContainText('What are we watching?');
      const line = page.locator('[data-hero-status]');
      await expect(line).toHaveText('The plan uses our pick until you change it. Nothing else changes.');
      // The guide line's type, measured here since 12/3/2026 (moved from
      // noSmallCapitalsOnTheBoard): sans, upright, secondary size.
      const g = await line.evaluate((el) => { const cs = getComputedStyle(el); return { ff: cs.fontFamily, fs: parseFloat(cs.fontSize), style: cs.fontStyle }; });
      expect(g.ff, 'the guide line is not a serif').not.toMatch(/newsreader|georgia|times|(^|,\s*)serif\s*($|,)/i);
      expect(g.style, 'the guide line is not italic').toBe('normal');
      expect(g.fs, 'the guide line is secondary size').toBeLessThanOrEqual(17);
      await expect(heroButtons(page).filter({ hasText: /^Go with Super Bowl$/ })).toBeVisible();
      const text = await heroText(page);
      expect(text).not.toMatch(/my pick|past its window|Go with super Bowl/);
      expect(text).toMatch(/\b\d+ days? late\b/);
      expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
      await page.screenshot({ path: testInfo.outputPath(`our-pick-${size.use.viewport.width}.png`) });
    });
  });
}
